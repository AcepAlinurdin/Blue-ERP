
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
     * Fetch pending bills (ready for payment)
     */
    async fetchPendingBills() {
        const { data, error } = await supabase
            .from('transactions')
            .select(`*, transaction_items (*, products (name, image_url))`)
            .eq('status', 'completed')
            .is('cashier_id', null)
            .order('date', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    /**
     * Create a new "Walk-in" transaction from Cart
     */
    async createTransaction(cart: CartItem[], totalAmount: number, userId: string, paymentMethod: 'cash' | 'midtrans') {
        // 1. Create Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            payment_method: paymentMethod,
            status: paymentMethod === 'cash' ? 'paid' : 'pending_payment',
            customer_name: `Pelanggan ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`,
            cashier_id: userId,
            date: new Date().toISOString()
        }]).select().single();

        if (error) throw error;

        // 2. Insert Items
        const itemsData = cart.map(item => ({
            transaction_id: trans.id,
            product_id: item.product_id || item.id, // Handle mismatch if any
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
     */
    async createCustomerOrder(cart: CartItem[], customerName: string, tableNumber: string) {
        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const fullCustomerName = `${customerName} (Meja ${tableNumber})`;

        // 1. Transaction Header
        const { data: trans, error } = await supabase.from('transactions').insert([{
            total_amount: totalAmount,
            payment_method: 'cash', // Default to cash/pay-at-cashier
            status: 'pending',     // Pending means sent to kitchen/cashier
            customer_name: fullCustomerName,
            date: new Date().toISOString()
        }]).select().single();

        if (error) throw error;

        // 2. Transaction Items
        const itemsData = cart.map(item => ({
            transaction_id: trans.id,
            product_id: item.product_id || item.id,
            qty: item.quantity,
            price_at_sale: item.price,
            subtotal: item.price * item.quantity,
            note: (item as any).note || '' // Handle extra field for Menu
        }));

        const { error: itemsError } = await supabase.from('transaction_items').insert(itemsData);
        if (itemsError) throw itemsError;

        return trans;
    }
};
