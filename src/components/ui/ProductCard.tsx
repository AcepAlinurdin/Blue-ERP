import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// Helper format rupiah
const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

interface ProductCardProps {
    product: {
        id: string;
        name: string;
        category?: string;
        price: number;
        stock: number;
        min_stock?: number;
        image_url?: string;
    };
    onClick: () => void;
    className?: string;
}

export function ProductCard({ product, onClick, className }: ProductCardProps) {
    const hasImage = product.image_url && product.image_url !== 'EMPTY' && product.image_url.length > 5;

    return (
        <div
            onClick={product.stock > 0 ? onClick : undefined}
            className={cn(
                // Layout & Sizing
                "group relative flex flex-col w-full overflow-hidden",
                // Batas lebar agar tidak gepeng di layar lebar
                "max-w-[240px] mx-auto",

                // Styling (Border, Shadow, Color)
                "rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200",

                // Hover Effects
                "hover:-translate-y-1 hover:shadow-md hover:border-blue-200 cursor-pointer",

                // Disabled State
                product.stock <= 0 && "opacity-75 cursor-not-allowed grayscale-[0.5]",

                className
            )}
        >
            {/* --- IMAGE CONTAINER (Fixed Height & Ratio) --- */}
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50 border-b border-slate-100">
                {hasImage ? (
                    <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-slate-300">
                        <ImageOff className="h-8 w-8 mb-1" />
                        <span className="text-[10px] font-bold">NO IMAGE</span>
                    </div>
                )}

                {/* Badge Harga (Floating) */}
                <div className="absolute right-2 top-2 rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-blue-600 shadow-sm backdrop-blur-sm">
                    {formatRupiah(product.price)}
                </div>

                {/* Overlay Habis */}
                {product.stock <= 0 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                        <span className="rotate-[-10deg] rounded-md border-2 border-red-500 bg-red-50 px-3 py-1 text-xs font-black tracking-widest text-red-600 shadow-sm">
                            HABIS
                        </span>
                    </div>
                )}
            </div>

            {/* --- PRODUCT INFO --- */}
            <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                    <h3
                        className="mb-1 line-clamp-2 text-sm font-bold leading-tight text-slate-800"
                        title={product.name}
                    >
                        {product.name}
                    </h3>
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {product.category || 'Menu'}
                    </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className={cn(
                        "text-xs font-bold",
                        product.stock < 5 ? "text-red-500" : "text-green-600"
                    )}>
                        Stok: {product.stock}
                    </span>
                </div>
            </div>
        </div>
    );
}