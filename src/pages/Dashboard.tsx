import { useQuery } from '@tanstack/react-query'; // NEW
import { DashboardService } from '@/services/DashboardService'; // NEW

// ... (keep unused imports for now if cleaner to not touch them, or clean them up)
// Cleaning imports
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Wallet,
    PlusCircle, AlertCircle,
    ArrowDownLeft, ArrowUpRight, History, Receipt, CalendarDays,
    Printer, Share2, TrendingUp, PackageMinus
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
        queryKey: ['dashboard_stats', user?.workshop_id, user?.id],
        queryFn: () => DashboardService.fetchDashboardData(user?.workshop_id || '', user?.id || ''),
        enabled: !!user?.id && !!user?.workshop_id,
        refetchInterval: 30000, // Refresh every 30s
    });

    const stats = data?.stats || { omzet: 0, transactionCount: 0, profit: 0 };
    const historyToken = data?.historyToken || [];
    const recentSales = data?.recentSales || [];
    const weeklySales = data?.weeklySales || [];
    const topProducts = data?.topProducts || [];
    const lowStockItems = data?.lowStockItems || [];

    // --- Export Handlers ---
    const handleExportWA = () => {
        const text = `*Laporan Harian BluePOS*\n\n` +
            `📅 Tanggal: ${format(new Date(), 'dd MMMM yyyy', { locale: id })}\n` +
            `💰 Omzet: ${formatRupiah(stats.omzet)}\n` +
            `📈 Profit: ${formatRupiah(stats.profit)}\n` +
            `🧾 Transaksi: ${stats.transactionCount}\n\n` +
            `*Produk Laris:*\n` +
            topProducts.map((p: any, i: number) => `${i + 1}. ${p.name} (${p.qty})`).join('\n') +
            `\n\n_Dibuat otomatis oleh BluePOS_`;

        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };

    const handlePrint = () => {
        window.print();
    };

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
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint} className="hidden sm:flex items-center gap-2">
                        <Printer size={16} /> Print PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportWA} className="flex items-center gap-2 text-green-600 border-green-200 hover:bg-green-50">
                        <Share2 size={16} /> WhatsApp
                    </Button>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600 border border-blue-200 ml-4">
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
                                onClick={() => navigate(`/topup/${user?.workshop_id}`)}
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

                {/* --- 2. GRAFIK BATANG PREMIUM (TREN MINGGUAN) --- */}
                <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                        <CalendarDays className="h-24 w-24 text-slate-900" />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 rounded-lg">
                                <CalendarDays className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-lg">Tren Pendapatan Bersih</h3>
                                <p className="text-xs text-slate-500">Pendapatan setelah potong biaya transaksi</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="text-xs text-slate-400 block mb-1 uppercase font-semibold">Total Pendapatan</span>
                            <span className="text-xl font-bold text-slate-800">
                                {formatRupiah(weeklySales.reduce((acc: number, curr: any) => acc + curr.total, 0))}
                            </span>
                        </div>
                    </div>

                    <div className="relative h-64 mt-10">
                        {/* Background Scale Lines */}
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                            {[1, 0.75, 0.5, 0.25, 0].map((step) => (
                                <div key={step} className="w-full border-t border-slate-100 flex justify-between items-end">
                                    <span className="text-[10px] text-slate-300 -mt-3.5 bg-white pr-2">
                                        {step === 0 ? '0' : formatRupiah(maxChartValue * step).replace('Rp\u00A0', '').split(',')[0]}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Bars Container */}
                        <div className="relative h-full flex items-end justify-between px-2 sm:px-8 gap-3 sm:gap-6">
                            {weeklySales.map((day, idx) => {
                                // Important: Force heightPercent to be a number and ensure maxChartValue is correct
                                const heightPercent = day.total <= 0 ? 2 : Math.min(100, Math.round((day.total / maxChartValue) * 100));
                                const isToday = isSameDay(new Date(day.date), new Date());

                                return (
                                    <div key={idx} className="flex-1 flex flex-col items-center group relative h-full">
                                        {/* Premium Tooltip */}
                                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-100 z-20 pointer-events-none">
                                            <div className="bg-slate-900 text-white p-2 rounded-lg shadow-xl text-center min-w-[120px] border border-slate-800">
                                                <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">{format(new Date(day.date), 'EEEE, d MMM', { locale: id })}</p>
                                                <p className="text-xs font-bold font-mono">Pendapatan: {formatRupiah(day.total)}</p>
                                                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 rotate-45"></div>
                                            </div>
                                        </div>

                                        {/* Container for the Bar - This must have height to allow % children */}
                                        <div className="flex-1 w-full flex items-end justify-center mb-3">
                                            <div
                                                className={`w-full max-w-[42px] relative rounded-t-xl transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                                                    ${isToday
                                                        ? 'bg-gradient-to-t from-blue-700 to-blue-400 shadow-[0_10px_20px_-5px_rgba(59,130,246,0.5)]'
                                                        : 'bg-slate-100 group-hover:bg-blue-200 group-hover:shadow-[0_10px_15px_-5px_rgba(203,213,225,0.5)]'
                                                    }`}
                                                style={{ height: `${heightPercent}%`, minHeight: '4px' }}
                                            >
                                                {/* Sparkle on top if active */}
                                                {isToday && <div className="absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-white/40 rounded-full blur-[1px]"></div>}
                                            </div>
                                        </div>

                                        {/* Label */}
                                        <span className={`text-[10px] sm:text-xs font-bold tracking-tight uppercase whitespace-nowrap pt-2 border-t border-transparent
                                            ${isToday ? 'text-blue-600 border-blue-200' : 'text-slate-400 opacity-80'}`}>
                                            {day.dayName}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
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
                                            <tr key={i} className="hover:bg-slate-50 transition group">
                                                <td className="px-4 py-4 text-slate-500">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-700 group-hover:text-blue-600 transition-colors">
                                                            {format(new Date(sale.date), 'dd MMM', { locale: id })}
                                                        </span>
                                                        <span className="text-[11px] opacity-70">
                                                            {format(new Date(sale.date), 'HH:mm')}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-mono text-[11px] text-slate-400">#{sale.id.substring(0, 8)}</span>
                                                        <span className="text-xs font-semibold text-slate-600 truncate max-w-[120px]">
                                                            {sale.customer_name || 'Pelanggan'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-right">
                                                    <div className="flex flex-col items-end">
                                                        <span className="font-bold text-slate-900">{formatRupiah(sale.total_amount)}</span>
                                                        <span className="text-[9px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full font-bold uppercase tracking-wider">Lunas</span>
                                                    </div>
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

                {/* --- 4. DATA ANALITIK TAMBAHAN (TERLARIS & STOK) --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* PRODUK TERLARIS */}
                    <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="text-blue-600 h-5 w-5" />
                                <h3 className="font-bold text-slate-700">Produk Terlaris (30 Hari)</h3>
                            </div>
                        </div>
                        <div className="p-0">
                            {topProducts.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 text-sm">Belum ada data penjualan cukup.</div>
                            ) : (
                                <div>
                                    {topProducts.map((product: any, index: number) => (
                                        <div key={index} className="flex items-center justify-between p-4 border-b last:border-0 border-slate-50 hover:bg-slate-50">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm
                                                    ${index === 0 ? 'bg-yellow-100 text-yellow-700' :
                                                        index === 1 ? 'bg-slate-100 text-slate-700' :
                                                            index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-500'}`}>
                                                    #{index + 1}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-700">{product.name}</p>
                                                    <p className="text-xs text-slate-400">Terjual {product.qty} item</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-slate-900">{formatRupiah(product.totalSales)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* STOK MENIPIS */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <PackageMinus className="text-red-500 h-5 w-5" />
                                <h3 className="font-bold text-slate-700">Stok Menipis</h3>
                            </div>
                        </div>
                        <div className="p-0">
                            {lowStockItems.length === 0 ? (
                                <div className="p-8 text-center text-green-600 text-sm bg-green-50 m-4 rounded-lg border border-green-100">
                                    Aman! Tidak ada stok crisis.
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {lowStockItems.map((item: any) => (
                                        <div key={item.id} className="p-3 hover:bg-red-50/10 transition">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="font-medium text-slate-700">{item.name}</span>
                                                <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                                                    Sisa: {item.stock} {item.unit}
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                                <div
                                                    className="bg-red-500 h-full rounded-full"
                                                    style={{ width: `${Math.min(100, (item.stock / (item.min_stock || 10)) * 100)}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}