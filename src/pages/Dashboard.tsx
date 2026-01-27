import { useQuery } from '@tanstack/react-query'; // NEW
import { DashboardService } from '@/services/DashboardService'; // NEW

// ... (keep unused imports for now if cleaner to not touch them, or clean them up)
// Cleaning imports
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Wallet,
    PlusCircle, AlertCircle,
    ArrowDownLeft, ArrowUpRight, History, Receipt, CalendarDays
} from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { id } from 'date-fns/locale';
import { useAuth } from '@/store/authContext';
// import { supabase } from '@/lib/supabase'; // REMOVED
import { useNavigate } from 'react-router-dom';

// ... (Types/Interfaces from DashboardService or keep locally if service returns matched structure)
// Since DashboardService returns a specific shape, we can use that.
// But to minimize changes, let's keep local interfaces if they match or map them.
// Actually, DashboardService returns `DashboardData`. Let's use it.

// Helper Currency
const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export default function Dashboard() {
    const { user, balance } = useAuth();
    const navigate = useNavigate();

    // --- React Query ---
    // --- React Query ---
    const { data, isLoading: loading, error } = useQuery({
        queryKey: ['dashboard_stats', user?.id],
        queryFn: () => DashboardService.fetchDashboardData(user?.id || ''),
        enabled: !!user?.id,
        refetchInterval: 30000, // Refresh every 30s
    });

    const stats = data?.stats || { omzet: 0, transactionCount: 0, profit: 0 };
    const historyToken = data?.historyToken || [];
    const recentSales = data?.recentSales || [];
    const weeklySales = data?.weeklySales || [];

    if (error) console.error("Dashboard Fetch Error:", error);

    // No useEffect needed for fetching!

    // Helper cari nilai max untuk tinggi grafik
    const maxChartValue = Math.max(...weeklySales.map((d: any) => d.total), 1);

    return (
        <div className="min-h-screen bg-slate-50 p-6 pb-24">
            {/* Header */}
            <header className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
                    <p className="text-sm text-slate-500">{format(new Date(), 'EEEE, d MMMM yyyy', { locale: id })}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600 border border-blue-200">
                    {user?.name?.charAt(0).toUpperCase() || 'A'}
                </div>
            </header>

            <div className="flex flex-col gap-6">

                {/* --- 1. KARTU SALDO & STATS UTAMA --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Kartu Saldo */}
                    <div className="lg:col-span-2 relative overflow-hidden rounded-2xl bg-slate-900 text-white p-6 shadow-xl">
                        <div className="absolute right-0 top-0 h-48 w-48 bg-blue-500/20 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>

                        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                            <div>
                                <div className="flex items-center gap-2 text-slate-300 mb-2">
                                    <Wallet className="h-5 w-5" />
                                    <span className="text-sm font-medium">Sisa Saldo Token System</span>
                                </div>
                                <div className="flex items-end gap-3">
                                    <h2 className="text-4xl font-mono font-bold tracking-tight">
                                        {formatRupiah(balance)}
                                    </h2>
                                    {balance < 40000 && (
                                        <div className="flex items-center gap-1 bg-red-500/20 text-red-200 text-xs px-2 py-1 rounded-lg border border-red-500/30 mb-1 animate-pulse">
                                            <AlertCircle size={12} /> Low
                                        </div>
                                    )}
                                </div>
                                <p className="text-xs text-slate-400 mt-2">Digunakan otomatis Rp 500 / transaksi</p>
                            </div>

                            <Button
                                onClick={() => navigate('/topup')}
                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-6 rounded-xl shadow-lg shadow-blue-900/50 transition-all active:scale-95 w-full sm:w-auto"
                            >
                                <PlusCircle className="mr-2 h-5 w-5" />
                                Isi Ulang Saldo
                            </Button>
                        </div>
                    </div>

                    {/* Quick Stats Hari Ini */}
                    <Card className="border-none shadow-sm bg-white">
                        <CardContent className="p-6 flex flex-col justify-center h-full gap-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-500 font-medium">Omzet Hari Ini</span>
                                <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded-full">LIVE</span>
                            </div>
                            <h3 className="text-3xl font-bold text-slate-800">{formatRupiah(stats.omzet)}</h3>
                            <div className="flex gap-2">
                                <div className="flex-1 bg-slate-50 p-2 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Transaksi</div>
                                    <div className="font-bold text-slate-700">{stats.transactionCount}</div>
                                </div>
                                <div className="flex-1 bg-slate-50 p-2 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Profit</div>
                                    <div className="font-bold text-slate-700">{formatRupiah(stats.profit)}</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* --- 2. GRAFIK BATANG SEDERHANA (TREN MINGGUAN) --- */}
                <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-2 mb-6">
                        <CalendarDays className="h-5 w-5 text-blue-600" />
                        <h3 className="font-bold text-slate-700">Tren Penjualan 7 Hari Terakhir</h3>
                    </div>

                    <div className="flex items-end justify-between h-40 gap-2">
                        {weeklySales.map((day, idx) => {
                            const heightPercent = day.total === 0 ? 5 : Math.round((day.total / maxChartValue) * 100);
                            const isToday = isSameDay(new Date(day.date), new Date());

                            return (
                                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] bg-slate-800 text-white px-2 py-1 rounded mb-1 absolute -mt-8">
                                        {formatRupiah(day.total)}
                                    </div>
                                    <div
                                        className={`w-full max-w-[40px] rounded-t-lg transition-all duration-500 ease-out
                                            ${isToday ? 'bg-blue-600 shadow-lg shadow-blue-200' : 'bg-slate-200 group-hover:bg-blue-400'}`}
                                        style={{ height: `${heightPercent}%` }}
                                    ></div>
                                    <span className={`text-xs font-medium ${isToday ? 'text-blue-600 font-bold' : 'text-slate-400'}`}>
                                        {day.dayName}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* --- 3. DUAL LIST (PENJUALAN VS TOKEN) --- */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[500px]">

                    {/* KIRI: Riwayat Penjualan Toko (Income) */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Receipt className="text-green-600 h-5 w-5" />
                                <h3 className="font-bold text-slate-700">Riwayat Penjualan Toko</h3>
                            </div>
                            <span className="text-xs text-slate-400">Terbaru</span>
                        </div>

                        <div className="overflow-y-auto flex-1 p-0">
                            {loading ? (
                                <div className="p-8 text-center text-sm text-slate-400">Memuat...</div>
                            ) : recentSales.length === 0 ? (
                                <div className="p-8 text-center text-sm text-slate-400">Belum ada penjualan</div>
                            ) : (
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-slate-500 bg-slate-50 sticky top-0">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">Jam</th>
                                            <th className="px-4 py-3 font-medium">Order ID</th>
                                            <th className="px-4 py-3 font-medium text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {recentSales.map((sale, i) => (
                                            <tr key={i} className="hover:bg-slate-50 transition">
                                                <td className="px-4 py-3 text-slate-500">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-700">
                                                            {format(new Date(sale.date), 'dd MMM', { locale: id })}
                                                        </span>
                                                        <span className="text-xs">
                                                            {format(new Date(sale.date), 'HH:mm')}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                                    #{sale.order_id ? sale.order_id.substring(0, 8) : 'N/A'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-bold text-slate-800">
                                                    {formatRupiah(sale.total_amount)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>

                    {/* KANAN: Riwayat Token System (Expense) */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <History className="text-orange-500 h-5 w-5" />
                                <h3 className="font-bold text-slate-700">Mutasi Token System</h3>
                            </div>
                            <span className="text-xs text-slate-400">Log Aktivitas</span>
                        </div>

                        <div className="overflow-y-auto flex-1 p-4">
                            <div className="space-y-3">
                                {historyToken.map((item, index) => (
                                    <div key={index} className="flex items-center justify-between p-3 rounded-lg border border-slate-50 hover:bg-slate-50 transition">
                                        <div className="flex items-center gap-3">
                                            <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${item.type === 'in' ? 'bg-green-100 text-green-600' : 'bg-red-50 text-red-500'
                                                }`}>
                                                {item.type === 'in' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-700">{item.description}</p>
                                                <p className="text-xs text-slate-400">
                                                    {format(new Date(item.date), 'dd MMM, HH:mm', { locale: id })}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className={`text-sm font-bold ${item.type === 'in' ? 'text-green-600' : 'text-red-500'
                                                }`}>
                                                {item.type === 'in' ? '+' : '-'} {formatRupiah(item.amount)}
                                            </div>
                                            <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                                {item.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}