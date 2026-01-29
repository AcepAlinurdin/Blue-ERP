import { supabase } from '@/lib/supabase';
import { subDays, format } from 'date-fns';
import { id } from 'date-fns/locale';

export interface DashboardStats {
    omzet: number;
    transactionCount: number;
    profit: number;
}

export interface DashboardData {
    stats: DashboardStats;
    weeklySales: any[];
    recentSales: any[];
    historyToken: any[];
    tokenBalance: number;
}

export const DashboardService = {
    async fetchDashboardData(workshopId: string, ownerId: string): Promise<DashboardData> {
        if (!workshopId) throw new Error("Workshop ID required");

        const today = new Date();
        const todayStart = new Date(today); todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);

        // 1. STATISTIK HARI INI (Use workshop_id)
        const { data: todayTrx } = await supabase
            .from('transactions')
            .select('*')
            .eq('workshop_id', workshopId)
            .gte('date', todayStart.toISOString())
            .lte('date', todayEnd.toISOString())
            .eq('status', 'paid');

        let totalOmzet = 0;
        let txCount = 0;
        if (todayTrx) {
            txCount = todayTrx.length;
            totalOmzet = todayTrx.reduce((sum, t) => sum + (Number(t.total_amount) || 0), 0);
        }

        const stats = {
            omzet: totalOmzet,
            transactionCount: txCount,
            profit: totalOmzet - (txCount * 500) // Deduction of 500 per transaction
        };

        // 2. GRAFIK MINGGUAN (7 HARI TERAKHIR) (Use workshop_id)
        const sevenDaysAgo = subDays(today, 6);
        const { data: weekTrx } = await supabase
            .from('transactions')
            .select('date, total_amount')
            .eq('workshop_id', workshopId)
            .gte('date', sevenDaysAgo.toISOString())
            .eq('status', 'paid');

        const chartData = [];
        for (let i = 6; i >= 0; i--) {
            const d = subDays(today, i);
            const dateStr = format(d, 'yyyy-MM-dd');

            const dayTrx = weekTrx?.filter(t => format(new Date(t.date), 'yyyy-MM-dd') === dateStr) || [];
            const dayTotal = dayTrx.reduce((sum, t) => sum + Number(t.total_amount), 0);
            const dayProfit = dayTotal - (dayTrx.length * 500);

            chartData.push({
                date: dateStr,
                total: dayProfit > 0 ? dayProfit : 0, // Show profit, floor at 0
                dayName: format(d, 'EEE', { locale: id })
            });
        }

        // 3. RIWAYAT PENJUALAN TERAKHIR (Use workshop_id)
        const { data: salesLogs } = await supabase
            .from('transactions')
            .select('*')
            .eq('workshop_id', workshopId)
            .eq('status', 'paid')
            .order('date', { ascending: false })
            .limit(20);

        // 4. RIWAYAT TOKEN SYSTEM (Topup relates to Owner, Usage relates to Workshop Transactions)
        // Fetch Topups (Still User/Owner based)
        const { data: topupLogs } = await supabase
            .from('topup_transactions')
            .select('*')
            .eq('owner_id', ownerId)
            .eq('status', 'paid')
            .order('created_at', { ascending: false })
            .limit(20);

        // Fetch Usage (Transaction Fee - Workshop based)
        const { data: usageLogs } = await supabase
            .from('transactions')
            .select('*')
            .eq('workshop_id', workshopId)
            .eq('status', 'paid')
            .order('date', { ascending: false })
            .limit(20);

        const combinedHistory: any[] = [];
        topupLogs?.forEach((log) => {
            combinedHistory.push({
                id: `topup-${log.id}`,
                type: 'in',
                amount: log.amount,
                date: log.created_at,
                description: 'Isi Ulang Saldo',
                status: 'Sukses'
            });
        });
        usageLogs?.forEach((log) => {
            const orderIdShort = log.id ? log.id.substring(0, 8) : '???';
            combinedHistory.push({
                id: `use-${log.id}`,
                type: 'out',
                amount: 500,
                date: log.date,
                description: `Biaya Transaksi #${orderIdShort}`,
                status: 'Terpotong'
            });
        });

        // 5. CURRENT BALANCE (From USERS table - Owner based)
        const { data: userData } = await supabase
            .from('users')
            .select('balance')
            .eq('id', ownerId)
            .maybeSingle();

        return {
            stats,
            weeklySales: chartData,
            recentSales: salesLogs || [],
            historyToken: combinedHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
            tokenBalance: userData?.balance || 0
        };
    }
};
