
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KitchenService } from '@/services/KitchenService';


export function useKitchenOrders(workshopId: string | undefined) {
    return useQuery({
        queryKey: ['transactions', 'kitchen', workshopId],
        queryFn: () => KitchenService.fetchActiveOrders(workshopId || ''),
        enabled: !!workshopId,
        refetchInterval: 10000, // Poll every 10s for realtime feel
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
