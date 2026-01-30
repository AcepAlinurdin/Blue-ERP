import { Wallet, Coffee, Receipt, RefreshCw, X } from 'lucide-react';

interface BillListProps {
    pendingBills: any[];
    selectedBill: any;
    onSelectBill: (bill: any) => void;
    onNewOrder: () => void;
}

const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export function BillList({ pendingBills, selectedBill, onSelectBill, onNewOrder }: BillListProps) {
    const unpaidBills = pendingBills?.filter((b) => b.status === 'pending_payment') || [];
    const occupiedBills = pendingBills?.filter((b) => b.status !== 'pending_payment') || [];

    return (
        <aside className="w-[300px] border-r bg-slate-50 flex flex-col h-full">
            <div className="p-4 border-b bg-white shadow-sm shrink-0">
                <button
                    onClick={onNewOrder}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                    <Receipt size={20} />
                    Buat Pesanan Baru
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Section 1: Menunggu Pembayaran */}
                <div>
                    <h3 className="font-bold text-slate-500 text-xs uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Wallet size={14} />
                        Menunggu Pembayaran ({unpaidBills.length})
                    </h3>
                    <div className="space-y-3">
                        {unpaidBills.length === 0 ? (
                            <div className="text-center text-slate-400 text-xs italic py-4 border-2 border-dashed border-slate-200 rounded-lg">
                                Tidak ada tagihan pending
                            </div>
                        ) : (
                            unpaidBills.map((bill) => (
                                <div
                                    key={bill.id}
                                    onClick={() => onSelectBill(bill)}
                                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all hover:bg-white
                                    ${selectedBill?.id === bill.id
                                            ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-100 shadow-sm'
                                            : 'bg-white border-slate-100 text-slate-600 hover:border-orange-200 shadow-sm'}
                                `}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="font-bold text-sm truncate">{bill.customer_name}</span>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">BAYAR</span>
                                    </div>
                                    <div className="text-xs text-slate-400 mb-2 truncate">
                                        Meja {bill.table_number || '-'} • {new Date(bill.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className="flex justify-between items-center text-xs font-semibold">
                                        <span className="text-slate-500">{bill.transaction_items.length} Item</span>
                                        <span className="text-orange-600">{formatRupiah(bill.total_amount)}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Section 2: Meja Terisi (Occupied) */}
                <div>
                    <h3 className="font-bold text-slate-500 text-xs uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Coffee size={14} />
                        Meja Terisi ({occupiedBills.length})
                    </h3>
                    <div className="space-y-3">
                        {occupiedBills.length === 0 ? (
                            <div className="text-center text-slate-400 text-xs italic py-4 border-2 border-dashed border-slate-200 rounded-lg">
                                Semua meja kosong
                            </div>
                        ) : (
                            occupiedBills.map((bill) => (
                                <div
                                    key={bill.id}
                                    onClick={() => onSelectBill(bill)}
                                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all hover:bg-white
                                    ${selectedBill?.id === bill.id
                                            ? 'bg-green-50 border-green-500 ring-2 ring-green-100 shadow-sm'
                                            : 'bg-white border-slate-100 text-slate-600 hover:border-green-200 shadow-sm'}
                                `}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="font-bold text-sm truncate pr-2">{bill.customer_name}</span>
                                        <div className="flex flex-col items-end gap-1">
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-100 text-green-700">
                                                LUNAS
                                            </span>
                                            {['pending', 'cooking'].includes(bill.status) && (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">
                                                    DIPROSES
                                                </span>
                                            )}
                                            {['ready', 'paid'].includes(bill.status) && (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                                                    SELESAI
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-xs text-slate-400 mb-2 truncate">
                                        Meja {bill.table_number || '-'} • {new Date(bill.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className="flex justify-between items-center text-xs font-semibold">
                                        <span className="text-slate-500">{bill.transaction_items.length} Item</span>
                                        <span className="text-green-600">{formatRupiah(bill.total_amount)}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </aside>
    );
}
