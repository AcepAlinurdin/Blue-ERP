import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TransactionService, CartItem } from '@/services/TransactionService';
import { useAuth } from '@/store/authContext';

/**
 * Hook to fetch pending bills (for POS sidebar/queue)
 */
export function usePendingBills() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['transactions', 'pending', user?.workshop_id],
        queryFn: () => TransactionService.fetchPendingBills(user?.workshop_id || ''),
        // Refetch often for realtime-like feel, or rely on realtime subscription later
        refetchInterval: 10000,
        enabled: !!user?.workshop_id
    });
}

/**
 * Hook to fetch active kitchen orders
 */
export function useKitchenOrders() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['transactions', 'kitchen', user?.workshop_id],
        queryFn: () => TransactionService.fetchKitchenOrders(user?.workshop_id || ''),
        refetchInterval: 10000, // Sync fallback
        enabled: !!user?.workshop_id
    });
}

/**
 * Hook for Transaction Mutations
 */
export function useTransactionMutations() {
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const createTransaction = useMutation({
        mutationFn: (data: { cart: CartItem[], total: number, userId: string, method: 'cash' | 'midtrans', customerName: string, tableNumber: string }) =>
            TransactionService.createTransaction(data.cart, data.total, data.userId, user?.workshop_id || '', data.method, data.customerName, data.tableNumber),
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

    // TopUp Mutation Integration
    const createTopUp = useMutation({
        mutationFn: (data: { amount: number, ownerId: string }) =>
            TransactionService.createTopUp(data.amount, data.ownerId),
        onSuccess: () => {
            // Invalidate balance or history if needed
        }
    });

    const completeTopUp = useMutation({
        mutationFn: (data: { id: string, method: string }) =>
            TransactionService.completeTopUp(data.id, data.method),
        onSuccess: () => {
            // Invalidate balance or history
        }
    });

    return {
        createTransaction,
        finalizeTransaction,
        updateStatus,
        createTopUp,
        completeTopUp
    };
}
