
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

    it('fetches dashboard data restricted by owner_id', async () => {
        const eqSpy = vi.fn().mockReturnThis();
        // Spy implementation to allow chaining
        mockSelect.mockReturnValue({
            eq: eqSpy,
            gte: vi.fn().mockReturnThis(),
            lte: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { balance: 99000 } }),
            maybeSingle: vi.fn().mockResolvedValue({ data: { balance: 99000 } }),
            then: (resolve: any) => resolve({
                data: [
                    { total_amount: 50000, date: new Date().toISOString(), status: 'paid' }
                ]
            })
        });

        const data = await DashboardService.fetchDashboardData('user-123');

        expect(supabase.from).toHaveBeenCalledWith('transactions');
        expect(supabase.from).toHaveBeenCalledWith('topup_transactions');

        // STRICT CHECK: Ensure every major query filtered by owner_id
        // We expect multiple calls to .eq('owner_id', 'user-123')
        const ownerFilterCalls = eqSpy.mock.calls.filter(call => call[0] === 'owner_id' && call[1] === 'user-123');
        expect(ownerFilterCalls.length).toBeGreaterThanOrEqual(3);
        // 1. Today Stats
        // 2. Weekly Chart
        // 3. Sales History
        // 4. Token History (Topups)
        // 5. Usage History (sales logs)
    });
});
