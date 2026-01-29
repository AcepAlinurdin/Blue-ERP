import { useAuth } from '@/store/authContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/store/ToastContext';
import { LogOut, User, Shield, Info, Store, Copy } from 'lucide-react';

export default function Settings() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const handleLogout = () => {
        if (window.confirm('Apakah Anda yakin ingin keluar?')) {
            logout();
            navigate('/login');
        }
    };

    const handleCopy = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        showToast(`${label} berhasil disalin!`, 'success');
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6 pb-24">
            <h1 className="text-2xl font-bold text-slate-800 mb-6">Pengaturan</h1>

            <div className="space-y-6 max-w-lg mx-auto">
                {/* Profile Card */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-2xl border-4 border-white shadow-sm">
                            {user?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">{user?.name}</h2>
                            <p className="text-slate-500 text-sm">{user?.phone}</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div className="flex items-center gap-3 text-slate-600">
                                <Shield size={18} />
                                <span className="text-sm font-medium">Role Akses</span>
                            </div>
                            <span className="text-xs font-bold px-2 py-1 bg-blue-100 text-blue-700 rounded uppercase">
                                {user?.role || 'user'}
                            </span>
                        </div>

                        {/* ID Toko (Workshop ID) */}
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg group">
                            <div className="flex items-center gap-3 text-slate-600">
                                <Store size={18} />
                                <span className="text-sm font-medium">ID Toko</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono text-slate-400">
                                    {user?.workshop_id?.slice(0, 8)}...
                                </span>
                                <button
                                    onClick={() => handleCopy(user?.workshop_id || '', 'ID Toko')}
                                    className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-blue-600 transition"
                                >
                                    <Copy size={14} />
                                </button>
                            </div>
                        </div>

                        {/* ID Pengguna (User ID) */}
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg group">
                            <div className="flex items-center gap-3 text-slate-600">
                                <User size={18} />
                                <span className="text-sm font-medium">ID Pengguna</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono text-slate-400">
                                    {user?.id?.slice(0, 8)}...
                                </span>
                                <button
                                    onClick={() => handleCopy(user?.id || '', 'ID Pengguna')}
                                    className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-blue-600 transition"
                                >
                                    <Copy size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* App Info */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Info size={18} /> Informasi Aplikasi
                    </h3>
                    <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Versi Aplikasi</span>
                            <span className="font-medium text-slate-700">v1.0.0</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Status Database</span>
                            <span className="font-medium text-green-600 flex items-center gap-1">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div> Connected
                            </span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Cabang</span>
                            <span className="font-medium text-slate-700 flex items-center gap-1">
                                <Store size={14} /> Pusat
                            </span>
                        </div>
                    </div>
                </div>

                {/* Logout Button */}
                <button
                    onClick={handleLogout}
                    className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                    <LogOut size={20} />
                    Keluar Aplikasi
                </button>

                <p className="text-center text-xs text-slate-400 mt-4">
                    Blue POS &copy; 2026
                </p>
            </div>
        </div>
    );
}
