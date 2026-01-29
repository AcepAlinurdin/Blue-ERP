import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/authContext';
import { ArrowLeft, Wallet, CreditCard, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/store/ToastContext';
import { TransactionService } from '@/services/TransactionService';

// URL Edge Function (Pastikan URL ini benar sesuai project kamu)
const EDGE_FUNCTION_URL = "https://lwgdqaujnkyldbzxunak.supabase.co/functions/v1/midtrans-token";

export default function TopUp() {
    const navigate = useNavigate();
    const { refreshBalance, user } = useAuth(); // Destructure user here
    const { showToast } = useToast();
    const [amount, setAmount] = useState<string>('');
    const [loading, setLoading] = useState(false);

    // 1. Load Script Midtrans Snap saat halaman dibuka
    useEffect(() => {
        const snapScript = "https://app.sandbox.midtrans.com/snap/snap.js";
        // Client Key wajib ada di .env (VITE_MIDTRANS_CLIENT_KEY)
        const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "";

        const script = document.createElement('script');
        script.src = snapScript;
        script.setAttribute('data-client-key', clientKey);
        script.async = true;
        document.body.appendChild(script);

        return () => {
            if (document.body.contains(script)) {
                document.body.removeChild(script);
            }
        };
    }, []);

    const handleTopUp = async () => {
        // Konversi string ke angka
        const nominal = parseInt(amount.replace(/\./g, '')); // Hapus titik jika ada

        if (!nominal || nominal < 10000) {
            showToast("Minimal Top Up Rp 10.000", "error");
            return;
        }

        setLoading(true);

        try {
            // A. Buat Transaksi di Database Supabase (Status: Pending) via Service
            if (!user?.id || !user?.workshop_id) throw new Error("User/Toko tidak ditemukan");
            const trx = await TransactionService.createTopUp(nominal, user.id, user.workshop_id);

            // B. Generate Order ID yang PENDEK (Solusi Error 'Too Long')
            // Format: TOPUP-8CharUUID-Timestamp (Total ~26 karakter)
            const shortUuid = trx.id.substring(0, 8);
            const timestamp = Math.floor(Date.now() / 1000);
            const orderId = `TOPUP-${shortUuid}-${timestamp}`;

            console.log("Order ID Generated:", orderId);

            // C. Minta Token ke Edge Function
            const response = await fetch(EDGE_FUNCTION_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
                },
                body: JSON.stringify({
                    order_id: orderId,
                    gross_amount: nominal,
                    customer_name: "Owner System",
                    customer_email: "owner@bluepos.com"
                })
            });

            const data = await response.json();

            // Cek Error dari Function/Midtrans
            if (!response.ok) {
                throw new Error(data.error || "Gagal menghubungi server pembayaran");
            }

            if (!data.token) {
                throw new Error("Token pembayaran tidak diterima dari Midtrans");
            }

            // D. Munculkan Popup Midtrans (Snap)
            // @ts-ignore
            window.snap.pay(data.token, {
                onSuccess: async function (result: any) {
                    // Update status jadi PAID di database via Service
                    await TransactionService.completeTopUp(trx.id, result.payment_type);

                    // Refresh balance immediately
                    await refreshBalance();

                    showToast("✅ Top Up Berhasil! Saldo Token telah bertambah.", "success");
                    // Redirect explicit to user's dashboard
                    if (user?.workshop_id) {
                        navigate(`/dashboard/${user.workshop_id}`);
                    } else {
                        navigate('/dashboard');
                    }
                },
                onPending: function (result: any) {
                    showToast("⏳ Menunggu pembayaran...", "info");
                    setLoading(false);
                },
                onError: function (result: any) {
                    console.error("Midtrans Error:", result);
                    showToast("❌ Pembayaran gagal!", "error");
                    setLoading(false);
                },
                onClose: function () {
                    showToast("⚠️ Pembayaran dibatalkan", "warning");
                    setLoading(false);
                }
            });

        } catch (error: any) {
            console.error("TopUp Error:", error);
            showToast("Terjadi kesalahan: " + error.message, "error");
            setLoading(false);
        }
    };

    // Helper format rupiah visual
    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 pt-10">
            {/* Tombol Back */}
            <div className="w-full max-w-md mb-6">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center text-slate-600 gap-2 font-medium hover:text-slate-900 transition"
                >
                    <ArrowLeft size={20} /> Kembali ke Dashboard
                </button>
            </div>

            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden border border-slate-100">
                {/* Card Header */}
                <div className="bg-blue-600 p-6 text-white">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-white/20 rounded-lg">
                            <Wallet className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-xl font-bold">Isi Saldo Token</h1>
                    </div>
                    <p className="text-blue-100 text-sm opacity-90">
                        Saldo dibutuhkan untuk biaya operasional sistem per transaksi.
                    </p>
                </div>

                <div className="p-6">
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                        Masukkan Nominal Top Up
                    </label>

                    <div className="relative mb-6">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-lg">Rp</span>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none text-2xl font-bold text-slate-800 transition placeholder:text-slate-300"
                            placeholder="0"
                            min="10000"
                        />
                    </div>

                    <p className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Pilih Nominal Cepat</p>
                    <div className="grid grid-cols-2 gap-3 mb-8">
                        {[20000, 50000, 100000, 200000].map(val => (
                            <button
                                key={val}
                                onClick={() => setAmount(val.toString())}
                                className={`py-3 px-4 rounded-xl text-sm font-bold transition border border-transparent
                                    ${amount === val.toString()
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                {formatRupiah(val).replace(',00', '')}
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={handleTopUp}
                        disabled={loading || !amount || parseInt(amount) < 10000}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200 transition-all active:scale-[0.98]"
                    >
                        {loading ? <Loader2 className="animate-spin" /> : <CreditCard size={20} />}
                        {loading ? 'Memproses...' : 'Bayar Sekarang'}
                    </button>

                    <div className="mt-6 flex items-center justify-center gap-2 text-slate-400 text-xs">
                        <CheckCircle size={14} className="text-green-500" />
                        <span>Pembayaran Aman & Otomatis via Midtrans</span>
                    </div>
                </div>
            </div>

            <div className="mt-6 max-w-md text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-50 text-yellow-700 text-xs rounded-full border border-yellow-100">
                    <AlertCircle size={14} />
                    <span>Minimal Top Up Rp 10.000</span>
                </div>
            </div>
        </div>
    );
}