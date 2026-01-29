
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
    async fetchActiveOrders(workshopId: string) {
        if (!workshopId) return [];
        try {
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
                .order('date', { ascending: false }); // Show newest orders first for better experience

            if (error) {
                console.error("Supabase Kitchen Fetch Error:", error);
                throw error;
            }
            return data as unknown as KitchenOrder[];
        } catch (err) {
            console.error("KitchenService.fetchActiveOrders exception:", err);
            throw err;
        }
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
