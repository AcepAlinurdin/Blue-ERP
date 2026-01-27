
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KitchenService } from '@/services/KitchenService';
import { useAuth } from '@/store/authContext';

export function useKitchenOrders() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['transactions', 'kitchen', user?.id],
        queryFn: () => KitchenService.fetchActiveOrders(user?.id || ''),
        enabled: !!user?.id,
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
