import { Trash2, Minus, Plus, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// Helper format rupiah
const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

interface CartSidebarProps {
    items: any[];
    updateQuantity: (id: string, qty: number) => void;
    updateNote: (id: string, note: string) => void;
    total: number;
    onCheckout: () => void;
    isOpen: boolean; // Untuk mobile toggle
    // New Props for Order Details
    customerName?: string;
    setCustomerName?: (name: string) => void;
    tableNumber?: string;
    setTableNumber?: (num: string) => void;
}

export default function CartSidebar({
    items,
    updateQuantity,
    updateNote,
    total,
    onCheckout,
    isOpen,
    customerName,
    setCustomerName,
    tableNumber,
    setTableNumber
}: CartSidebarProps) {
    return (
        <div className={cn(
            "fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-white shadow-2xl transition-transform duration-300 md:relative md:w-96 md:translate-x-0 md:shadow-none md:border-l",
            isOpen ? "translate-x-0" : "translate-x-full"
        )}>
            {/* Header */}
            <div className="flex items-center justify-between border-b bg-white p-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Pesanan Baru</h2>
                    <p className="text-xs text-slate-500">Order #{Date.now().toString().slice(-6)}</p>
                </div>
            </div>

            {/* List Items */}
            <div className="flex-1 overflow-y-auto bg-slate-50 p-4">
                {items.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-slate-400">
                        <div className="mb-4 rounded-full bg-slate-100 p-6">
                            <ShoppingCart className="h-10 w-10 text-slate-300" />
                        </div>
                        <p className="font-medium">Keranjang Kosong</p>
                        <p className="text-sm">Pilih menu di sebelah kiri</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {items.map((item) => (
                            <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                                <div className="mb-2 flex justify-between items-start">
                                    <span className="font-bold text-slate-700 text-sm line-clamp-2 w-2/3">{item.name}</span>
                                    <span className="font-bold text-blue-600 text-sm">{formatRupiah(item.price * item.quantity)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {/* Qty Control */}
                                    <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1">
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                            className="flex h-6 w-6 items-center justify-center rounded bg-white text-slate-500 shadow-sm hover:text-red-500"
                                        >
                                            {item.quantity === 1 ? <Trash2 size={12} /> : <Minus size={12} />}
                                        </button>
                                        <span className="w-8 text-center text-xs font-bold text-slate-700">{item.quantity}</span>
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            className="flex h-6 w-6 items-center justify-center rounded bg-white text-slate-500 shadow-sm hover:text-blue-600"
                                        >
                                            <Plus size={12} />
                                        </button>
                                    </div>
                                    {/* Note Input */}
                                    <Input
                                        className="h-8 flex-1 border-transparent bg-transparent px-2 text-xs hover:bg-slate-50 focus:border-blue-200 focus:bg-white"
                                        placeholder="Catatan..."
                                        value={item.note || ''}
                                        onChange={(e) => updateNote(item.id, e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="border-t bg-white p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                {/* Inputs for Customer Name and Table Number */}
                {(setCustomerName && setTableNumber) && (
                    <div className="mb-4 space-y-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div>
                            <Input
                                placeholder="Nama Pelanggan"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                className="bg-white"
                            />
                        </div>
                        <div>
                            <Input
                                placeholder="Nomor Meja"
                                type="number"
                                value={tableNumber}
                                onChange={(e) => setTableNumber(e.target.value)}
                                className="bg-white"
                            />
                        </div>
                    </div>
                )}

                <div className="mb-4 flex items-center justify-between">
                    <span className="font-medium text-slate-500">Total Tagihan</span>
                    <span className="text-xl font-bold text-slate-800">{formatRupiah(total)}</span>
                </div>
                <Button
                    className="h-12 w-full rounded-xl bg-blue-600 text-base font-bold shadow-lg shadow-blue-100 hover:bg-blue-700"
                    disabled={items.length === 0 || ((setCustomerName && setTableNumber) ? (!customerName || !tableNumber) : false)}
                    onClick={onCheckout}
                >
                    Proses Pembayaran
                </Button>
            </div>
        </div>
    );
}