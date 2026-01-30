
import { ShoppingBag, X, Utensils, CreditCard, Banknote, RefreshCw, Trash2, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/utils';
import { CartItem } from '@/services/TransactionService';

interface OrderSummaryProps {
    mode: 'new' | 'bill';
    cart: CartItem[];
    bill?: any; // Existing Transaction
    customerName: string;
    tableNumber: string;
    onUpdateCart: (id: string, qty: number, note?: string) => void;
    onUpdateCustomer: (name: string, table: string) => void;
    onCheckout: (type: 'save' | 'cash' | 'midtrans') => void;
    onPay: (method: 'cash' | 'midtrans') => void;
    onCancelBill: () => void;
    onClearTable: () => void;
    isProcessing: boolean;
}

export function OrderSummary({
    mode,
    cart,
    bill,
    customerName,
    tableNumber,
    onUpdateCart,
    onUpdateCustomer,
    onCheckout,
    onPay,
    onCancelBill,
    onClearTable,
    isProcessing
}: OrderSummaryProps) {
    const totalAmount = mode === 'new'
        ? cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
        : bill?.total_amount || 0;

    const items = mode === 'new' ? cart : bill?.transaction_items || [];

    const isPaid = bill?.status === 'paid' || bill?.status === 'pending' || bill?.status === 'ready';

    return (
        <aside className="w-[350px] bg-white border-l shadow-xl z-20 flex flex-col h-full relative">
            {/* Header */}
            <div className="p-4 border-b bg-slate-50 shrink-0">
                <div className="flex justify-between items-center mb-2">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        {mode === 'new' ? (
                            <>
                                <ShoppingBag className="text-blue-600" size={20} />
                                Pesanan Baru
                            </>
                        ) : (
                            <>
                                <Utensils className="text-orange-600" size={20} />
                                Detail Tagihan
                            </>
                        )}
                    </h2>
                    {mode === 'bill' && (
                        <div className="text-xs font-mono text-slate-400">#{bill.id.substring(0, 6)}</div>
                    )}
                </div>

                {/* Customer Info (Editable only in New Mode) */}
                <div className="space-y-2 mt-3">
                    {mode === 'new' ? (
                        <div className="grid grid-cols-3 gap-2">
                            <input
                                type="text"
                                placeholder="Meja (Cth: 12)"
                                className="col-span-1 p-2 text-sm border rounded hover:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-bold text-center"
                                value={tableNumber}
                                onChange={(e) => onUpdateCustomer(customerName, e.target.value)}
                            />
                            <input
                                type="text"
                                placeholder="Nama Pelanggan"
                                className="col-span-2 p-2 text-sm border rounded hover:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium"
                                value={customerName}
                                onChange={(e) => onUpdateCustomer(e.target.value, tableNumber)}
                            />
                        </div>
                    ) : (
                        <div className="flex justify-between items-center bg-white p-2 rounded border border-slate-200">
                            <div>
                                <p className="text-xs text-slate-500">Pelanggan</p>
                                <p className="font-bold text-slate-800 text-sm">{bill.customer_name}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-500">Meja</p>
                                <div className="font-bold text-slate-800 bg-slate-100 px-2 rounded text-sm min-w-[30px] text-center">
                                    {bill.table_number || '-'}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto p-4 content-start">
                {items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 italic space-y-2">
                        <ShoppingBag size={40} className="text-slate-200" />
                        <p>Keranjang masih kosong</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {items.map((item: any) => (
                            <div key={item.id || item.product_id} className="flex gap-3 relative group">
                                <div className="h-12 w-12 bg-slate-100 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border">
                                    {item.image_url || item.products?.image_url ? (
                                        <img src={item.image_url || item.products?.image_url} className="h-full w-full object-cover" />
                                    ) : (
                                        <Tag size={16} className="text-slate-300" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <div className="font-medium text-slate-800 text-sm truncate pr-2">
                                            {item.name || item.products?.name}
                                        </div>
                                        <div className="font-semibold text-slate-900 text-sm whitespace-nowrap">
                                            {formatRupiah((item.price || item.price_at_sale) * (item.quantity || item.qty))}
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center mt-1">
                                        <div className="text-xs text-slate-500">
                                            {formatRupiah(item.price || item.price_at_sale)} x {item.quantity || item.qty}
                                        </div>

                                        {/* Quantity Controls (New Mode Only) */}
                                        {mode === 'new' && (
                                            <div className="flex items-center gap-2 bg-slate-100 rounded px-1">
                                                <button
                                                    onClick={() => onUpdateCart(item.id, (item.quantity || 0) - 1)}
                                                    className="p-1 hover:text-red-500 transition-colors"
                                                >
                                                    -
                                                </button>
                                                <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                                                <button
                                                    onClick={() => onUpdateCart(item.id, (item.quantity || 0) + 1)}
                                                    className="p-1 hover:text-blue-500 transition-colors"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    {/* Note Input (New Mode) */}
                                    {mode === 'new' && (
                                        <input
                                            type="text"
                                            placeholder="Catatan..."
                                            className="w-full text-[10px] mt-1 bg-transparent border-b border-dashed border-slate-300 focus:border-blue-400 outline-none placeholder:italic"
                                            value={item.note || ''}
                                            onChange={(e) => onUpdateCart(item.id, item.quantity, e.target.value)}
                                        />
                                    )}
                                    {/* Note Display (Bill Mode) */}
                                    {mode === 'bill' && item.note && (
                                        <div className="text-[10px] text-slate-500 mt-1 italic">
                                            "{item.note}"
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 bg-white border-t space-y-3 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="flex justify-between text-sm text-slate-500">
                    <span>Subtotal</span>
                    <span>{formatRupiah(totalAmount)}</span>
                </div>
                <div className="flex justify-between items-center text-xl font-bold text-slate-900 pt-2 pb-2">
                    <span>Total</span>
                    <span className="text-blue-600">{formatRupiah(totalAmount)}</span>
                </div>

                {mode === 'new' ? (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => onCheckout('save')}
                            disabled={cart.length === 0 || !customerName || !tableNumber || isProcessing}
                            className="col-span-2 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-2 border border-slate-200 disabled:opacity-50"
                        >
                            <ShoppingBag size={18} />
                            Simpan (Ke Bagian Pembayaran)
                        </button>
                        <button
                            onClick={() => onCheckout('cash')}
                            disabled={cart.length === 0 || !customerName || !tableNumber || isProcessing}
                            className="bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold shadow-lg shadow-green-200 transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1 disabled:opacity-50"
                        >
                            <Banknote size={20} />
                            <span className="text-xs">Bayar Tunai</span>
                        </button>
                        <button
                            onClick={() => onCheckout('midtrans')}
                            disabled={cart.length === 0 || !customerName || !tableNumber || isProcessing}
                            className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1 disabled:opacity-50"
                        >
                            <CreditCard size={20} />
                            <span className="text-xs">Transfer Bank (Moota)</span>
                        </button>
                    </div>
                ) : (
                    // BILL ACTIONS
                    <div className="space-y-2">
                        {isPaid ? (
                            <button
                                onClick={onClearTable}
                                className="w-full bg-green-600 hover:bg-green-700 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-green-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                                <RefreshCw size={20} />
                                Kosongkan Meja
                            </button>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => onPay('cash')}
                                    className="bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1"
                                >
                                    <Banknote size={20} />
                                    <span className="text-xs">Tunai</span>
                                </button>
                                <button
                                    onClick={() => onPay('midtrans')}
                                    className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1"
                                >
                                    <CreditCard size={20} />
                                    <span className="text-xs">Transfer Bank (Moota)</span>
                                </button>
                                <button
                                    onClick={onCancelBill}
                                    className="col-span-2 mt-2 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 py-3 rounded-xl font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    <Trash2 size={16} />
                                    Batalkan Pesanan
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </aside>
    );
}
