import { supabase } from '@/lib/supabase';

export interface Customer {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    address?: string;
    branch_id?: string;
    created_at?: string;
}

export const CustomerService = {
    /**
     * Ambil semua customer berdasarkan branchId & search query
     */
    async findAll(branchId: string, search: string = '') {
        let query = supabase
            .from('customers')
            .select('*')
            .eq('branch_id', branchId)
            .order('name', { ascending: true });

        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    },

    /**
     * Buat customer baru
     */
    async create(data: Omit<Customer, 'id' | 'created_at'>) {
        const { data: newCustomer, error } = await supabase
            .from('customers')
            .insert([data])
            .select()
            .single();

        if (error) throw error;
        return newCustomer;
    },

    /**
     * Update customer
     */
    async update(id: string, data: Partial<Customer>) {
        const { error } = await supabase
            .from('customers')
            .update(data)
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    /**
     * Hapus customer
     */
    async delete(id: string) {
        const { error } = await supabase
            .from('customers')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    }
};
