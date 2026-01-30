
import { supabase } from '@/lib/supabase';

export interface CartItem {
    id: string;
    product_id: string;
    name: string;
    price: number;
    quantity: number;
    image_url?: string;
    stock?: number;
    note?: string;
}

export const TransactionService = {

    /**
     * Fetch active transactions (Tables that are occupied or pending payment)
     */
    async fetchPendingBills(workshopId: string) {
        if (!workshopId) return [];

        // Fetch:
        // 1. ready, pending_payment (Active orders)
        // 2. paid BUT is_table_cleared = false (Finished eating but still at table)
        // We filter 'cancelled' and 'is_table_cleared = true' out via logic or query

        // Supabase query to get all potential active transactions
        const { data, error } = await supabase
            .from('transactions')
            .select(`*, transaction_items!fk_items_transaction (*, products!fk_items_product (name, image_url))`)
            .eq('workshop_id', workshopId)
            .is('is_table_cleared', false) // Only uncleared tables
            .neq('status', 'cancelled')
            .order('date', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    /**
     * Create a new "Walk-in" transaction from Cart
     */
    async createTransaction(
        cart: CartItem[],
        totalAmount: number,
        userId: string,
        workshopId: string,
        paymentMethod: 'cash' | 'midtrans',
        customerName: string,
        tableNumber: string
    ) {
        if (cart.length === 0) throw new Error("Keranjang kosong tidak bisa diproses.");

        const uniqueCode = Math.floor(Math.random() * 999) + 1;

        // 1. Create Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            unique_code: uniqueCode, // Add unique code
            payment_method: paymentMethod,
            status: paymentMethod === 'cash' ? 'pending_payment' : 'pending',
            customer_name: `${customerName} (Meja ${tableNumber})`,
            table_number: tableNumber,
            cashier_id: userId,
            workshop_id: workshopId, // Linked to Workshop
            date: new Date().toISOString(),
            is_table_cleared: false // Occupy table (even if no table number, occupy transaction slot)
        }]).select().single();

        if (error) throw error;

        // 2. Insert Items
        const itemsData = cart.map(item => ({
            transaction_id: trans.id,
            product_id: item.product_id || item.id,
            qty: item.quantity,
            price_at_sale: item.price,
            subtotal: item.price * item.quantity
        }));

        const { error: itemsError } = await supabase.from('transaction_items').insert(itemsData);
        if (itemsError) throw itemsError;

        return { transaction: trans, items: itemsData };
    },

    /**
     * Finalize an existing Pending Bill (Payment)
     */
    async finalizeTransaction(billId: string, userId: string, method: string) {
        // Logic: If 'pending_payment' (New Order) -> 'pending' (Kitchen)
        // If 'ready' (Finished Eating) -> 'paid' (Done)

        // Note: We do NOT force is_table_cleared = true here. 
        // Table remains occupied until manually cleared.

        // First check current status
        const { data: current } = await supabase.from('transactions').select('status').eq('id', billId).single();

        let newStatus = 'paid';
        if (current?.status === 'pending_payment') {
            newStatus = 'pending'; // To Kitchen
        }

        const { error } = await supabase
            .from('transactions')
            .update({
                status: newStatus,
                cashier_id: userId,
                payment_method: method
            })
            .eq('id', billId);

        if (error) throw error;
        return true;
    },

    /**
     * Create a Customer Order (from Menu Page)
     */
    async createCustomerOrder(cart: CartItem[], customerName: string, tableNumber: string, workshopId: string, paymentType: 'cash' | 'cashless') {
        if (cart.length === 0) throw new Error("Keranjang belanja kosong.");
        if (!customerName || !tableNumber) throw new Error("Nama dan Nomor Meja wajib diisi.");

        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const fullCustomerName = `${customerName} (Meja ${tableNumber})`;
        const uniqueCode = Math.floor(Math.random() * 999) + 1;

        // Status Logic:
        // Cash -> pending_payment (Go to Cashier)
        // Cashless -> pending (Go to Kitchen)
        const initialStatus = paymentType === 'cash' ? 'pending_payment' : 'pending';

        // 1. Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            unique_code: uniqueCode, // Add unique code
            payment_method: paymentType === 'cash' ? null : 'transfer', // use 'transfer' for moota ideally, or keep generic
            status: initialStatus,
            customer_name: fullCustomerName,
            table_number: tableNumber, // Save Table Number
            date: new Date().toISOString(),
            workshop_id: workshopId, // Set Workshop ID
            is_table_cleared: false // Explicitly occupy
        }]).select().single();

        if (error) throw error;

        // 2. Transaction Items
        const itemsData = cart.map(item => ({
            transaction_id: trans.id,
            product_id: item.product_id || item.id,
            qty: item.quantity,
            price_at_sale: item.price,
            subtotal: item.price * item.quantity,
            note: (item as any).note || ''
        }));

        const { error: itemsError } = await supabase.from('transaction_items').insert(itemsData);
        if (itemsError) throw itemsError;

        return trans;
    },

    /**
     * Get Occupied Tables
     */
    async getOccupiedTables(workshopId: string) {
        if (!workshopId) return [];

        // Fetch tables that are NOT cleared and NOT cancelled
        const { data, error } = await supabase
            .from('transactions')
            .select('table_number')
            .eq('workshop_id', workshopId)
            .not('table_number', 'is', null) // Only valid tables
            .is('is_table_cleared', false) // Not Cleared
            .neq('status', 'cancelled');

        if (error) throw error;

        // Return unique list of table numbers
        const occupied = data.map(t => t.table_number);
        return [...new Set(occupied)];
    },

    /**
     * Kitchen: Fetch Active Orders (Pending, Cooking, Ready)
     */
    async fetchKitchenOrders(workshopId: string) {
        if (!workshopId) return [];
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                id, date, status, customer_name,
                transaction_items!fk_items_transaction (
                    id, product_id, qty, note,
                    products!fk_items_product (name)
                )
            `)
            .eq('workshop_id', workshopId)
            .in('status', ['pending', 'cooking', 'ready'])
            .order('date', { ascending: false }); // Newest First

        if (error) throw error;
        return data || [];
    },

    /**
     * Update Transaction Status (e.g. Kitchen workflow)
     */
    async updateTransactionStatus(id: string, status: string) {
        const { error } = await supabase
            .from('transactions')
            .update({ status })
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    /**
     * Top Up Transactions
     */
    async createTopUp(amount: number, ownerId: string, workshopId: string) {
        const uniqueCode = Math.floor(Math.random() * 999) + 1;
        const { data: trx, error } = await supabase
            .from('topup_transactions')
            .insert([{
                amount,
                unique_code: uniqueCode,
                status: 'pending',
                owner_id: ownerId,
                workshop_id: workshopId
            }])
            .select()
            .single();

        if (error) throw error;
        return trx;
    },

    async completeTopUp(id: string, paymentMethod: string) {
        const { error } = await supabase
            .from('topup_transactions')
            .update({
                status: 'paid',
                payment_method: paymentMethod
            })
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    /**
     * Cancel Transaction (Void)
     * Frees up the table.
     */
    async cancelTransaction(id: string, reason: string) {
        const { error } = await supabase
            .from('transactions')
            .update({
                status: 'cancelled',
                note: reason
            })
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    /**
     * Clear Table (Release Occupancy)
     */
    async clearTable(id: string) {
        const { error } = await supabase
            .from('transactions')
            .update({ is_table_cleared: true })
            .eq('id', id);

        if (error) throw error;
        return true;
    }
};
