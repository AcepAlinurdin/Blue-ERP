import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
    Zap, LayoutDashboard, Database, Smartphone,
    ShieldCheck, TrendingUp, Store, ChevronRight,
    Play
} from 'lucide-react';

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-white font-sans selection:bg-blue-100 text-slate-900">
            {/* Navbar */}
            <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-xl text-blue-600">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                            <Store className="w-5 h-5" />
                        </div>
                        Blue ERP
                    </div>
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" className="text-slate-600 hover:text-blue-600" onClick={() => navigate('/login')}>
                            Masuk
                        </Button>
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6" onClick={() => navigate('/register')}>
                            Daftar Sekarang
                        </Button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
                <div className="absolute inset-0 -z-10">
                    <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-[800px] h-[800px] bg-blue-100/50 rounded-full blur-3xl opacity-50"></div>
                    <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-purple-100/50 rounded-full blur-3xl opacity-50"></div>
                </div>

                <div className="max-w-7xl mx-auto px-6 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-8 border border-blue-100 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        Sistem ERP #1 Untuk UMKM Indonesia
                    </div>

                    <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.1] animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
                        Kelola Bisnis Jadi <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Lebih Cerdas</span>
                    </h1>

                    <p className="text-xl text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
                        Platform Point of Sale & Manajemen Stok terintegrasi.
                        Pantau cabang, atur stok, dan analisis penjualan dalam satu dashboard real-time.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-10 duration-700 delay-300">
                        <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-8 h-12 text-lg shadow-xl shadow-blue-200 transition-all hover:scale-105" onClick={() => navigate('/register')}>
                            Coba Gratis Sekarang <ChevronRight className="ml-2 w-5 h-5" />
                        </Button>
                        <Button size="lg" variant="outline" className="rounded-full px-8 h-12 text-lg border-slate-200 hover:bg-slate-50 text-slate-700">
                            <Play className="mr-2 w-4 h-4 fill-slate-700" /> Demo Video
                        </Button>
                    </div>

                    {/* Dashboard Preview Mockup */}
                    <div className="mt-20 relative mx-auto max-w-5xl animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500">
                        <div className="rounded-2xl bg-slate-900 p-2 shadow-2xl ring-1 ring-slate-900/10">
                            <div className="rounded-xl bg-slate-800 overflow-hidden aspect-[16/9] relative">
                                {/* Realistic Dashboard Mockup */}
                                <div className="absolute inset-0 bg-slate-50 flex overflow-hidden">
                                    {/* Sidebar Mockup */}
                                    <div className="w-64 bg-slate-900 hidden md:flex flex-col p-4 border-r border-slate-800">
                                        <div className="flex items-center gap-2 text-white font-bold mb-8 px-2">
                                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                                <Store className="w-5 h-5 text-white" />
                                            </div>
                                            Blue ERP
                                        </div>
                                        <div className="space-y-1">
                                            <div className="bg-blue-600 text-white p-3 rounded-lg flex items-center gap-3 text-sm font-medium">
                                                <LayoutDashboard size={18} /> Dashboard
                                            </div>
                                            <div className="text-slate-400 p-3 rounded-lg flex items-center gap-3 text-sm font-medium hover:bg-slate-800/50">
                                                <Store size={18} /> Kasir
                                            </div>
                                            <div className="text-slate-400 p-3 rounded-lg flex items-center gap-3 text-sm font-medium hover:bg-slate-800/50">
                                                <Database size={18} /> Master Data
                                            </div>
                                            <div className="text-slate-400 p-3 rounded-lg flex items-center gap-3 text-sm font-medium hover:bg-slate-800/50">
                                                <TrendingUp size={18} /> Laporan
                                            </div>
                                        </div>
                                    </div>

                                    {/* Main Content Mockup */}
                                    <div className="flex-1 flex flex-col min-w-0 bg-slate-50/50">
                                        {/* Header */}
                                        <div className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6">
                                            <div className="h-8 w-64 bg-slate-100 rounded-full animate-pulse"></div>
                                            <div className="flex items-center gap-4">
                                                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                                                    <Zap size={16} />
                                                </div>
                                                <div className="h-8 w-8 bg-slate-200 rounded-full"></div>
                                            </div>
                                        </div>

                                        {/* Dashboard Body */}
                                        <div className="p-6 overflow-hidden">
                                            <div className="flex items-center justify-between mb-6">
                                                <div>
                                                    <h3 className="text-xl font-bold text-slate-800">Ringkasan Penjualan</h3>
                                                    <p className="text-slate-500 text-sm">Update terakhir: Baru saja</p>
                                                </div>
                                                <div className="h-9 w-32 bg-white border border-slate-200 rounded-lg shadow-sm"></div>
                                            </div>

                                            {/* Stats Grid */}
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                                                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                                            <TrendingUp size={16} />
                                                        </div>
                                                        <span className="text-sm text-slate-500 font-medium">Omzet Hari Ini</span>
                                                    </div>
                                                    <div className="text-2xl font-bold text-slate-900">Rp 2.450.000</div>
                                                    <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                                                        +12.5% <span className="text-slate-400 ml-1">vs kemarin</span>
                                                    </div>
                                                </div>
                                                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                                            <Store size={16} />
                                                        </div>
                                                        <span className="text-sm text-slate-500 font-medium">Total Transaksi</span>
                                                    </div>
                                                    <div className="text-2xl font-bold text-slate-900">84</div>
                                                    <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                                                        +8.2% <span className="text-slate-400 ml-1">vs kemarin</span>
                                                    </div>
                                                </div>
                                                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                                                            <Database size={16} />
                                                        </div>
                                                        <span className="text-sm text-slate-500 font-medium">Stok Menipis</span>
                                                    </div>
                                                    <div className="text-2xl font-bold text-slate-900">3 <span className="text-sm font-normal text-slate-400">Item</span></div>
                                                    <div className="text-xs text-orange-600 font-medium mt-1">
                                                        Perlu restock segera
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Chart & List Area */}
                                            <div className="grid grid-cols-3 gap-6 h-full">
                                                <div className="col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-4 relative overflow-hidden">
                                                    <div className="absolute inset-x-4 bottom-0 h-48 flex items-end justify-between px-2 gap-2 opacity-90">
                                                        {/* Fake Bar Chart */}
                                                        {[40, 60, 45, 70, 50, 80, 65, 85, 90, 75, 60, 95].map((h, i) => (
                                                            <div key={i} className="w-full bg-blue-500/10 hover:bg-blue-500/20 rounded-t-sm relative group transition-all" style={{ height: `${h}%` }}>
                                                                <div className="absolute bottom-0 inset-x-0 bg-blue-500 rounded-t-sm transition-all duration-1000" style={{ height: `${h * 0.4}%` }}></div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div className="col-span-1 bg-white rounded-xl border border-slate-100 shadow-sm p-4">
                                                    <h4 className="font-bold text-slate-800 mb-4 text-sm">Produk Terlaris</h4>
                                                    <div className="space-y-3">
                                                        {[1, 2, 3].map((i) => (
                                                            <div key={i} className="flex items-center gap-3">
                                                                <div className="w-10 h-10 bg-slate-100 rounded-lg"></div>
                                                                <div className="flex-1">
                                                                    <div className="h-3 w-20 bg-slate-100 rounded mb-1"></div>
                                                                    <div className="h-2 w-12 bg-slate-50 rounded"></div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-24 bg-slate-50">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-800 mb-4">Mengapa Memilih Blue ERP?</h2>
                        <p className="text-slate-500 max-w-2xl mx-auto">
                            Dirancang khusus untuk membantu bisnis F&B dan Retail berkembang lebih cepat dengan teknologi terkini.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {/* Feature 1 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 mb-6">
                                <Zap className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Real-time Sync</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Data penjualan dan stok tersinkronisasi detik itu juga. Pantau omzet dari mana saja tanpa delay.
                            </p>
                        </div>

                        {/* Feature 2 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 mb-6">
                                <LayoutDashboard className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Multi Cabang</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Kelola puluhan cabang dalam satu dashboard. Bandingkan performa antar outlet dengan mudah.
                            </p>
                        </div>

                        {/* Feature 3 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-6">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Keamanan Data</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Data Anda aman dengan enkripsi tingkat tinggi dan backup otomatis setiap hari.
                            </p>
                        </div>

                        {/* Feature 4 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600 mb-6">
                                <Database className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Token System Hemat</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Sistem biaya fleksibel dengan token. Bayar hanya saat Anda menggunakan sistem. Tanpa langganan bulanan mahal.
                            </p>
                        </div>

                        {/* Feature 5 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600 mb-6">
                                <Smartphone className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Mobile Friendly</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Kasir bisa menggunakan Tablet atau HP. Owner bisa pantau laporan sambil rebahan.
                            </p>
                        </div>

                        {/* Feature 6 */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                            <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center text-cyan-600 mb-6">
                                <TrendingUp className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Analisis Pintar</h3>
                            <p className="text-slate-500 leading-relaxed">
                                Laporan grafis yang mudah dipahami untuk membantu Anda mengambil keputusan bisnis yang tepat.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24">
                <div className="max-w-5xl mx-auto px-6">
                    <div className="bg-blue-600 rounded-3xl p-12 text-center text-white relative overflow-hidden">
                        {/* Background Patterns */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl"></div>

                        <div className="relative z-10">
                            <h2 className="text-3xl md:text-4xl font-bold mb-6">Siap Mengembangkan Bisnis Anda?</h2>
                            <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">
                                Bergabunglah bersama ribuan pebisnis lain yang telah beralih ke Blue ERP.
                                Daftar gratis hari ini, saldo awal Rp 40.000 untuk Anda!
                            </p>
                            <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 hover:text-blue-700 font-bold px-8 h-12 rounded-full text-lg shadow-lg" onClick={() => navigate('/register')}>
                                Mulai Gratis Sekarang
                            </Button>
                            <p className="text-blue-200 text-sm mt-6 opacity-80">
                                Tanpa Kartu Kredit • Setup Instant • Support 24/7
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-900 text-slate-400 py-12">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid md:grid-cols-4 gap-8 mb-12">
                        <div className="col-span-1 md:col-span-2">
                            <div className="flex items-center gap-2 font-bold text-xl text-white mb-4">
                                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                                    <Store className="w-5 h-5" />
                                </div>
                                Blue ERP
                            </div>
                            <p className="max-w-xs leading-relaxed">
                                Solusi manajemen bisnis modern untuk pertumbuhan tanpa batas. Sederhana, Cepat, dan Handal.
                            </p>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Produk</h4>
                            <ul className="space-y-2 text-sm">
                                <li>Isi Saldo Token</li>
                                <li>Fitur Kasir</li>
                                <li>Manajemen Stok</li>
                                <li>Laporan Keuangan</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Perusahaan</h4>
                            <ul className="space-y-2 text-sm">
                                <li>Tentang Kami</li>
                                <li>Hubungi Kami</li>
                                <li>Syarat & Ketentuan</li>
                                <li>Kebijakan Privasi</li>
                            </ul>
                        </div>
                    </div>
                    <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center text-sm">
                        <p>&copy; {new Date().getFullYear()} Blue ERP. All rights reserved.</p>
                        <p>Dibuat dengan ❤️ untuk UMKM Indonesia</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
