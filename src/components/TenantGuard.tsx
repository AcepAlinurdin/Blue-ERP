import { Navigate, Outlet, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '@/store/authContext';
import { Loader2 } from 'lucide-react';

export default function TenantGuard() {
    const { user, isLoading } = useAuth();
    const params = useParams();
    const targetWorkshopId = params.workshopId;

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-slate-50">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // SAFETY CHECK: Prevent Infinite Redirect Loop
    const { logout } = useAuth(); // Destructure logout from hook

    // If user has no workshop_id (e.g. migration didn't run), stop here.
    if (!user.workshop_id) {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center p-4 text-center bg-white">
                <h1 className="text-xl font-bold text-red-600 mb-2">Konfigurasi Belum Selesai</h1>
                <p className="text-slate-600">Akun Anda tidak memiliki <code>Workshop ID</code>.</p>
                <p className="text-sm text-slate-500 mt-4 max-w-md">
                    Kemungkinan migrasi database belum dijalankan atau sesi Anda perlu diperbarui.
                </p>

                <div className="mt-8 flex gap-4">
                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-slate-100 rounded text-slate-700 hover:bg-slate-200"
                    >
                        Refresh
                    </button>
                    <button
                        onClick={() => logout()}
                        className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                        Logout & Login Ulang
                    </button>
                </div>
            </div>
        );
    }

    // Protection Logic:
    // 1. If URL has workshopId, ensure it matches User's workshop_id
    if (targetWorkshopId && user.workshop_id !== targetWorkshopId) {
        console.warn(`[TenantGuard] Unauthorized access. User ${user.id} (Workshop: ${user.workshop_id}) tried to access ${targetWorkshopId}`);
        // Redirect to user's OWN dashboard matches their ID
        return <Navigate to={`/dashboard/${user.workshop_id}`} replace />;
    }

    // 2. ROLE PROTECTION (New)
    // Cashier Restricted Routes
    const location = useLocation();
    console.log(`[Guard] User: ${user.name}, Role: ${user.role}, Path: ${location.pathname}`);

    if (user.role === 'cashier') {
        const allowedPaths = ['/pos', '/products'];
        const isAllowed = allowedPaths.some(path => location.pathname.startsWith(path));

        // Also allow exact match (rarely needed due to workshopId params) or root
        if (!isAllowed && location.pathname !== '/') {
            // Redirect to POS if trying to access Dashboard, Settings, etc.
            return <Navigate to={`/pos/${user.workshop_id}`} replace />;
        }
    }

    return <Outlet />;
}
