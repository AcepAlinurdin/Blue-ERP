
import { supabase } from '@/lib/supabase';

export interface Product {
    id: string;
    name: string;
    category: string;
    price: number;
    cost: number;
    stock: number;
    min_stock: number;
    unit: string;
    image_url?: string;
    type?: 'product' | 'ingredient';
}

export const ProductService = {
    /**
     * Fetch all active products for a specific workshop
     */
    async getAllProducts(workshopId: string, type?: 'product' | 'ingredient'): Promise<Product[]> {
        if (!workshopId) return [];

        let query = supabase
            .from('products')
            .select('*')
            .eq('workshop_id', workshopId)
            .order('name', { ascending: true });

        if (type) {
            query = query.eq('type', type);
        }

        const { data, error } = await query;

        if (error) throw error;
        return data || [];
    },

    /**
     * Create a new product (with duplicate name check per owner)
     */
    /**
     * Create a new product (with duplicate name check per workshop)
     */
    async createProduct(product: Omit<Product, 'id'> & { workshop_id: string }) {
        // Check for duplicates
        const { data: existing } = await supabase
            .from('products')
            .select('id')
            .eq('name', product.name)
            .eq('workshop_id', product.workshop_id)
            .single();

        if (existing) {
            throw new Error(`Produk dengan nama "${product.name}" sudah ada.`);
        }

        const { data, error } = await supabase
            .from('products')
            .insert([product])
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Update an existing product
     */
    async updateProduct(id: string, updates: Partial<Product>) {
        const { data, error } = await supabase
            .from('products')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Delete a product
     */
    async deleteProduct(id: string) {
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    /**
     * Bulk create ingredients (for "Belanja Stok")
     */
    async bulkCreateIngredients(ingredients: (Partial<Product> & { workshop_id: string })[]) {
        if (ingredients.length === 0) return [];

        const { data, error } = await supabase
            .from('products')
            .insert(ingredients)
            .select();

        if (error) throw error;
        return data;
    },

    /**
     * Get Recipes for a product
     */
    async getProductRecipes(productId: string) {
        const { data, error } = await supabase
            .from('product_recipes')
            .select('ingredient_id, amount, ingredients(name, unit)')
            .eq('product_id', productId);

        if (error) throw error;
        return data || [];
    },

    /**
     * Update Recipes (Delete all + Re-insert)
     */
    async updateProductRecipes(productId: string, recipes: { ingredient_id: string, amount: number }[]) {
        // Simple strategy: delete all old recipes and insert new ones
        const { error: deleteError } = await supabase.from('product_recipes').delete().eq('product_id', productId);
        if (deleteError) throw deleteError;

        if (recipes.length > 0) {
            const recipePayload = recipes.map(r => ({
                product_id: productId,
                ingredient_id: r.ingredient_id,
                amount: r.amount
            }));
            const { error: insertError } = await supabase.from('product_recipes').insert(recipePayload);
            if (insertError) throw insertError;
        }

        return true;
    },

    /**
     * Helper to Log Inventory changes (if we implement a separate log table later)
     */
    async logInventoryChange(productId: string, type: 'in' | 'out', qty: number, reason: string) {
        // Placeholder for future Inventory Log implementation
        // await supabase.from('inventory_logs').insert({ product_id: productId, type, qty, reason });
    }
};
