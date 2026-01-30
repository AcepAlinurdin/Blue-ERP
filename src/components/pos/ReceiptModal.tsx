import { X, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

const formatRupiah = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

interface ReceiptModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: any;
}

export default function ReceiptModal({ isOpen, onClose, data }: ReceiptModalProps) {
    if (!isOpen || !data) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 print:p-0 print:bg-white">
            <div className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-white p-6 shadow-2xl print:w-full print:max-w-none print:shadow-none">

                {/* Header Actions (Hidden on Print) */}
                <div className="flex items-center justify-between print:hidden">
                    <h3 className="font-bold text-slate-700">Struk Pembayaran</h3>
                    <button onClick={onClose}><X size={20} /></button>
                </div>

                {/* --- KERTAS STRUK --- */}
                <div className="bg-white font-mono text-xs text-black">
                    <div className="text-center mb-4">
                        <h2 className="text-base font-bold">BluePOS Store</h2>
                        <p>Jl. Teknologi No. 10, Jakarta</p>
                        <p>0812-3456-7890</p>
                    </div>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <div className="mb-2 space-y-1">
                        <p>No: #{data.id.slice(0, 8)}</p>
                        <p>{new Date(data.date).toLocaleString('id-ID')}</p>
                    </div>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <div className="space-y-2 mb-2">
                        {(data.items || data.transaction_items || []).map((item: any, idx: number) => (
                            <div key={idx} className="text-xs">
                                <div className="font-bold">{item.name || item.products?.name || 'Unknown Product'}</div>
                                <div className="flex justify-between">
                                    <span>{item.quantity || item.qty} x {formatRupiah(item.price || item.price_at_sale)}</span>
                                    <span>{formatRupiah((item.quantity || item.qty) * (item.price || item.price_at_sale))}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <div className="space-y-1 mb-4">
                        <div className="flex justify-between font-bold text-sm">
                            <span>TOTAL</span>
                            <span>{formatRupiah(data.total || data.total_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Bayar ({data.paymentMethod?.toUpperCase() || data.payment_method?.toUpperCase() || 'CASH'})</span>
                            <span>{formatRupiah(data.cashGiven || data.total || data.total_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Kembali</span>
                            <span>{data.cashGiven ? formatRupiah(data.cashGiven - (data.total || data.total_amount)) : formatRupiah(0)}</span>
                        </div>
                    </div>

                    <div className="text-center text-[10px] text-slate-500 mt-4">
                        <p>Terima Kasih atas Kunjungan Anda</p>
                        <p>Powered by BluePOS</p>
                    </div>
                </div>

                {/* Footer Actions (Hidden on Print) */}
                <div className="flex gap-2 print:hidden">
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={() => window.print()}>
                        <Printer size={16} className="mr-2" /> Cetak
                    </Button>
                    <Button className="flex-1" onClick={onClose}>
                        Tutup
                    </Button>
                </div>
            </div>
        </div>
    );
}