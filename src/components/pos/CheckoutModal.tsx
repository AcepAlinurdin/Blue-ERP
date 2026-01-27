import { useState, useEffect } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, CreditCard, Banknote, Loader2, QrCode } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/store/ToastContext'; // NEW

// --- FIX 1: Definisikan window.snap agar TypeScript tidak marah ---
declare global {
    interface Window {
        snap: any;
    }
}

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    totalAmount: number;
    onProcessPayment: (method: string, cashAmount?: number, change?: number) => void;
}

export default function CheckoutModal({ isOpen, onClose, totalAmount, onProcessPayment }: CheckoutModalProps) {
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
    const [cashGiven, setCashGiven] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const { showToast } = useToast(); // NEW Hook

    // Pecahan Uang untuk Shortcut
    const moneyShortcuts = [20000, 50000, 100000];

    // --- LOAD MIDTRANS SNAP SCRIPT ---
    useEffect(() => {
        const snapScript = "https://app.sandbox.midtrans.com/snap/snap.js";
        const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "";

        // Cek kalau script sudah ada biar gak double
        if (!document.querySelector(`script[src="${snapScript}"]`)) {
            const script = document.createElement('script');
            script.src = snapScript;
            script.setAttribute('data-client-key', clientKey);
            script.async = true;
            document.body.appendChild(script);
        }
    }, []);

    const handleProcess = async () => {
        if (paymentMethod === 'CASH') {
            const given = parseInt(cashGiven.replace(/\./g, '')) || 0;
            if (given < totalAmount) {
                showToast("Uang tunai kurang!", "error"); // Replaced Alert
                return;
            }
            // Proses Cash (Langsung panggil parent)
            onProcessPayment('CASH', given, given - totalAmount);
            setCashGiven('');
        } else {
            // --- PROSES QRIS / CASHLESS (Via Edge Function) ---
            setLoading(true);
            try {
                // 1. Generate Order ID Unik
                // Format: ORDER-Timestamp-Random3Digit (Biar pendek < 50 char)
                const orderId = `ORDER-${Math.floor(Date.now() / 1000)}-${Math.floor(Math.random() * 1000)}`;

                // 2. Minta Token ke Supabase Edge Function
                // URL Function kamu (Pastikan ENV VITE_SUPABASE_URL sudah benar di Vercel)
                const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/midtrans-token`;

                const response = await fetch(functionUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
                    },
                    body: JSON.stringify({
                        order_id: orderId,
                        gross_amount: totalAmount,
                        customer_name: "Pelanggan Umum"
                    })
                });

                const data = await response.json();

                if (!response.ok) throw new Error(data.error || "Gagal request token pembayaran");
                if (!data.token) throw new Error("Token Midtrans tidak diterima");

                // 3. Munculkan Popup Snap
                window.snap.pay(data.token, {
                    onSuccess: function (result: any) {
                        console.log("Payment Success:", result);
                        // Beri tahu parent bahwa pembayaran sukses via QRIS
                        onProcessPayment('QRIS', totalAmount, 0);
                        setLoading(false);
                        showToast("Pembayaran Berhasil!", "success"); // NEW
                    },
                    onPending: function (result: any) {
                        console.log("Payment Pending:", result);
                        showToast("Pembayaran tertunda/belum selesai.", "info"); // Replaced alert
                        setLoading(false);
                    },
                    onError: function (result: any) {
                        console.log("Payment Error:", result);
                        showToast("Pembayaran gagal!", "error"); // Replaced alert
                        setLoading(false);
                    },
                    onClose: function () {
                        console.log("Customer closed the popup without finishing the payment");
                        showToast("Pembayaran dibatalkan", "info"); // NEW
                        setLoading(false);
                    }
                });

            } catch (error: any) {
                console.error("Payment Error:", error);
                showToast("Terjadi kesalahan sistem pembayaran: " + error.message, "error"); // Replaced alert
                setLoading(false);
            }
        }
    };

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-white">
                <DialogHeader>
                    <DialogTitle className="text-center font-bold text-xl flex items-center justify-center gap-2">
                        <CreditCard size={24} className="text-blue-600" /> Pembayaran
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Total Tagihan */}
                    <div className="text-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <p className="text-sm text-slate-500 mb-1">Total Tagihan</p>
                        <h2 className="text-3xl font-bold text-slate-800">{formatRupiah(totalAmount)}</h2>
                    </div>

                    {/* Pilihan Metode */}
                    <div className="grid grid-cols-2 gap-3">
                        <div
                            onClick={() => setPaymentMethod('CASH')}
                            className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all
                            ${paymentMethod === 'CASH'
                                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                                    : 'border-slate-100 hover:border-slate-200 text-slate-500'}`}
                        >
                            <Banknote size={24} />
                            <span className="font-bold text-sm">Tunai (Cash)</span>
                        </div>
                        <div
                            onClick={() => setPaymentMethod('QRIS')}
                            className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all
                            ${paymentMethod === 'QRIS'
                                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                                    : 'border-slate-100 hover:border-slate-200 text-slate-500'}`}
                        >
                            <QrCode size={24} />
                            <span className="font-bold text-sm">QRIS / Non-Tunai</span>
                        </div>
                    </div>

                    {/* Input Cash Only */}
                    {paymentMethod === 'CASH' && (
                        <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                            <Label>Uang Diterima</Label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">Rp</span>
                                <Input
                                    type="number"
                                    value={cashGiven}
                                    onChange={(e) => setCashGiven(e.target.value)}
                                    className="pl-10 text-lg font-bold"
                                    placeholder="0"
                                    autoFocus
                                />
                            </div>

                            {/* Suggestion Buttons */}
                            <div className="flex gap-2 justify-center">
                                {moneyShortcuts.map(val => (
                                    <button
                                        key={val}
                                        onClick={() => setCashGiven(val.toString())}
                                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-full border border-slate-200 transition"
                                    >
                                        {formatRupiah(val).replace(',00', '')}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setCashGiven(totalAmount.toString())}
                                    className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 font-bold transition"
                                >
                                    Uang Pas
                                </button>
                            </div>

                            {/* Kembalian Preview */}
                            {parseInt(cashGiven) >= totalAmount && (
                                <div className="flex justify-between items-center bg-green-50 p-3 rounded-lg border border-green-100 text-green-700">
                                    <span className="text-sm font-medium">Kembalian</span>
                                    <span className="font-bold text-lg">
                                        {formatRupiah(parseInt(cashGiven) - totalAmount)}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tombol Bayar */}
                    <Button
                        onClick={handleProcess}
                        disabled={loading || (paymentMethod === 'CASH' && (!cashGiven || parseInt(cashGiven) < totalAmount))}
                        className="w-full h-12 text-lg font-bold bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
                    >
                        {loading ? <Loader2 className="animate-spin mr-2" /> : null}
                        {loading ? 'Memproses...' : (paymentMethod === 'CASH' ? 'Bayar & Cetak Struk' : 'Scan QRIS Sekarang')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}