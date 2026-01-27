
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardService } from '../services/DashboardService';
import { supabase } from '@/lib/supabase';

// Mock Supabase
const mockSelect = vi.fn();
vi.mock('@/lib/supabase', () => ({
    supabase: {
        from: vi.fn(() => ({
            select: mockSelect,
        }))
    }
}));

describe('DashboardService', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        const smartChain = {
            eq: vi.fn().mockReturnThis(),
            gte: vi.fn().mockReturnThis(),
            lte: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { balance: 99000 } }),
            maybeSingle: vi.fn().mockResolvedValue({ data: { balance: 99000 } }),
            then: (resolve: any) => resolve({
                data: [
                    { total_amount: 50000, date: new Date().toISOString() },
                    { total_amount: 50000, date: new Date().toISOString() }
                ]
            })
        };

        mockSelect.mockReturnValue(smartChain);
    });

    it('fetches dashboard data', async () => {
        try {
            const data = await DashboardService.fetchDashboardData('user-123');

            expect(supabase.from).toHaveBeenCalledWith('transactions');
            expect(data).toBeDefined();
            expect(data.tokenBalance).toBe(99000);
        } catch (error) {
            console.error('Test Failed With Error:', error);
            throw error;
        }
    });
});
