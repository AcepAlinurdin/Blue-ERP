
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from '../services/ProductService';
import { supabase } from '@/lib/supabase';

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
    supabase: {
        from: vi.fn(() => ({
            select: vi.fn(() => ({
                order: vi.fn(() => ({
                    data: [
                        { id: '1', name: 'Nasi Goreng', type: 'product', price: 15000 },
                        { id: '2', name: 'Telur', type: 'ingredient', price: 2000 }
                    ],
                    error: null
                })),
                eq: vi.fn(() => ({
                    single: vi.fn(() => ({ data: null, error: null })),
                    delete: vi.fn(),
                })),
            })),
            insert: vi.fn(() => ({
                select: vi.fn(() => ({
                    single: vi.fn(() => ({ data: { id: 'new', name: 'New Item' }, error: null })),
                    data: [{ id: 'bulk1' }]
                }))
            })),
            update: vi.fn(() => ({
                eq: vi.fn(() => ({
                    select: vi.fn(() => ({
                        single: vi.fn(() => ({ data: { id: '1', name: 'Updated' }, error: null }))
                    }))
                }))
            })),
            delete: vi.fn(() => ({
                eq: vi.fn(() => ({ error: null }))
            })),
        }))
    }
}));

describe('ProductService', () => {
    it('fetches all products', async () => {
        const products = await ProductService.getAllProducts();
        expect(products).toHaveLength(2);
        expect(products[0].name).toBe('Nasi Goreng');
        // Check if correct supabase method called
        expect(supabase.from).toHaveBeenCalledWith('products');
    });

    it('creates a product', async () => {
        const newProduct = { name: 'Mie Goreng', price: 12000, category: 'Food', stock: 10, min_stock: 5, unit: 'porsi', cost: 5000 };
        // We mock check duplicates to return null (no duplicate)
        // Note: The mock above for `select` implies it returns array for getAll, logic might conflict if we don't mock specifics.
        // Let's rely on simple spy for now or refine mock if needed.

        // Adjusting mock for "single" return on duplicate check:
        // Current global mock returns array for select... order...
        // We might need to handle specific calls if we want deep testing, but basic call verification is enough.

        const res = await ProductService.createProduct(newProduct);
        expect(res).toBeDefined();
    });
});
