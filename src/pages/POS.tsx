import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/authContext';
import { Loader2, Receipt, Wallet, CreditCard, Banknote, X } from 'lucide-react';
import ReceiptModal from '@/components/pos/ReceiptModal';

// --- KONFIGURASI ---

// 1. Client Key Midtrans (Pastikan ada di .env)
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "SB-Mid-client-GANTI_KEY_INI";

// 2. URL Edge Function Supabase (Sesuai dengan project kamu)
const EDGE_FUNCTION_URL = "https://lwgdqaujnkyldbzxunak.supabase.co/functions/v1/midtrans-token";

// Helper Format Rupiah
const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export default function POS() {
    const { user } = useAuth();

    // State Management
    const [pendingBills, setPendingBills] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [receiptData, setReceiptData] = useState<any>(null);
    const [selectedBill, setSelectedBill] = useState<any>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    // --- EFFECT 1: Load Script Midtrans ---
    useEffect(() => {
        // Gunakan URL Sandbox. Ganti ke app.midtrans.com jika Production
        const snapScript = "https://app.sandbox.midtrans.com/snap/snap.js";

        const script = document.createElement('script');
        script.src = snapScript;
        script.setAttribute('data-client-key', MIDTRANS_CLIENT_KEY);
        script.async = true;

        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        };
    }, []);

    // --- EFFECT 2: Auto Refresh & Bersihkan URL (VERSI UPDATE) ---
    useEffect(() => {
        // Ambil parameter dari URL
        const query = new URLSearchParams(window.location.search);

        // Cek apakah user baru saja kembali dari Midtrans (redirect)
        if (query.get('transaction_status') || query.get('order_id')) {
            console.log("Mendeteksi kembalian dari Midtrans, merefresh data...");

            // 1. Refresh data tagihan agar yang sudah dibayar hilang dari list
            fetchPendingBills();

            // 2. Bersihkan URL (Hapus ?order_id=... dll)
            // Kita pakai setTimeout agar tidak bentrok dengan loading React Router
            setTimeout(() => {
                const cleanUrl = window.location.origin + window.location.pathname;
                window.history.replaceState({}, document.title, cleanUrl);
                console.log("URL berhasil dibersihkan.");
            }, 500); // Delay 0.5 detik
        }
    }, []);

    // --- FUNCTION: Fetch Data Tagihan ---
    const fetchPendingBills = async () => {
        setLoading(true);
        // Ambil transaksi: Status 'completed' (selesai masak), tapi belum ada kasir (belum bayar)
        const { data } = await supabase
            .from('transactions')
            .select(`*, transaction_items (*, products (name))`)
            .eq('status', 'completed')
            .is('cashier_id', null)
            .order('date', { ascending: true });

        if (data) setPendingBills(data);
        setLoading(false);
    };

    // --- EFFECT 3: Realtime Subscription ---
    useEffect(() => {
        fetchPendingBills();

        const channel = supabase
            .channel('pos-bills')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'transactions' },
                () => {
                    fetchPendingBills();
                }
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
    }, []);

    // --- FUNCTION: Finalisasi Transaksi (Simpan ke DB) ---
    const finalizeTransaction = async (bill: any, method: string) => {
        try {
            // 1. Update status jadi 'paid'
            // Trigger SQL di database akan otomatis memotong stok barang
            const { error } = await supabase
                .from('transactions')
                .update({
                    status: 'paid',
                    cashier_id: user?.id,
                    payment_method: method
                })
                .eq('id', bill.id);

            if (error) throw error;

            // 2. Siapkan Data Struk
            const receiptItems = bill.transaction_items.map((item: any) => ({
                ...item,
                price: item.price_at_sale,
                quantity: item.qty,
                name: item.products?.name || 'Unknown'
            }));

            setReceiptData({
                id: bill.id,
                date: bill.date,
                items: receiptItems,
                total: bill.total_amount,
                paymentMethod: method === 'cash' ? 'Tunai' : 'QRIS/Transfer',
                customerName: bill.customer_name
            });

            // 3. Reset UI
            setSelectedBill(null);
            fetchPendingBills(); // Refresh list agar tagihan hilang

        } catch (error: any) {
            alert('Gagal update database: ' + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    // --- FUNCTION: Proses Pembayaran ---
    const processPayment = async (method: 'cash' | 'midtrans') => {
        if (!selectedBill) return;
        setIsProcessing(true);

        // A. Bayar Tunai
        if (method === 'cash') {
            await finalizeTransaction(selectedBill, 'cash');
            return;
        }

        // B. Bayar Midtrans (Non-Tunai)
        if (method === 'midtrans') {
            try {
                // Generate Order ID Unik (ID Transaksi + Timestamp)
                const uniqueOrderId = `${selectedBill.id}-${new Date().getTime()}`;

                // 1. Request Token ke Supabase Edge Function
                const response = await fetch(EDGE_FUNCTION_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` // Fix Auth
                    },
                    body: JSON.stringify({
                        order_id: uniqueOrderId,
                        gross_amount: selectedBill.total_amount,
                        customer_name: selectedBill.customer_name
                    })
                });

                const data = await response.json();

                if (!response.ok) throw new Error(data.error || "Gagal menghubungi server pembayaran");
                if (!data.token) throw new Error("Token pembayaran tidak diterima");

                // 2. Munculkan Popup Midtrans
                // @ts-ignore
                window.snap.pay(data.token, {
                    onSuccess: function (result: any) {
                        // Jika sukses, langsung update DB
                        finalizeTransaction(selectedBill, 'midtrans');
                    },
                    onPending: function (result: any) {
                        alert("Menunggu pembayaran...");
                        setIsProcessing(false);
                    },
                    onError: function (result: any) {
                        alert("Pembayaran gagal!");
                        setIsProcessing(false);
                    },
                    onClose: function () {
                        // alert('Popup ditutup tanpa pembayaran.');
                        setIsProcessing(false);
                    }
                });

            } catch (error: any) {
                console.error("Payment Error:", error);
                alert('Gagal memproses Midtrans: ' + error.message);
                setIsProcessing(false);
            }
        }
    };

    return (
        <div className="flex h-[100dvh] w-full bg-slate-50 overflow-hidden flex-col relative">

            {/* Header */}
            <div className="bg-white border-b p-4 flex justify-between items-center shadow-sm z-10">
                <h1 className="text-xl font-bold flex items-center gap-2 text-slate-800">
                    <Wallet className="text-blue-600" />
                    Kasir (Antrian Pembayaran)
                </h1>
                <div className="text-sm text-slate-500">
                    {pendingBills.length} Menunggu Pembayaran
                </div>
            </div>

            {/* List Tagihan */}
            <div className="flex-1 overflow-y-auto p-4">
                {loading ? (
                    <div className="flex h-full items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                    </div>
                ) : pendingBills.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Receipt size={64} className="mb-4 opacity-20" />
                        <p>Tidak ada tagihan yang menunggu pembayaran.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {pendingBills.map((bill) => (
                            <div key={bill.id} className="bg-white p-5 rounded-xl shadow-sm border hover:shadow-md transition-all flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-800 line-clamp-1">{bill.customer_name}</h3>
                                    <div className="text-xs text-slate-400 mb-2 font-mono">#{bill.id.slice(0, 8)}</div>

                                    {/* Item Preview */}
                                    <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded">
                                        {bill.transaction_items[0]?.qty}x {bill.transaction_items[0]?.products?.name}
                                        {bill.transaction_items.length > 1 && ` + ${bill.transaction_items.length - 1} item lain`}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xl font-bold text-blue-600 my-3">{formatRupiah(bill.total_amount)}</div>
                                    <button
                                        onClick={() => setSelectedBill(bill)}
                                        className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Wallet size={16} /> Bayar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* MODAL PILIHAN PEMBAYARAN */}
            {selectedBill && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative">
                        {/* Header Modal */}
                        <div className="bg-slate-50 p-4 border-b flex justify-between items-center">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Metode Pembayaran</h2>
                                <p className="text-xs text-slate-500">Total: <span className="font-bold text-blue-600">{formatRupiah(selectedBill.total_amount)}</span></p>
                            </div>
                            <button
                                onClick={() => !isProcessing && setSelectedBill(null)}
                                disabled={isProcessing}
                                className="p-2 hover:bg-slate-200 rounded-full text-slate-500 disabled:opacity-50"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Body Modal */}
                        <div className="p-6 grid grid-cols-2 gap-4">
                            <button
                                disabled={isProcessing}
                                onClick={() => processPayment('cash')}
                                className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-slate-100 hover:bg-green-50 hover:border-green-500 transition-all disabled:opacity-50 group"
                            >
                                <div className="bg-green-100 p-3 rounded-full group-hover:scale-110 transition-transform">
                                    <Banknote size={28} className="text-green-600" />
                                </div>
                                <span className="font-bold text-slate-700 text-sm">Tunai</span>
                            </button>

                            <button
                                disabled={isProcessing}
                                onClick={() => processPayment('midtrans')}
                                className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-slate-100 hover:bg-blue-50 hover:border-blue-500 transition-all disabled:opacity-50 group"
                            >
                                <div className="bg-blue-100 p-3 rounded-full group-hover:scale-110 transition-transform">
                                    <CreditCard size={28} className="text-blue-600" />
                                </div>
                                <span className="font-bold text-slate-700 text-sm">QRIS / Transfer</span>
                            </button>
                        </div>

                        {/* Loading Overlay */}
                        {isProcessing && (
                            <div className="absolute inset-0 bg-white/90 flex items-center justify-center flex-col gap-3 z-10">
                                <Loader2 className="animate-spin text-blue-600" size={40} />
                                <div className="text-center">
                                    <p className="font-bold text-slate-800">Sedang Memproses...</p>
                                    <p className="text-xs text-slate-500">Jangan tutup halaman ini.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Struk */}
            <ReceiptModal isOpen={!!receiptData} onClose={() => setReceiptData(null)} data={receiptData} />
        </div>
    );
}