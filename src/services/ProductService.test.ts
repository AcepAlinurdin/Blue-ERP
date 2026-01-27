
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from '../services/ProductService';
import { supabase } from '@/lib/supabase';

// Mock Supabase
const mockChain = {
    select: vi.fn(),
    order: vi.fn(),
    eq: vi.fn(),
    single: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn()
};

// Setup Chain Behavior
mockChain.select.mockReturnThis();
mockChain.eq.mockReturnThis(); // Chainable
mockChain.order.mockReturnValue({
    data: [
        { id: '1', name: 'Nasi Goreng', type: 'product', price: 15000 },
        { id: '2', name: 'Telur', type: 'ingredient', price: 2000 }
    ],
    error: null
});
mockChain.single.mockReturnValue({ data: null, error: null }); // Default for check duplicates (null = no duplicate)
mockChain.insert.mockReturnValue({
    select: vi.fn(() => ({
        single: vi.fn(() => ({ data: { id: 'new', name: 'New Item' }, error: null }))
    }))
});

vi.mock('@/lib/supabase', () => ({
    supabase: {
        from: vi.fn(() => mockChain)
    }
}));

describe('ProductService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset specific behaviors if needed
        mockChain.select.mockReturnThis();
        mockChain.eq.mockReturnThis();
    });

    it('fetches all products', async () => {
        const products = await ProductService.getAllProducts('user-123'); // OwnerId required
        expect(products).toHaveLength(2);
        expect(products[0].name).toBe('Nasi Goreng');
        // Check if correct supabase method called
        expect(supabase.from).toHaveBeenCalledWith('products');
    });

    it('creates a product', async () => {
        const newProduct = {
            name: 'Es Teh',
            price: 5000,
            category: 'Minuman',
            stock: 100,
            min_stock: 10,
            unit: 'cup',
            cost: 2000,
            owner_id: 'user-123'
        };

        // Ensure eq returns this for chaining
        mockChain.eq.mockReturnThis();

        const res = await ProductService.createProduct(newProduct);
        expect(res).toBeDefined();
    });
});
