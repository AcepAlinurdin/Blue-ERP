import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProductService, Product } from '@/services/ProductService';
import { useAuth } from '@/store/authContext';

/**
 * Hook to fetch all products
 */
export function useProducts() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['products', user?.id], // Add user.id to queryKey for isolation
        queryFn: () => ProductService.getAllProducts(user?.id || ''),
        enabled: !!user?.id // Only fetch if user is logged in
    });
}

/**
 * Hook to fetch products by category
 */
export function useProductsByCategory(category: string) {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['products', 'category', category, user?.id],
        queryFn: () => ProductService.getAllProducts(user?.id || ''),
        select: (data) => data.filter((p: any) => p.category === category),
        enabled: !!user?.id
    });
}

/**
 * Hook to handle Product Mutations (Create, Update, Delete)
 */
export function useProductMutations() {
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const createProduct = useMutation({
        mutationFn: (newProduct: any) => ProductService.createProduct({ ...newProduct, owner_id: user?.id }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });

    const updateProduct = useMutation({
        mutationFn: ({ id, updates }: { id: string; updates: any }) => ProductService.updateProduct(id, updates),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });

    const deleteProduct = useMutation({
        mutationFn: (id: string) => ProductService.deleteProduct(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });

    // Helper for bulk ingredients
    const bulkCreateIngredients = useMutation({
        mutationFn: (ingredients: Partial<Product>[]) => {
            const ingredientsWithOwner = ingredients.map(i => ({ ...i, owner_id: user?.id }));
            // @ts-ignore
            return ProductService.bulkCreateIngredients(ingredientsWithOwner);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        }
    });

    return {
        createProduct,
        updateProduct,
        deleteProduct,
        bulkCreateIngredients
    };
}
