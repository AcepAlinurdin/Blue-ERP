
import { Plus, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductCardProps {
    product: {
        id: string;
        name: string;
        price: number;
        category?: string;
        stock: number;
        image_url?: string;
    };
    onClick: () => void;
    disabled?: boolean;
}

export const ProductCard = ({ product, onClick, disabled }: ProductCardProps) => {
    // Helper Format Rupiah
    const formatRupiah = (num: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

    return (
        <div
            className={cn("product-card group", disabled && "disabled opacity-50 cursor-not-allowed")}
            onClick={!disabled ? onClick : undefined}
        >
            {/* Image Section */}
            <div className="product-image-container relative">
                {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="product-image" loading="lazy" />
                ) : (
                    <div className="no-image-placeholder bg-slate-100 flex items-center justify-center h-full text-slate-300">
                        <ImageOff size={32} />
                    </div>
                )}

                {/* Price Tag Overlay */}
                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md shadow-sm text-xs font-bold text-blue-600 border border-blue-100">
                    {formatRupiah(product.price)}
                </div>

                {/* Stock Warning Overlay */}
                {product.stock <= 0 && (
                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
                        <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-md transform -rotate-6">
                            Habis
                        </span>
                    </div>
                )}
            </div>

            {/* Content Section */}
            <div className="p-3 flex flex-col gap-1 flex-1">
                <h3 className="text-sm font-bold text-slate-800 line-clamp-2 leading-tight min-h-[2.5em]" title={product.name}>
                    {product.name}
                </h3>

                <div className="mt-auto flex justify-between items-center pt-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        {product.category || 'Menu'}
                    </span>
                    <span className={cn("text-xs font-medium", product.stock < 5 ? 'text-red-500' : 'text-slate-500')}>
                        Stok: {product.stock}
                    </span>
                </div>
            </div>

            {/* Hover Action (Desktop) */}
            <div className="absolute inset-0 bg-blue-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                <div className="bg-white text-blue-600 p-2 rounded-full shadow-lg transform scale-0 group-hover:scale-110 transition-transform duration-200">
                    <Plus size={24} />
                </div>
            </div>
        </div>
    );
};
