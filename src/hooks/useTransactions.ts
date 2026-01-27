import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TransactionService, CartItem } from '@/services/TransactionService';

/**
 * Hook to fetch pending bills (for POS sidebar/queue)
 */
export function usePendingBills() {
    return useQuery({
        queryKey: ['transactions', 'pending'],
        queryFn: () => TransactionService.fetchPendingBills(),
        // Refetch often for realtime-like feel, or rely on realtime subscription later
        refetchInterval: 10000,
    });
}

/**
 * Hook to fetch active kitchen orders
 */
export function useKitchenOrders() {
    return useQuery({
        queryKey: ['transactions', 'kitchen'],
        queryFn: () => TransactionService.fetchKitchenOrders(),
        refetchInterval: 10000, // Sync fallback
    });
}

/**
 * Hook for Transaction Mutations
 */
export function useTransactionMutations() {
    const queryClient = useQueryClient();

    const createTransaction = useMutation({
        mutationFn: (data: { cart: CartItem[], total: number, userId: string, method: 'cash' | 'midtrans' }) =>
            TransactionService.createTransaction(data.cart, data.total, data.userId, data.method),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
        }
    });

    const finalizeTransaction = useMutation({
        mutationFn: (data: { billId: string, userId: string, method: string }) =>
            TransactionService.finalizeTransaction(data.billId, data.userId, data.method),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
        }
    });

    // New: Update Status (Kitchen)
    const updateStatus = useMutation({
        mutationFn: (data: { id: string, status: string }) =>
            TransactionService.updateTransactionStatus(data.id, data.status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
        }
    });

    return {
        createTransaction,
        finalizeTransaction,
        updateStatus
    };
}
