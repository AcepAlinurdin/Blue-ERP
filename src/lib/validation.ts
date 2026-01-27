
import { z } from 'zod';

export const LoginSchema = z.object({
    phone: z.string().min(10, "Nomor HP minimal 10 digit").max(15, "Nomor HP maksimal 15 digit").regex(/^08[0-9]+$/, "Format nomor HP tidak valid (harus diawali 08)"),
    pin: z.string().min(4, "PIN minimal 4 digit").max(8, "PIN maksimal 8 digit"),
});

export const ProductSchema = z.object({
    name: z.string().min(3, "Nama produk minimal 3 karakter"),
    category: z.string().min(3, "Kategori minimal 3 karakter"),
    price: z.number().min(0, "Harga tidak boleh negatif"),
    stock: z.number().min(0, "Stok tidak boleh negatif"),
    min_stock: z.number().min(0, "Stok minimum tidak boleh negatif"),
    unit: z.string().min(1, "Satuan wajib diisi").optional(),
    type: z.enum(['product', 'ingredient']).optional(),
    cost: z.number().min(0).optional()
});


export const IngredientSchema = z.object({
    name: z.string().min(3, "Nama bahan minimal 3 karakter"),
    stock: z.number().min(0),
    min_stock: z.number().min(0),
    cost: z.number().min(0),
    unit: z.string().min(1, "Satuan wajib diisi")
});

export const TransactionSchema = z.object({
    items: z.array(z.object({
        id: z.string(),
        product_id: z.string(),
        name: z.string(),
        price: z.number().min(0),
        quantity: z.number().min(1)
    })).min(1, "Minimal harus ada 1 item"),
    total_amount: z.number().min(0),
    payment_method: z.enum(['cash', 'qris', 'transfer', 'pending']), // Pending for kitchen orders
    customer_name: z.string().optional()
});
