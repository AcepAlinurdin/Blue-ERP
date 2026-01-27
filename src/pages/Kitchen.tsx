
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle, Clock, ChefHat } from 'lucide-react';
import { useKitchenOrders, useKitchenMutations } from '@/hooks/useKitchenOrders'; // New Hook
import { useQueryClient } from '@tanstack/react-query';

export default function Kitchen() {
    const {
        data: orders = [],
        isLoading: loading,
        isError,
        error: queryError,
        refetch
    } = useKitchenOrders();
    const { updateStatus } = useKitchenMutations();
    const queryClient = useQueryClient();

    // Realtime Listener
    useEffect(() => {
        const subscription = supabase
            .channel('kitchen-orders')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'transactions' },
                () => {
                    queryClient.invalidateQueries({ queryKey: ['transactions', 'kitchen'] });
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [queryClient]);

    const handleStatusUpdate = async (id: string, newStatus: string) => {
        try {
            await updateStatus.mutateAsync({ id, status: newStatus });
        } catch (error) {
            console.error("Failed to update status", error);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'cooking': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'ready': return 'bg-green-100 text-green-700 border-green-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="p-6 bg-slate-50 min-h-screen">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <ChefHat className="text-orange-500" /> Kitchen Display
                </h1>
                <button
                    onClick={() => refetch()}
                    className="text-xs bg-white border px-3 py-1.5 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-2"
                >
                    Refresh Data
                </button>
            </div>

            {isError && (
                <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-lg mb-6 flex items-center gap-3">
                    <span className="font-bold">Error:</span>
                    <span>{(queryError as any)?.message || "Gagal mengambil data dari database."}</span>
                    <button onClick={() => refetch()} className="underline ml-auto">Coba Lagi</button>
                </div>
            )}

            {loading ? (
                <div className="flex justify-center p-10">
                    <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
                </div>
            ) : orders.length === 0 ? (
                <div className="text-center text-slate-400 py-20 bg-white rounded-xl border-2 border-dashed">
                    <Clock className="mx-auto h-12 w-12 opacity-20 mb-4" />
                    <p className="font-medium">Tidak ada pesanan aktif</p>
                    <p className="text-xs mt-1">Gunakan halaman Menu untuk membuat pesanan baru.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {orders.map((order) => (
                        <div key={order.id} className={`bg-white rounded-lg shadow-sm border-2 p-4 flex flex-col ${getStatusColor(order.status)}`}>
                            <div className="flex justify-between items-start mb-3 pb-3 border-b border-black/5">
                                <div>
                                    <span className="font-mono text-xs opacity-70">#{order.id.slice(0, 8)}</span>
                                    <div className="flex items-center gap-1 font-semibold">
                                        <Clock size={16} />
                                        {formatTime(order.date)}
                                    </div>
                                    {order.customer_name && (
                                        <div className="text-sm font-bold text-blue-600 mt-1">
                                            {order.customer_name}
                                        </div>
                                    )}
                                </div>
                                <div className="px-2 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-white/50">
                                    {order.status}
                                </div>
                            </div>

                            <div className="flex-1 space-y-3 mb-4">
                                {order.transaction_items.map((item) => (
                                    <div key={item.id} className="text-sm">
                                        <div className="flex justify-between font-medium">
                                            <span>{item.qty}x {Array.isArray(item.products) ? item.products[0]?.name : (item.products as any)?.name || 'Unknown'}</span>
                                        </div>
                                        {item.note && (
                                            <p className="text-xs text-red-600 italic mt-0.5 bg-red-50 p-1 rounded">
                                                Note: {item.note}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2 mt-auto pt-3 border-t border-black/5">
                                {order.status === 'pending' && (
                                    <button
                                        onClick={() => handleStatusUpdate(order.id, 'cooking')}
                                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md text-sm font-semibold transition-colors"
                                    >
                                        Mulai Masak
                                    </button>
                                )}
                                {order.status === 'cooking' && (
                                    <button
                                        onClick={() => handleStatusUpdate(order.id, 'ready')}
                                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-md text-sm font-semibold transition-colors"
                                    >
                                        Siap Saji
                                    </button>
                                )}
                                {order.status === 'ready' && (
                                    <button
                                        onClick={() => handleStatusUpdate(order.id, 'completed')}
                                        className="flex-1 bg-slate-800 hover:bg-slate-900 text-white py-2 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle size={16} /> Selesai
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
