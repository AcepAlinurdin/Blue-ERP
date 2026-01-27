
import { supabase } from '@/lib/supabase';

// Re-export types if needed, or import from TransactionService
export interface KitchenOrder {
    id: string;
    date: string;
    status: 'pending' | 'cooking' | 'ready' | 'completed';
    customer_name: string;
    transaction_items: {
        id: string;
        product_id: string;
        qty: number;
        note?: string;
        products: {
            name: string;
        } | { name: string }[] | null;
    }[];
}

export const KitchenService = {
    /**
     * Kitchen: Fetch Active Orders (Pending, Cooking, Ready)
     */
    async fetchActiveOrders(ownerId: string) {
        if (!ownerId) return [];
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                id, date, status, customer_name,
                transaction_items (
                    id, product_id, qty, note,
                    products (name)
                )
            `)
            .eq('owner_id', ownerId)
            .in('status', ['pending', 'cooking', 'ready'])
            .order('date', { ascending: true });

        if (error) throw error;
        return data as unknown as KitchenOrder[];
    },

    /**
     * Update Transaction Status (e.g. Kitchen workflow)
     */
    async updateStatus(id: string, status: string) {
        const { error } = await supabase
            .from('transactions')
            .update({ status })
            .eq('id', id);

        if (error) throw error;
        return true;
    }
};
