import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/authContext';
import { Loader2, Receipt, Wallet, CreditCard, Banknote, X, ChevronRight, ShoppingBag } from 'lucide-react';
import ReceiptModal from '@/components/pos/ReceiptModal';

// --- KONFIGURASI ---
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "SB-Mid-client-GANTI_KEY_INI";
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

    // STATE BARU: Memisahkan bill yang dipilih vs status modal terbuka
    const [selectedBill, setSelectedBill] = useState<any>(null);
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    const [isProcessing, setIsProcessing] = useState(false);

    // --- EFFECT: Load Script Midtrans & Auto Refresh URL (Sama seperti sebelumnya) ---
    useEffect(() => {
        const snapScript = "https://app.sandbox.midtrans.com/snap/snap.js";
        const script = document.createElement('script');
        script.src = snapScript;
        script.setAttribute('data-client-key', MIDTRANS_CLIENT_KEY);
        script.async = true;
        document.body.appendChild(script);

        return () => { document.body.removeChild(script); };
    }, []);

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        if (query.get('transaction_status') || query.get('order_id')) {
            fetchPendingBills();
            setTimeout(() => {
                const cleanUrl = window.location.origin + window.location.pathname;
                window.history.replaceState({}, document.title, cleanUrl);
            }, 500);
        }
    }, []);

    const fetchPendingBills = async () => {
        setLoading(true);
        const { data } = await supabase
            .from('transactions')
            .select(`*, transaction_items (*, products (name, image_url))`) // Ambil image_url jika ada
            .eq('status', 'completed')
            .is('cashier_id', null)
            .order('date', { ascending: true });

        if (data) setPendingBills(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchPendingBills();
        const channel = supabase
            .channel('pos-bills')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => fetchPendingBills())
            .subscribe();
        return () => { channel.unsubscribe(); };
    }, []);

    // --- FUNCTION: Finalisasi & Payment (Logika Sama) ---
    const finalizeTransaction = async (bill: any, method: string) => {
        try {
            const { error } = await supabase
                .from('transactions')
                .update({
                    status: 'paid',
                    cashier_id: user?.id,
                    payment_method: method
                })
                .eq('id', bill.id);

            if (error) throw error;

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

            setSelectedBill(null);
            setShowPaymentModal(false); // Tutup modal
            fetchPendingBills();

        } catch (error: any) {
            alert('Gagal update database: ' + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const processPayment = async (method: 'cash' | 'midtrans') => {
        if (!selectedBill) return;
        setIsProcessing(true);

        if (method === 'cash') {
            await finalizeTransaction(selectedBill, 'cash');
            return;
        }

        if (method === 'midtrans') {
            try {
                const uniqueOrderId = `${selectedBill.id}-${new Date().getTime()}`;
                const response = await fetch(EDGE_FUNCTION_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
                    },
                    body: JSON.stringify({
                        order_id: uniqueOrderId,
                        gross_amount: selectedBill.total_amount,
                        customer_name: selectedBill.customer_name
                    })
                });

                const data = await response.json();
                if (!response.ok) throw new Error(data.error || "Gagal menghubungi server");

                // @ts-ignore
                window.snap.pay(data.token, {
                    onSuccess: () => finalizeTransaction(selectedBill, 'midtrans'),
                    onPending: () => { alert("Menunggu pembayaran..."); setIsProcessing(false); },
                    onError: () => { alert("Pembayaran gagal!"); setIsProcessing(false); },
                    onClose: () => setIsProcessing(false)
                });

            } catch (error: any) {
                alert('Gagal memproses Midtrans: ' + error.message);
                setIsProcessing(false);
            }
        }
    };

    return (
        <div className="flex h-[100dvh] w-full bg-slate-50 overflow-hidden flex-col">

            {/* Header Global */}
            <header className="bg-white border-b px-6 py-3 flex justify-between items-center shadow-sm z-20 shrink-0 h-16">
                <h1 className="text-xl font-bold flex items-center gap-2 text-slate-800 tracking-tight">
                    <span className="bg-blue-600 text-white p-1.5 rounded-lg"><Wallet size={20} /></span>
                    MFOOD<span className="text-blue-600">POS</span>
                </h1>
                <div className="flex items-center gap-4">
                    <div className="text-sm font-medium px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-100">
                        {pendingBills.length} Antrian
                    </div>
                </div>
            </header>

            {/* Main Layout: Split View */}
            <div className="flex flex-1 overflow-hidden">

                {/* BAGIAN KIRI: List Daftar Tagihan */}
                <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    <div className="mb-4">
                        <h2 className="text-lg font-bold text-slate-700">Pilih Pesanan</h2>
                        <p className="text-sm text-slate-400">Silakan pilih pesanan untuk melihat detail dan melakukan pembayaran.</p>
                    </div>

                    {loading ? (
                        <div className="flex h-60 items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                        </div>
                    ) : pendingBills.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-60 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                            <Receipt size={48} className="mb-3 opacity-20" />
                            <p>Tidak ada tagihan aktif.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {pendingBills.map((bill) => (
                                <div
                                    key={bill.id}
                                    className={`
                                        group relative bg-white p-5 rounded-xl border transition-all cursor-pointer hover:shadow-md
                                        ${selectedBill?.id === bill.id ? 'ring-2 ring-blue-500 border-transparent shadow-lg' : 'border-slate-200'}
                                    `}
                                    onClick={() => setSelectedBill(bill)}
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h3 className="font-bold text-lg text-slate-800 line-clamp-1">{bill.customer_name}</h3>
                                            <div className="text-xs text-slate-400 font-mono">#{bill.id.slice(0, 8)}</div>
                                        </div>
                                        <div className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded">
                                            READY
                                        </div>
                                    </div>

                                    <div className="text-sm text-slate-500 mb-4 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <div className="flex justify-between items-center">
                                            <span>Total Item:</span>
                                            <span className="font-bold text-slate-700">{bill.transaction_items.length}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-dashed border-slate-100">
                                        <div className="font-bold text-blue-600 text-lg">
                                            {formatRupiah(bill.total_amount)}
                                        </div>
                                        <button
                                            className={`
                                                px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1
                                                ${selectedBill?.id === bill.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600'}
                                            `}
                                        >
                                            {selectedBill?.id === bill.id ? 'Terpilih' : 'Pilih'} <ChevronRight size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>

                {/* BAGIAN KANAN: Sidebar Detail (Order Summary) */}
                <aside className="w-[400px] bg-white border-l shadow-xl z-10 flex flex-col h-full relative">
                    {selectedBill ? (
                        <>
                            {/* Header Sidebar */}
                            <div className="p-6 border-b">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-800">Order Details</h2>
                                        <p className="text-sm text-slate-500 mt-1">
                                            Pelanggan: <span className="font-semibold text-slate-700">{selectedBill.customer_name}</span>
                                        </p>
                                        <p className="text-xs text-slate-400 font-mono mt-1">ID: {selectedBill.id}</p>
                                    </div>
                                    <button onClick={() => setSelectedBill(null)} className="text-slate-400 hover:text-blue-500">
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            {/* List Item di Sidebar */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                                {selectedBill.transaction_items.map((item: any) => (
                                    <div key={item.id} className="flex gap-4 items-center">
                                        {/* Placeholder Image jika tidak ada gambar */}
                                        <div className="h-14 w-14 bg-slate-100 rounded-lg flex items-center justify-center shrink-0 border">
                                            {item.products?.image_url ? (
                                                <img src={item.products.image_url} alt="" className="h-full w-full object-cover rounded-lg" />
                                            ) : (
                                                <ShoppingBag className="text-slate-300" size={24} />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-semibold text-slate-800 text-sm">{item.products?.name}</h4>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                {formatRupiah(item.price_at_sale)} x {item.qty}
                                            </div>
                                        </div>
                                        <div className="font-semibold text-slate-700 text-sm">
                                            {formatRupiah(item.price_at_sale * item.qty)}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Footer Sidebar (Total & Tombol Bayar) */}
                            <div className="p-6 bg-slate-50 border-t space-y-3">
                                <div className="flex justify-between text-sm text-slate-600">
                                    <span>Subtotal</span>
                                    <span>{formatRupiah(selectedBill.total_amount)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-slate-600">
                                    <span>Pajak (0%)</span> {/* Sesuaikan jika ada pajak */}
                                    <span>Rp 0</span>
                                </div>
                                <div className="flex justify-between items-center text-xl font-bold text-slate-900 pt-3 border-t">
                                    <span>TOTAL</span>
                                    <span className="text-blue-600">{formatRupiah(selectedBill.total_amount)}</span>
                                </div>

                                <button
                                    onClick={() => setShowPaymentModal(true)}
                                    className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    <Wallet size={20} />
                                    BAYAR SEKARANG
                                </button>
                            </div>
                        </>
                    ) : (
                        // Tampilan Kosong Sidebar
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8 text-center bg-slate-50/50">
                            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                <Receipt size={32} className="text-slate-300" />
                            </div>
                            <h3 className="font-bold text-slate-600 mb-2">Belum ada pesanan dipilih</h3>
                            <p className="text-sm">Klik tombol "Pilih" pada daftar pesanan di sebelah kiri untuk melihat detail.</p>
                        </div>
                    )}
                </aside>
            </div>

            {/* MODAL PILIHAN PEMBAYARAN (Hanya muncul jika showPaymentModal true) */}
            {showPaymentModal && selectedBill && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative">
                        {/* Header Modal */}
                        <div className="bg-slate-50 p-4 border-b flex justify-between items-center">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Metode Pembayaran</h2>
                                <p className="text-xs text-slate-500">Total: <span className="font-bold text-blue-600">{formatRupiah(selectedBill.total_amount)}</span></p>
                            </div>
                            <button
                                onClick={() => !isProcessing && setShowPaymentModal(false)}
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