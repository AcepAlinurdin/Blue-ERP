import { create } from 'zustand';

export interface CartItem {
    id: string; // Product ID
    name: string;
    price: number;
    quantity: number;
    note?: string;
    image_url?: string;
}

interface CartState {
    items: CartItem[];
    addItem: (product: any) => void;
    removeItem: (id: string) => void;
    updateQuantity: (id: string, quantity: number) => void;
    updateNote: (id: string, note: string) => void;
    clearCart: () => void;
    total: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
    items: [],
    addItem: (product) => {
        set((state) => {
            const existing = state.items.find((item) => item.id === product.id);
            if (existing) {
                return {
                    items: state.items.map((item) =>
                        item.id === product.id
                            ? { ...item, quantity: item.quantity + 1 }
                            : item
                    ),
                };
            }
            return {
                items: [
                    ...state.items,
                    {
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        quantity: 1,
                        image_url: product.image_url,
                    },
                ],
            };
        });
    },
    removeItem: (id) =>
        set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
    updateQuantity: (id, quantity) =>
        set((state) => ({
            items: quantity > 0
                ? state.items.map((item) => (item.id === id ? { ...item, quantity } : item))
                : state.items.filter((item) => item.id !== id),
        })),
    updateNote: (id, note) =>
        set((state) => ({
            items: state.items.map((item) => (item.id === id ? { ...item, note } : item)),
        })),
    clearCart: () => set({ items: [] }),
    total: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    },
}));
