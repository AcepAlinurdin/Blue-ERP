import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/store/authContext';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Lock, Loader2, CreditCard } from 'lucide-react';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import POS from '@/pages/POS';
import Products from '@/pages/Products';
import Assistant from '@/pages/Assistant';
import Kitchen from '@/pages/Kitchen';
import CustomerMenu from '@/pages/CustomerMenu';
import TopUp from '@/pages/TopUp';
import Settings from '@/pages/Settings';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

// 1. Komponen Layar Terkunci
const LockedScreen = () => {
  const { balance } = useAuth();
  const navigate = useNavigate(); // Butuh navigate untuk pindah ke TopUp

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
          onClick={() => navigate('/topup')}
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
  const allowedWhenLocked = ['/topup', '/login'];

  if (isLocked && !allowedWhenLocked.includes(location.pathname)) {
    return <LockedScreen />;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/menu" element={<CustomerMenu />} />

      <Route element={<ProtectedRoute />}>
        {/* Jika Locked, Layout (Sidebar) tidak ditampilkan di halaman TopUp 
            agar user fokus bayar saja
        */}
        {isLocked ? (
          <Route path="/topup" element={<TopUp />} />
        ) : (
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/topup" element={<TopUp />} />
            <Route path="/kitchen" element={<Kitchen />} />
            <Route path="/products" element={<Products />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/settings" element={<Settings />} />

          </Route>
        )}
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

// 3. Komponen Utama
function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}

export default App;