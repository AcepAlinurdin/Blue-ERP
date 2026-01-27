import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProductService, Product } from '@/services/ProductService'; // Adjust path if needed

/**
 * Hook to fetch all products
 */
export function useProducts() {
    return useQuery({
        queryKey: ['products'],
        queryFn: () => ProductService.getAllProducts(),
    });
}

/**
 * Hook to fetch products by category
 */
export function useProductsByCategory(category: string) {
    return useQuery({
        queryKey: ['products', 'category', category],
        queryFn: () => ProductService.getAllProducts(), // Ideally filter on server side/service, but optimizing for now
        select: (data) => data.filter((p: any) => p.category === category)
    });
}

/**
 * Hook to handle Product Mutations (Create, Update, Delete)
 */
export function useProductMutations() {
    const queryClient = useQueryClient();

    const createProduct = useMutation({
        mutationFn: (newProduct: any) => ProductService.createProduct(newProduct),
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
        mutationFn: (ingredients: Partial<Product>[]) => ProductService.bulkCreateIngredients(ingredients),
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
