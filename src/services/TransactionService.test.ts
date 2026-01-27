import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionService, CartItem } from '../services/TransactionService';
import { supabase } from '@/lib/supabase';

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
    supabase: {
        from: vi.fn(() => ({
            insert: vi.fn(() => ({
                select: vi.fn(() => ({
                    single: vi.fn(),
                })),
            })),
            update: vi.fn(() => ({
                eq: vi.fn(),
            })),
            select: vi.fn(() => ({
                eq: vi.fn(() => ({
                    is: vi.fn(() => ({
                        order: vi.fn(),
                    })),
                })),
            })),
        })),
    },
}));

describe('TransactionService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should create a transaction successfully', async () => {
        // Setup Mocks
        const mockTrans = { id: '123', total_amount: 10000 };
        const insertMock = vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: mockTrans, error: null })
            })
        });

        // @ts-ignore
        supabase.from.mockImplementation((table) => {
            if (table === 'transactions') return { insert: insertMock };
            if (table === 'transaction_items') return { insert: vi.fn().mockResolvedValue({ error: null }) };
            return {};
        });

        const cart: CartItem[] = [
            { id: 'p1', product_id: 'p1', name: 'Test Product', price: 5000, quantity: 2 }
        ];

        const result = await TransactionService.createTransaction(cart, 10000, 'user1', 'cash');

        expect(result.transaction).toEqual(mockTrans);
        expect(supabase.from).toHaveBeenCalledWith('transactions');
        expect(supabase.from).toHaveBeenCalledWith('transaction_items');
    });
});
