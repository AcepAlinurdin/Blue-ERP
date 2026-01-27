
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
     * Fetch pending bills (ready for payment) for specific owner
     */
    async fetchPendingBills(ownerId: string) {
        if (!ownerId) return [];
        const { data, error } = await supabase
            .from('transactions')
            .select(`*, transaction_items!fk_items_transaction (*, products!fk_items_product (name, image_url))`)
            .eq('status', 'completed')
            .eq('owner_id', ownerId)
            .is('cashier_id', null)
            .order('date', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    /**
     * Create a new "Walk-in" transaction from Cart
     */
    async createTransaction(cart: CartItem[], totalAmount: number, userId: string, paymentMethod: 'cash' | 'midtrans') {
        if (cart.length === 0) throw new Error("Keranjang kosong tidak bisa diproses.");

        // 1. Create Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            payment_method: paymentMethod,
            status: paymentMethod === 'cash' ? 'paid' : 'pending_payment',
            customer_name: `Pelanggan ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`,
            cashier_id: userId,
            owner_id: userId, // Assume logged in user is owner for now
            date: new Date().toISOString()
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
        const { error } = await supabase
            .from('transactions')
            .update({
                status: 'paid',
                cashier_id: userId,
                payment_method: method
            })
            .eq('id', billId);

        if (error) throw error;
        return true;
    },

    /**
     * Create a Customer Order (from Menu Page)
     * Note: In a real multi-tenant app, we need to know the target owner_id (e.g. from URL slug).
     * For now, we omit owner_id or set it if we knew it. 
     * Since this is public facing, it's tricky without a store ID. 
     * Assuming for now this feature is less critical for the "fix registration" request, 
     * OR we need to pass a targetOwnerId. 
     * SKIPPING owner_id update here for now to avoid breaking public menu without more context.
     */
    async createCustomerOrder(cart: CartItem[], customerName: string, tableNumber: string, targetOwnerId: string) {
        if (cart.length === 0) throw new Error("Keranjang belanja kosong.");
        if (!customerName || !tableNumber) throw new Error("Nama dan Nomor Meja wajib diisi.");

        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const fullCustomerName = `${customerName} (Meja ${tableNumber})`;

        // 1. Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            payment_method: 'cash',
            status: 'pending',
            customer_name: fullCustomerName,
            date: new Date().toISOString(),
            owner_id: targetOwnerId // Set Owner ID so Kitchen can see it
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
     * Kitchen: Fetch Active Orders (Pending, Cooking, Ready)
     */
    async fetchKitchenOrders(ownerId: string) {
        if (!ownerId) return [];
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                id, date, status, customer_name,
                transaction_items!fk_items_transaction (
                    id, product_id, qty, note,
                    products!fk_items_product (name)
                )
            `)
            .eq('owner_id', ownerId)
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
    async createTopUp(amount: number, ownerId: string) {
        const { data: trx, error } = await supabase
            .from('topup_transactions')
            .insert([{
                amount,
                status: 'pending',
                owner_id: ownerId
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
    }
};
