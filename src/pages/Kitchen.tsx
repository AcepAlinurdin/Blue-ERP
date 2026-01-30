
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Loader2, Clock, ChefHat, Lock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useKitchenOrders, useKitchenMutations } from '@/hooks/useKitchenOrders';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/store/authContext';
import BottomNav from '@/components/BottomNav';

// --- Custom Hook for Public Balance Check ---
function usePublicBeancounter(workshopId: string | undefined) {
    const [isLocked, setIsLocked] = useState(false);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!workshopId) {
            setChecking(false);
            return;
        }

        const checkBalance = async () => {
            try {
                // Find WORKSHOP balance
                const { data } = await supabase
                    .from('workshops')
                    .select('balance')
                    .eq('id', workshopId)
                    .maybeSingle();

                if (data) {
                    setIsLocked(data.balance < 40000);
                }
            } catch (err) {
                console.error("Balance check failed:", err);
            } finally {
                setChecking(false);
            }
        };

        checkBalance();

        // Realtime Balance Listener
        // Note: Ideally we subscribe to the specific user row, but 'role=owner' query is tricky in realtime filter.
        // We will just poll simple or rely on page refresh for simplicity for now.
    }, [workshopId]);

    return { isLocked, checking };
}

export default function Kitchen() {
    const { workshopId } = useParams();
    const { isLocked, checking: checkingLock } = usePublicBeancounter(workshopId);

    const {
        data: allOrders = [],
        isLoading: loading,
        isError,
        error: queryError,
        refetch
    } = useKitchenOrders(workshopId);

    const { updateStatus } = useKitchenMutations();
    const queryClient = useQueryClient();

    // FILTER: Only show what needs cooking (Pending & Cooking)
    // Hide 'ready' (Served) and 'completed' (Paid)
    const orders = allOrders.filter(o => ['pending', 'cooking'].includes(o.status));

    // Realtime Listener
    useEffect(() => {
        if (!workshopId) return;
        const subscription = supabase
            .channel('kitchen-public')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'transactions', filter: `workshop_id=eq.${workshopId}` },
                () => {
                    queryClient.invalidateQueries({ queryKey: ['transactions', 'kitchen'] });
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [queryClient, workshopId]);

    const handleMarkDone = async (id: string) => {
        if (window.confirm("Pesanan sudah selesai masak?")) {
            try {
                // Update to 'ready' -> Disappears from Kitchen
                await updateStatus.mutateAsync({ id, status: 'ready' });
            } catch (error) {
                console.error("Failed to update status", error);
            }
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-yellow-50 border-yellow-200';
            case 'cooking': return 'bg-blue-50 border-blue-200';
            default: return 'bg-white border-slate-200';
        }
    };

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    };

    // --- RENDER STATES ---

    if (checkingLock) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-100">
                <Loader2 className="animate-spin text-slate-400" />
            </div>
        );
    }

    if (isLocked) {
        return (
            <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center">
                <div className="bg-red-500/20 p-6 rounded-full mb-6">
                    <Lock size={64} className="text-red-500" />
                </div>
                <h1 className="text-3xl font-bold mb-2">Dapur Terkunci</h1>
                <p className="text-slate-400 max-w-md mb-8">
                    Saldo Token toko habis. Hubungi Owner untuk isi ulang.
                </p>
            </div>
        );
    }

    const { user } = useAuth();
    const isOwner = user?.role === 'owner';

    return (
        <div className={`p-4 md:p-6 bg-slate-100 min-h-screen font-sans ${isOwner ? 'md:pl-28' : ''}`}>
            {isOwner && <BottomNav />}
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-slate-100 py-2 z-10">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <ChefHat className="text-orange-500" /> Kitchen Display
                </h1>
                <div className="flex items-center gap-2">
                    <span className="bg-white px-3 py-1 rounded-full text-xs font-mono border text-slate-500">
                        {orders.length} Pesanan
                    </span>
                    <button
                        onClick={() => refetch()}
                        className="text-xs bg-white border px-3 py-1.5 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-2"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {isError && (
                <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-lg mb-6 flex items-center gap-3">
                    <AlertTriangle size={20} />
                    <span>{(queryError as any)?.message || "Gagal mengambil data."}</span>
                    <button onClick={() => refetch()} className="underline ml-auto font-bold">Coba Lagi</button>
                </div>
            )}

            {loading ? (
                <div className="flex justify-center p-20">
                    <Loader2 className="animate-spin text-blue-500 w-10 h-10" />
                </div>
            ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 text-slate-400">
                    <div className="bg-white p-6 rounded-full shadow-sm mb-4">
                        <CheckCircle className="w-12 h-12 text-green-500 opacity-80" />
                    </div>
                    <p className="text-xl font-medium text-slate-600">Semua Pesanan Selesai!</p>
                    <p className="text-sm">Menunggu pesanan baru masuk...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
                    {orders.map((order) => (
                        <div key={order.id} className={`rounded-xl shadow-sm border-2 p-0 flex flex-col overflow-hidden ${getStatusColor(order.status)} animate-in fade-in zoom-in duration-300`}>
                            {/* Card Header */}
                            <div className="p-4 border-b border-black/5 bg-white/40">
                                <div className="flex justify-between items-start mb-1">
                                    <div className="flex items-center gap-2 font-bold text-slate-700 text-lg">
                                        <Clock size={20} className="text-slate-400" />
                                        {formatTime(order.date)}
                                    </div>
                                    <div className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                                        {order.status === 'pending' ? 'BARU' : 'DIMASAK'}
                                    </div>
                                </div>
                                <div className="text-sm font-semibold text-blue-600 truncate">
                                    {order.customer_name || 'Pelanggan'}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 mt-1">
                                    #{order.id.split('-')[0]}
                                </div>
                            </div>

                            {/* Card Items */}
                            <div className="p-4 flex-1 space-y-4 bg-white/60">
                                {order.transaction_items.map((item) => (
                                    <div key={item.id} className="text-sm">
                                        <div className="flex items-start gap-2">
                                            <span className="font-bold text-slate-800 text-lg min-w-[24px] text-center">{item.qty}x</span>
                                            <div className="flex-1">
                                                <div className="font-medium text-slate-800 leading-snug">
                                                    {Array.isArray(item.products) ? item.products[0]?.name : (item.products as any)?.name || 'Unknown'}
                                                </div>
                                                {item.note && (
                                                    <div className="mt-1 text-red-600 bg-red-50 p-2 rounded text-xs font-medium border border-red-100 inline-block w-full">
                                                        Catatan: {item.note}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Card Action */}
                            <div className="p-3 bg-white border-t border-slate-100 mt-auto">
                                <button
                                    onClick={() => handleMarkDone(order.id)}
                                    className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 text-white py-3 rounded-lg font-bold text-base shadow-sm shadow-green-200 transition-all flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={20} />
                                    Selesai Masak
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
