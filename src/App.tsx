import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/store/authContext';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Lock, Loader2, CreditCard } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import TenantGuard from '@/components/TenantGuard';
import Layout from '@/components/Layout';
import { ToastProvider } from '@/store/ToastContext';

// -- Lazy Load Pages --
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register')); // Import Register
const LandingPage = lazy(() => import('@/pages/LandingPage')); // Landing Page
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const POS = lazy(() => import('@/pages/POS'));
const Products = lazy(() => import('@/pages/Products'));
const Assistant = lazy(() => import('@/pages/Assistant'));
const Kitchen = lazy(() => import('@/pages/Kitchen'));
const CustomerMenu = lazy(() => import('@/pages/CustomerMenu'));
const TopUp = lazy(() => import('@/pages/TopUp'));
const Settings = lazy(() => import('@/pages/Settings'));
const StaffList = lazy(() => import('@/pages/StaffList')); // Staff Management
const CustomerList = lazy(() => import('@/pages/CustomerList')); // Customer Management

// Loading Fallback Component
const PageLoader = () => (
  <div className="flex h-full w-full items-center justify-center p-20">
    <Loader2 className="h-10 w-10 animate-spin text-slate-300" />
  </div>
);

// 1. Komponen Layar Terkunci
const LockedScreen = () => {
  const { balance, user } = useAuth(); // Destructure user here (CORRECT)
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center z-50 fixed inset-0">
      <div className="bg-red-500/20 p-6 rounded-full mb-6 animate-pulse">
        <Lock size={64} className="text-red-500" />
      </div>
      <h1 className="text-3xl font-bold mb-2">Aplikasi Terkunci</h1>
      <p className="text-slate-400 max-w-md mb-8">
        Maaf, saldo token sistem Anda di bawah batas minimum. Silakan isi ulang untuk melanjutkan operasional kasir.
      </p>

      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 w-full max-w-sm shadow-xl mb-8">
        <div className="text-sm text-slate-400 mb-1">Sisa Saldo Saat Ini</div>
        <div className="text-3xl font-mono font-bold text-red-400">
          {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(balance)}
        </div>
        <div className="text-xs text-red-500 mt-2 bg-red-900/30 py-1 px-2 rounded inline-block">
          Minimum akses: Rp 40.000
        </div>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        {/* TOMBOL ISI SALDO (PENTING AGAR TIDAK MACET) */}
        <button
          onClick={() => {
            if (user?.workshop_id) {
              navigate(`/topup/${user.workshop_id}`);
            } else {
              navigate('/topup/default'); // Fallback
            }
          }}
          className="px-6 py-3 bg-blue-600 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2"
        >
          <CreditCard size={18} /> Isi Saldo Sekarang
        </button>

        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-slate-700 rounded-lg font-medium hover:bg-slate-600 transition"
        >
          Refresh Status
        </button>
      </div>
    </div>
  );
};

// 2b. Komponen Redirect Cerdas (Root)
const RootRedirect = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;

  if (user?.workshop_id) {
    return <Navigate to={`/dashboard/${user.workshop_id}`} replace />;
  }

  // Jika belum login, tampilkan Landing Page (bukan langsung login)
  return <LandingPage />;
};

// 2. Komponen Pengatur Route
const AppRoutes = () => {
  const { isLocked, isLoading } = useAuth();
  const location = useLocation(); // Cek kita lagi di halaman mana

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // LOGIKA PENGAMAN BARU:
  // Jika terkunci, blokir akses KECUALI ke halaman '/topup' dan Login
  // Dashboard sekarang IKUT TERKUNCI agar user dipaksa Top Up
  const allowedWhenLocked = ['/topup', '/login', '/register'];

  const isAllowed = allowedWhenLocked.some(path => location.pathname.startsWith(path));

  if (isLocked && !isAllowed) {
    return <LockedScreen />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/menu/:workshopId" element={<CustomerMenu />} />
        <Route path="/kitchen/:workshopId" element={<Kitchen />} />

        {/* Root Redirect: Handles Landing Page OR Dashboard Redirect */}
        <Route path="/" element={<RootRedirect />} />

        <Route element={<ProtectedRoute />}>
          {/* Jika Locked, Layout (Sidebar) tidak ditampilkan di halaman TopUp 
               agar user fokus bayar saja
            */}
          {isLocked ? (
            <Route path="/topup/:workshopId" element={<TopUp />} />
          ) : (
            /* Tenant Guard Protection */
            <Route element={<TenantGuard />}>
              <Route path="/topup/:workshopId" element={<TopUp />} />
              <Route element={<Layout />}>

                {/* Protected Routes with Workshop ID */}
                <Route path="/dashboard/:workshopId" element={<Dashboard />} />
                <Route path="/pos/:workshopId" element={<POS />} />

                {/* Other pages might not need workshopId in URL yet, or can be added similarly */}
                <Route path="/products/:workshopId" element={<Products />} />
                <Route path="/assistant/:workshopId" element={<Assistant />} />
                <Route path="/staff/:workshopId" element={<StaffList />} />
                <Route path="/settings/:workshopId" element={<Settings />} />
                <Route path="/customers/:workshopId" element={<CustomerList />} />

              </Route>
            </Route>
          )}
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

// 3. Komponen Utama
function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}

export default App;