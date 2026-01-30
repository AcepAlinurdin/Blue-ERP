import { useState, useEffect } from 'react';
import { ShoppingCart, Utensils, X, Plus, Minus, Loader2 } from 'lucide-react';
import { ProductCard } from '@/components/ui/ProductCard';
import { ProductService } from '@/services/ProductService';
import { TransactionService } from '@/services/TransactionService';
import { useToast } from '@/store/ToastContext';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/store/authContext';
import BottomNav from '@/components/BottomNav';

interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
    image_url?: string;
    note?: string;
}

export default function CustomerMenu() {
    const { workshopId } = useParams(); // Get workshopId from URL
    const { showToast } = useToast();
    const { user } = useAuth(); // Get user
    const isOwner = user?.role === 'owner'; // Check role

    const [products, setProducts] = useState<any[]>([]);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [customerName, setCustomerName] = useState('');
    const [tableNumber, setTableNumber] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [completedOrder, setCompletedOrder] = useState<{ id: string } | null>(null);

    // Filter categories state
    const [activeCategory, setActiveCategory] = useState<string>('all');
    const categories = ['all', 'makanan', 'minuman', 'snack']; // Sesuaikan dengan data Anda

    useEffect(() => {
        if (workshopId) {
            fetchProducts(workshopId);
        }
    }, [workshopId]); // Depend on workshopId

    const fetchProducts = async (wId: string) => {
        setLoading(true);
        try {
            const data = await ProductService.getAllProducts(wId);
            // Filter only products (not ingredients)
            setProducts(data.filter((p: any) => p.type !== 'ingredient'));
        } catch (error) {
            console.error("Failed to fetch products", error);
            showToast("Gagal memuat menu.", "error");
        } finally {
            setLoading(false);
        }
    };

    const addToCart = (product: any) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1, image_url: product.image_url }];
        });
        setIsCartOpen(true);
        showToast("Menu ditambahkan!", "success"); // Feedback
    };

    const removeFromCart = (id: string) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQuantity = (id: string, delta: number) => {
        setCart(prev => prev.map(item => {
            if (item.id === id) {
                const newQty = Math.max(0, item.quantity + delta);
                return { ...item, quantity: newQty };
            }
            return item;
        }).filter(item => item.quantity > 0));
    };

    const updateNote = (id: string, note: string) => {
        setCart(prev => prev.map(item => item.id === id ? { ...item, note } : item));
    };

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const handleSubmitOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!customerName.trim() || !tableNumber.trim() || cart.length === 0) {
            showToast("Mohon lengkapi data pesanan.", "error");
            return;
        }

        setIsSubmitting(true);
        try {
            // Validate Owner ID exists
            if (!workshopId) {
                showToast("Maaf, tidak dapat memproses pesanan (ID Toko tidak ditemukan).", 'error');
                setIsSubmitting(false);
                return;
            }

            // Use TransactionService
            // Mapping cart to match Service Expectation (although logic inside service handles it, strict typing might need attention)
            const serviceCart = cart.map(c => ({
                id: c.id,
                product_id: c.id,
                name: c.name,
                price: c.price,
                quantity: c.quantity,
                note: c.note,
                image_url: c.image_url
            }));

            // PASS OWNER ID HERE
            const transaction = await TransactionService.createCustomerOrder(serviceCart, customerName, tableNumber, workshopId);

            setCompletedOrder({ id: transaction.id });
            setCart([]);
            setCustomerName('');
            setTableNumber('');
        } catch (error: any) {
            showToast('Gagal membuat pesanan: ' + error.message, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatRupiah = (num: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

    const filteredProducts = activeCategory === 'all'
        ? products
        : products.filter(p => p.category?.toLowerCase() === activeCategory);

    if (completedOrder) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="bg-white max-w-md w-full p-8 rounded-2xl shadow-xl text-center">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Utensils className="w-10 h-10 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Pesanan Diterima!</h2>
                    <p className="text-slate-500 mb-6">nomor pesanan Anda: <span className="font-mono font-bold text-slate-800">#{completedOrder.id.slice(0, 8)}</span></p>
                    <p className="text-sm text-slate-400 mb-8">Silahkan menuju kasir untuk melakukan pembayaran. Makanan Anda sedang disiapkan.</p>
                    <button
                        onClick={() => setCompletedOrder(null)}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors"
                    >
                        Pesan Lagi
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen bg-slate-50 font-sans pb-24 ${isOwner ? 'md:pl-24' : ''}`}>
            {isOwner && <BottomNav />}
            {/* Header / Banner */}
            <div className="bg-blue-600 text-white p-6 sticky top-0 z-10 shadow-md">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold flex items-center gap-2">
                            <Utensils className="fill-current" /> Blue POS Menu
                        </h1>
                        <p className="text-blue-100 text-sm">Silahkan pesan menu favorit Anda</p>
                    </div>
                    {cart.length > 0 && (
                        <button
                            onClick={() => setIsCartOpen(true)}
                            className="relative bg-white text-blue-600 p-2 rounded-full shadow-lg"
                        >
                            <ShoppingCart size={24} />
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                                {cart.reduce((a, b) => a + b.quantity, 0)}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {/* Menu Content */}
            <div className="max-w-4xl mx-auto p-4">
                {/* Category Filter (Optional Demo) */}
                <div className="flex gap-2 overflow-x-auto pb-4 mb-2 no-scrollbar">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            className={`px-4 py-2 rounded-full text-sm font-medium capitalize whitespace-nowrap transition-colors ${activeCategory === cat
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {filteredProducts.map(product => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onClick={() => addToCart(product)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Cart Sheet / Modal */}
            {isCartOpen && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
                    <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                            <h2 className="font-bold text-lg flex items-center gap-2">
                                <ShoppingCart size={20} /> Kerjaan Anda
                            </h2>
                            <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-200 rounded-full">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {cart.length === 0 ? (
                                <div className="text-center text-slate-400 py-10">
                                    <p>Keranjang kosong</p>
                                    <button onClick={() => setIsCartOpen(false)} className="text-blue-500 text-sm mt-2 font-medium">
                                        Mulai Belanja
                                    </button>
                                </div>
                            ) : (
                                cart.map(item => (
                                    <div key={item.id} className="flex gap-3 bg-white border rounded-lg p-3 shadow-sm">
                                        {item.image_url && (
                                            <img src={item.image_url} alt={item.name} className="w-16 h-16 object-cover rounded-md bg-slate-100" />
                                        )}
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-1">
                                                <h3 className="font-semibold text-sm line-clamp-1">{item.name}</h3>
                                                <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500"><X size={16} /></button>
                                            </div>
                                            <p className="text-blue-600 font-bold text-sm mb-2">{formatRupiah(item.price)}</p>

                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3 bg-slate-100 rounded-full px-2 py-1">
                                                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded-full transition-colors"><Minus size={14} /></button>
                                                    <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                                                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded-full transition-colors"><Plus size={14} /></button>
                                                </div>
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Catatan (pedas, dll)..."
                                                className="w-full mt-2 text-xs border-b border-dashed border-slate-300 focus:outline-none focus:border-blue-500 bg-transparent py-1"
                                                value={item.note || ''}
                                                onChange={(e) => updateNote(item.id, e.target.value)}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {cart.length > 0 && (
                            <div className="p-4 bg-slate-50 border-t space-y-4">
                                <div className="flex justify-between items-center text-lg font-bold">
                                    <span>Total</span>
                                    <span>{formatRupiah(total)}</span>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama Pemesan</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: Budi"
                                            className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Nomor Meja</label>
                                        <input
                                            type="number"
                                            required
                                            placeholder="Contoh: 5"
                                            className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            value={tableNumber}
                                            onChange={(e) => setTableNumber(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <button
                                    onClick={handleSubmitOrder}
                                    disabled={isSubmitting || !customerName.trim() || !tableNumber.trim()}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" /> : 'Kirim Pesanan Ke Dapur'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
