import { ProductCard } from '@/components/ui/ProductCard';
import { Loader2, RefreshCw } from 'lucide-react';
import { Product } from '@/services/ProductService';

interface ProductGridProps {
    products: Product[];
    loading: boolean;
    onAddToCart: (product: Product) => void;
    onRefresh: () => void;
    disabled?: boolean;
}

export function ProductGrid({ products, loading, onAddToCart, onRefresh, disabled }: ProductGridProps) {
    return (
        <main className="flex-1 overflow-y-auto bg-slate-50 flex flex-col relative h-full">
            <div className="p-4 border-b bg-white flex justify-between items-center shadow-sm shrink-0 z-10 sticky top-0">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Menu Produk</h2>
                    <p className="text-xs text-slate-500">Pilih menu untuk menambahkan ke pesanan</p>
                </div>
                <button
                    onClick={onRefresh}
                    className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
                    title="Refresh Produk"
                >
                    <RefreshCw size={18} />
                </button>
            </div>

            {disabled && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] z-20 flex items-center justify-center flex-col text-center p-8">
                    <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 max-w-sm">
                        <h3 className="font-bold text-slate-800 mb-2">Mode Lihat Tagihan</h3>
                        <p className="text-sm text-slate-500 mb-4">
                            Anda sedang melihat detail tagihan yang sudah ada. Silakan buat pesanan baru untuk menambah item.
                        </p>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            ) : (
                <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
                    {products.map((product) => (
                        <ProductCard
                            key={product.id}
                            product={product}
                            onClick={() => !disabled && onAddToCart(product)}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}
