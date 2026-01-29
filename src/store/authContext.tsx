import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthService } from '@/services/AuthService';
import { useToast } from '@/store/ToastContext'; // Import useToast

export type UserRole = 'owner' | 'cashier' | 'kitchen';

export interface User {
    id: string;
    phone: string;
    name: string;
    role: UserRole;
    workshop_id: string; // Multi-tenant support
}

interface AuthContextType {
    user: User | null;
    login: (phone: string, pin: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    isLoading: boolean;
    isLocked: boolean; // <--- Status baru: Terkunci atau tidak
    balance: number;   // <--- Info saldo
    refreshBalance: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const { showToast } = useToast(); // Initialize Hook
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isLocked, setIsLocked] = useState(false); // Default tidak terkunci
    const [balance, setBalance] = useState(0);

    // Fungsi Cek Saldo (Multi-Tenant: Cek saldo WORKSHOP)
    const checkSystemBalance = async (userIdStr?: string) => {
        // We need workshop_id. If user is loaded, use user.workshop_id.
        // If not, we might need to fetch user first. 
        // Logic: checking balance requires knowing the workshop.
        const currentUser = user;
        if (!currentUser?.workshop_id) return;

        try {
            const { data, error } = await supabase
                .from('workshops')
                .select('balance')
                .eq('id', currentUser.workshop_id)
                .maybeSingle();

            if (data) {
                const currentBalance = data.balance || 0;
                setBalance(currentBalance);
                // LOGIKA UTAMA: Jika saldo < 40.000, KUNCI APLIKASI
                if (currentBalance < 40000) {
                    setIsLocked(true);
                } else {
                    setIsLocked(false);
                }
            }
        } catch (error) {
            console.error("Gagal cek saldo:", error);
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('bluepos_user');
        localStorage.removeItem('bluepos_last_activity');
    };

    // --- AUTO LOGOUT (2 JAM) ---
    useEffect(() => {
        if (!user) return;

        const IDLE_TIMEOUT = 2 * 60 * 60 * 1000; // 2 Jam
        let timeoutId: NodeJS.Timeout;

        const resetTimer = () => {
            if (timeoutId) clearTimeout(timeoutId);

            timeoutId = setTimeout(() => {
                console.log("Auto logout due to inactivity");
                logout();
                showToast("Sesi Anda telah berakhir karena tidak ada aktivitas selama 2 jam.", "warning");
            }, IDLE_TIMEOUT);

            // Simpan timestamp activity (Throttled: update tiap 1 menit biar gak berat)
            const now = Date.now();
            const lastSaved = parseInt(localStorage.getItem('bluepos_last_activity') || '0');
            if (now - lastSaved > 60000) {
                localStorage.setItem('bluepos_last_activity', now.toString());
            }
        };

        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        events.forEach(event => document.addEventListener(event, resetTimer));
        resetTimer();

        return () => {
            if (timeoutId) clearTimeout(timeoutId);
            events.forEach(event => document.removeEventListener(event, resetTimer));
        };
    }, [user, showToast]);

    // Update initAuth untuk cek kadaluarsa sesi saat reload
    useEffect(() => {
        const initAuth = async () => {
            const storedUser = localStorage.getItem('bluepos_user');
            const lastActivity = localStorage.getItem('bluepos_last_activity');
            const IDLE_TIMEOUT = 2 * 60 * 60 * 1000;

            let parsedUser: User | null = null;
            if (storedUser) {
                try {
                    parsedUser = JSON.parse(storedUser);
                } catch (e) {
                    localStorage.removeItem('bluepos_user');
                }
            }

            if (parsedUser) {
                if (lastActivity && (Date.now() - parseInt(lastActivity) > IDLE_TIMEOUT)) {
                    console.log("Session expired on load");
                    localStorage.removeItem('bluepos_user');
                    localStorage.removeItem('bluepos_last_activity');
                    setUser(null);
                } else {
                    setUser(parsedUser);
                    localStorage.setItem('bluepos_last_activity', Date.now().toString());
                    // WARN: checkSystemBalance relies on 'user' state which might not be set yet in this closure if we call it directly? 
                    // Better to just set user, and let the effect below trigger, OR pass workshop_id manually if refactored.
                    // For now, let's defer balance check to when 'user' state updates or force logic here.
                    // Actually, let's replicate logic here using parsedUser.
                    if (parsedUser.workshop_id) {
                        // Manual fetch
                        const { data } = await supabase.from('workshops').select('balance').eq('id', parsedUser.workshop_id).maybeSingle();
                        if (data) {
                            setBalance(data.balance);
                            setIsLocked(data.balance < 40000);
                        }
                    }
                }
            }

            setIsLoading(false);
        };

        initAuth();
    }, []);

    // Realtime Listener for Balance (WORKSHOPS Table)
    useEffect(() => {
        if (!user?.workshop_id) return;

        const channel = supabase
            .channel(`balance_workshop_${user.workshop_id}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'workshops',
                    filter: `id=eq.${user.workshop_id}`
                },
                (payload) => {
                    const newBalance = payload.new.balance;
                    if (newBalance !== undefined) {
                        setBalance(newBalance);
                        setIsLocked(newBalance < 40000);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user?.workshop_id]);

    const login = async (phone: string, pin: string) => {
        setIsLoading(true);
        try {
            // Gunakan AuthService yang baru (Support Lazy Migration PIN)
            const result = await AuthService.login(phone, pin);

            if (!result.success || !result.user) {
                setIsLoading(false);
                return { success: false, error: result.error || 'Login gagal.' };
            }

            const data = result.user;
            const userData: User = {
                id: data.id,
                phone: data.phone,
                name: data.name,
                role: data.role as UserRole,
                workshop_id: data.workshop_id
            };

            setUser(userData);
            localStorage.setItem('bluepos_user', JSON.stringify(userData));
            localStorage.setItem('bluepos_last_activity', Date.now().toString());

            // Cek saldo user ini
            await checkSystemBalance(userData.id);

            setIsLoading(false);
            return { success: true };
        } catch (err) {
            setIsLoading(false);
            return { success: false, error: 'Login gagal.' };
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, isLoading, isLocked, balance, refreshBalance: checkSystemBalance }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}