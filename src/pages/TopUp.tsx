import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/store/authContext';
import { ArrowLeft, Wallet, CreditCard, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/store/ToastContext';
import { TransactionService } from '@/services/TransactionService';

export default function TopUp() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showToast } = useToast();
    const [amount, setAmount] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [transferInfo, setTransferInfo] = useState<any>(null);

    // 1. Load Script Midtrans Snap saat halaman dibuka


    const handleTopUp = async () => {
        const nominal = parseInt(amount.replace(/\./g, ''));

        if (!nominal || nominal < 10000) {
            showToast("Minimal Top Up Rp 10.000", "error");
            return;
        }

        setLoading(true);

        try {
            if (!user?.id || !user?.workshop_id) throw new Error("User/Toko tidak ditemukan");

            // Create Top Up Transaction
            const trx = await TransactionService.createTopUp(nominal, user.id, user.workshop_id);

            // Show Transfer Instructions
            const finalAmount = trx.amount + (trx.unique_code || 0);
            setTransferInfo({
                ...trx,
                finalAmount
            });

            showToast("Silahkan lakukan transfer.", "success");
        } catch (error: any) {
            console.error("TopUp Error:", error);
            showToast("Terjadi kesalahan: " + error.message, "error");
        } finally {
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

            {/* Transfer Info Modal */}
            {transferInfo && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 text-center animate-in zoom-in-95 duration-200">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="text-2xl">🏦</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Instruksi Top Up</h3>
                        <p className="text-slate-500 text-sm mb-6">Silahkan transfer ke rekening berikut:</p>

                        <div className="bg-slate-50 border rounded-lg p-4 mb-6">
                            <p className="font-bold text-slate-700">BlueERP (Sandbox)</p>
                            <p className="font-mono text-xl font-bold mb-2">1234567890</p>
                            <hr className="my-2" />
                            <p className="text-xs text-slate-400">Total Transfer (Wajib Tepat)</p>
                            <p className="text-2xl font-bold text-blue-600 font-mono">
                                {formatRupiah(transferInfo.finalAmount)}
                            </p>
                            <p className="text-[10px] text-red-500 mt-1 font-bold">
                                *Termasuk kode unik {transferInfo.unique_code}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <button
                                onClick={() => {
                                    showToast("Mengecek pembayaran...", "info");
                                    setTransferInfo(null);
                                    navigate('/dashboard');
                                }}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg"
                            >
                                Saya Sudah Transfer
                            </button>
                            <button
                                onClick={() => setTransferInfo(null)}
                                className="w-full text-slate-400 hover:text-slate-600 font-medium py-2 text-sm"
                            >
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}