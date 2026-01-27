
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KitchenService } from '@/services/KitchenService';

export function useKitchenOrders() {
    return useQuery({
        queryKey: ['transactions', 'kitchen'],
        queryFn: () => KitchenService.fetchActiveOrders(),
        // We will implement realtime subscription separately, no heavy polling needed if realtime works
        refetchInterval: 30000,
    });
}

export function useKitchenMutations() {
    const queryClient = useQueryClient();

    const updateStatus = useMutation({
        mutationFn: (data: { id: string, status: string }) =>
            KitchenService.updateStatus(data.id, data.status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions', 'kitchen'] });
        }
    });

    return { updateStatus };
}
