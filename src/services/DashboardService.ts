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
    topProducts?: any[];
    lowStockItems?: any[];
}

export const DashboardService = {
    // Helper to calculate profit (ignoring historic cost changes for now)
    calculateProfit(items: any[]) {
        if (!items) return 0;
        return items.reduce((sum, item) => {
            const cost = item.products?.cost || 0;
            const price = item.price_at_sale || item.products?.price || 0;
            const profitPerItem = price - cost;
            return sum + (profitPerItem * item.qty);
        }, 0);
    },

    async fetchStockReport(workshopId: string) {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('workshop_id', workshopId)
            .lte('stock', 10) // Low stock threshold (could be dynamic based on min_stock)
            .order('stock', { ascending: true })
            .limit(5); // Top 5 lowest

        if (error) console.error("Stock fetch error", error);
        return data || [];
    },

    async fetchTopProducts(workshopId: string, startDate: Date, endDate: Date) {
        const { data, error } = await supabase
            .from('transaction_items')
            .select(`
                qty,
                product_id,
                products!fk_items_product (name, price, image_url),
                transactions!fk_items_transaction!inner (id, date, status, workshop_id)
            `)
            .eq('transactions.workshop_id', workshopId)
            .eq('transactions.status', 'paid')
            .gte('transactions.date', startDate.toISOString())
            .lte('transactions.date', endDate.toISOString());

        if (error) {
            console.error("Top products error", error);
            return [];
        }

        // Aggregate in JS
        const productMap = new Map();
        data?.forEach((item: any) => {
            const pid = item.product_id;
            const current = productMap.get(pid) || {
                name: item.products?.name || 'Unknown',
                qty: 0,
                totalSales: 0,
                image: item.products?.image_url
            };
            current.qty += item.qty;
            // Note: assuming price might fluctuate, but for "Best Selling" qty is key. 
            // If we want revenue sorting:
            current.totalSales += (item.qty * (item.products?.price || 0));
            productMap.set(pid, current);
        });

        return Array.from(productMap.values())
            .sort((a, b) => b.qty - a.qty)
            .slice(0, 5);
    },

    async fetchDashboardData(workshopId: string, ownerId: string): Promise<DashboardData> {
        if (!workshopId) throw new Error("Workshop ID required");

        const today = new Date();
        const todayStart = new Date(today); todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);

        // 1. STATISTIK HARI INI (Use workshop_id)
        const { data: todayTrx } = await supabase
            .from('transactions')
            .select('*, transaction_items!fk_items_transaction(qty, price_at_sale, products!fk_items_product(cost, price))')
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
            profit: todayTrx ? todayTrx.reduce((sum, t) => {
                const txProfit = t.transaction_items?.reduce((pSum: number, item: any) => {
                    const cost = item.products?.cost || 0;
                    const price = item.price_at_sale || 0;
                    return pSum + ((price - cost) * item.qty);
                }, 0) || 0;

                // Deduct fee only if NOT cash
                const fee = t.payment_method === 'cash' ? 0 : 500;

                return sum + txProfit - fee;
            }, 0) : 0
        };

        // 2. GRAFIK MINGGUAN (7 HARI TERAKHIR) (Use workshop_id)
        const sevenDaysAgo = subDays(today, 6);
        const { data: weekTrx } = await supabase
            .from('transactions')
            .select('date, total_amount, payment_method')
            .eq('workshop_id', workshopId)
            .gte('date', sevenDaysAgo.toISOString())
            .eq('status', 'paid');

        const chartData = [];
        for (let i = 6; i >= 0; i--) {
            const d = subDays(today, i);
            const dateStr = format(d, 'yyyy-MM-dd');

            const dayTrx = weekTrx?.filter(t => format(new Date(t.date), 'yyyy-MM-dd') === dateStr) || [];
            const dayTotal = dayTrx.reduce((sum, t) => sum + Number(t.total_amount), 0);

            // Calculate Day Profit (Revenue - Fee) - Simplified for chart
            // Note: Accurate COGS is hard here without joining items. 
            // For chart, we just do Revenue - Fee (non-cash)
            const feeCount = dayTrx.filter((t: any) => t.payment_method !== 'cash').length;
            const dayProfit = dayTotal - (feeCount * 500);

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
            .eq('workshop_id', workshopId) // Changed from owner_id to workshop_id for branch isolation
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

        // 5. CURRENT BALANCE (From WORKSHOPS table - Branch based)
        const { data: workshopData } = await supabase
            .from('workshops')
            .select('balance')
            .eq('id', workshopId)
            .maybeSingle();

        const [topAnalytics, stockAlerts] = await Promise.all([
            this.fetchTopProducts(workshopId, subDays(today, 30), today),
            this.fetchStockReport(workshopId)
        ]);

        return {
            stats,
            weeklySales: chartData,
            recentSales: salesLogs || [],
            historyToken: combinedHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
            tokenBalance: workshopData?.balance || 0,
            topProducts: topAnalytics,
            lowStockItems: stockAlerts
        };
    }
};
