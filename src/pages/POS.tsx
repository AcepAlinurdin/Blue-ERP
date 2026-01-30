
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ProductService, Product } from '@/services/ProductService';
import { TransactionService, CartItem } from '@/services/TransactionService';
import { useAuth } from '@/store/authContext';
import { useToast } from '@/store/ToastContext';
import { supabase } from '@/lib/supabase';
import { usePendingBills, useTransactionMutations } from '@/hooks/useTransactions';
import ReceiptModal from '@/components/pos/ReceiptModal';
import { BillList } from '@/components/pos/BillList';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { OrderSummary } from '@/components/pos/OrderSummary';



export default function POS() {
    const { user } = useAuth();
    const { showToast } = useToast();

    // -- STATE --
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedBill, setSelectedBill] = useState<any | null>(null);
    const [customerName, setCustomerName] = useState("");
    const [tableNumber, setTableNumber] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [receiptData, setReceiptData] = useState<any | null>(null);
    const [transferInfo, setTransferInfo] = useState<any | null>(null);

    // -- DATA FETCHING --
    const { data: products = [], isLoading: loadingProducts, refetch: fetchProducts } = useQuery({
        queryKey: ['products', 'pos-menu', user?.workshop_id],
        queryFn: () => ProductService.getAllProducts(user?.workshop_id || '', 'product'),
        enabled: !!user?.workshop_id
    });

    const { data: pendingBills, refetch: refetchBills } = usePendingBills();
    const { createTransaction, finalizeTransaction } = useTransactionMutations();

    // -- HANDLERS --

    // 1. Cart Management
    const addToCart = (product: Product) => {
        if (selectedBill) {
            if (confirm("Anda sedang melihat tagihan aktif. Hapus pilihan untuk buat pesanan baru?")) {
                setSelectedBill(null);
            } else {
                return;
            }
        }

        setCart(current => {
            const existing = current.find(item => item.id === product.id);
            if (existing) {
                return current.map(item =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...current, { ...product, product_id: product.id, quantity: 1 }];
        });
    };

    const updateCartItem = (id: string, qty: number, note?: string) => {
        if (qty <= 0) {
            setCart(current => current.filter(item => item.id !== id));
        } else {
            setCart(current => current.map(item =>
                item.id === id
                    ? { ...item, quantity: qty, note: note !== undefined ? note : item.note }
                    : item
            ));
        }
    };

    // 2. Transaction Actions
    const handleCreateOrder = async (checkoutType: 'save' | 'cash' | 'midtrans') => {
        if (cart.length === 0 || !customerName || !tableNumber) {
            showToast("Mohon lengkapi data pesanan (Nama & Meja)", "error");
            return;
        }

        // VALIDATION: Check if table is occupied
        const isTableOccupied = pendingBills?.some((bill: any) =>
            bill.table_number === tableNumber.trim() &&
            bill.status !== 'cancelled' &&
            bill.status !== 'paid'
        );

        if (isTableOccupied) {
            showToast(`Meja ${tableNumber} masih terisi! Harap kosongkan meja terlebih dahulu.`, "error");
            return;
        }

        setIsProcessing(true);
        try {
            const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

            // 1. Create the Transaction
            const { transaction, items } = await createTransaction.mutateAsync({
                cart,
                total,
                userId: user?.id as string,
                method: checkoutType === 'midtrans' ? 'midtrans' : 'cash',
                customerName: customerName.trim(),
                tableNumber: tableNumber.trim()
            });

            // 2. Handle Checkout Type
            if (checkoutType === 'save') {
                showToast("Pesanan disimpan (Menunggu Pembayaran)", "success");
                setCart([]);
                setCustomerName("");
                setTableNumber("");
                refetchBills();
            }
            else if (checkoutType === 'cash') {
                // Determine Payment Status 
                await finalizeTransaction.mutateAsync({
                    billId: transaction.id,
                    userId: user?.id as string,
                    method: 'cash'
                });

                showToast("Pembayaran Tunai Berhasil", "success");

                // Construct Receipt Data
                const receiptObj = {
                    ...transaction,
                    items: items.map((i: any) => ({
                        ...i,
                        name: cart.find(c => (c.product_id || c.id) === i.product_id)?.name || 'Item'
                    })),
                    cashGiven: total
                };

                setCart([]);
                setCustomerName("");
                setTableNumber("");
                setReceiptData(receiptObj);
                refetchBills();
            }
            else if (checkoutType === 'midtrans') {
                // Moota / Transfer Flow
                const finalAmount = transaction.total_amount + (transaction.unique_code || 0);

                setTransferInfo({
                    id: transaction.id,
                    total: finalAmount,
                    uniqueCode: transaction.unique_code
                });

                showToast("Pesanan dibuat. Silahkan instrukiskan transfer.", "info");
                setCart([]);
                setCustomerName("");
                setTableNumber("");
                refetchBills();
            }

        } catch (error: any) {
            console.error(error);
            showToast("Gagal memproses: " + error.message, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handlePay = async (method: 'cash' | 'midtrans') => {
        if (!selectedBill) return;

        setIsProcessing(true);

        // Cash Flow
        if (method === 'cash') {
            try {
                await finalizeTransaction.mutateAsync({
                    billId: selectedBill.id,
                    userId: user?.id as string,
                    method: 'cash'
                });
                showToast("Pembayaran Tunai Berhasil", "success");
                setReceiptData(selectedBill); // Show Receipt
                setSelectedBill(null); // Clear selection
                refetchBills();
            } catch (error: any) {
                showToast("Gagal pembayaran: " + error.message, "error");
            } finally {
                setIsProcessing(false);
            }
            return;
        }

        // Midtrans Flow
        if (method === 'midtrans') {
            // Moota / Transfer Flow
            const finalAmount = (selectedBill.total_amount || 0) + (selectedBill.unique_code || 0);

            setTransferInfo({
                id: selectedBill.id,
                total: finalAmount,
                uniqueCode: selectedBill.unique_code
            });
            showToast("Silahkan instruksikan transfer.", "info");
        }
    };

    const handleCancelBill = async () => {
        if (!selectedBill) return;
        if (!confirm("Batalkan pesanan ini?")) return;

        try {
            await TransactionService.cancelTransaction(selectedBill.id, "Cancelled by POS");
            showToast("Pesanan dibatalkan", "success");
            setSelectedBill(null);
            refetchBills();
        } catch (error: any) {
            showToast("Gagal: " + error.message, "error");
        }
    };

    const handleClearTable = async () => {
        if (!selectedBill) return;
        if (!confirm("Kosongkan meja? Pastikan pelanggan sudah pergi.")) return;

        try {
            await TransactionService.clearTable(selectedBill.id);
            showToast("Meja berhasil dikosongkan", "success");
            setSelectedBill(null);
            refetchBills();
        } catch (error: any) {
            showToast("Gagal: " + error.message, "error");
        }
    };

    // -- RENDER --
    return (
        <div className="flex h-[100dvh] w-full bg-slate-50 overflow-hidden font-sans">
            {/* Left: Bill List */}
            <BillList
                pendingBills={pendingBills || []}
                selectedBill={selectedBill}
                onSelectBill={setSelectedBill}
                onNewOrder={() => setSelectedBill(null)}
            />

            {/* Middle: Product Grid */}
            <ProductGrid
                products={products}
                loading={loadingProducts}
                onAddToCart={addToCart}
                onRefresh={fetchProducts}
                disabled={!!selectedBill}
            />

            {/* Right: Order Summary */}
            <OrderSummary
                mode={selectedBill ? 'bill' : 'new'}
                cart={cart}
                bill={selectedBill}
                customerName={customerName}
                tableNumber={tableNumber}
                onUpdateCart={updateCartItem}
                onUpdateCustomer={(name, table) => {
                    if (name !== undefined) setCustomerName(name);
                    if (table !== undefined) setTableNumber(table);
                }}
                onCheckout={handleCreateOrder}
                onPay={handlePay}
                onCancelBill={handleCancelBill}
                onClearTable={handleClearTable}
                isProcessing={isProcessing}
            />

            {/* Modals */}
            <ReceiptModal
                isOpen={!!receiptData}
                onClose={() => setReceiptData(null)}
                data={receiptData}
            />

            {/* Transfer Info Modal (Moota) */}
            {transferInfo && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 text-center animate-in zoom-in-95 duration-200">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="text-2xl">🏦</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Instruksi Transfer</h3>
                        <p className="text-slate-500 text-sm mb-6">Minta pelanggan transfer ke rekening berikut:</p>

                        <div className="bg-slate-50 border rounded-lg p-4 mb-6">
                            <p className="font-bold text-slate-700">BlueERP (Sandbox)</p>
                            <p className="font-mono text-xl font-bold mb-2">1234567890</p>
                            <hr className="my-2" />
                            <p className="text-xs text-slate-400">Total Transfer (Wajib Tepat)</p>
                            <p className="text-2xl font-bold text-blue-600 font-mono">
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(transferInfo.total)}
                            </p>
                            <p className="text-[10px] text-red-500 mt-1 font-bold">
                                *Termasuk kode unik {transferInfo.uniqueCode}
                            </p>
                        </div>

                        <button
                            onClick={() => setTransferInfo(null)}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg"
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}