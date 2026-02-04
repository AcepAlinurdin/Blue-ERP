import { useState, useEffect } from 'react'; // Add useState, useEffect
import { useAuth } from '@/store/authContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/store/ToastContext';
import { LogOut, User, Shield, Info, Store, Copy, Pencil, Key } from 'lucide-react';
import { WorkshopService } from '@/services/WorkshopService'; // Import Service

export default function Settings() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { showToast } = useToast();

    // Branch Management State
    const [workshops, setWorkshops] = useState<any[]>([]);
    const [loadingBranches, setLoadingBranches] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);

    // Form State
    const [newBranchName, setNewBranchName] = useState('');
    const [newBranchPhone, setNewBranchPhone] = useState('');
    const [newBranchAddress, setNewBranchAddress] = useState('');
    const [newBranchManagerPhone, setNewBranchManagerPhone] = useState('');
    const [newBranchManagerPin, setNewBranchManagerPin] = useState('');

    // Edit State
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingWorkshop, setEditingWorkshop] = useState<any>(null);
    const [editingAdmin, setEditingAdmin] = useState<any>(null);
    const [editForm, setEditForm] = useState({
        name: '',
        phone: '',
        address: '',
        adminPhone: '',
        adminPin: '',
        isActive: true
    });

    // Change PIN State
    const [showPinModal, setShowPinModal] = useState(false);
    const [pinForm, setPinForm] = useState({ newPin: '', confirmPin: '' });

    useEffect(() => {
        if (user?.id) {
            loadWorkshops();
        }
    }, [user?.id]);

    const loadWorkshops = async () => {
        if (!user?.id) return;
        setLoadingBranches(true);
        try {
            const data = await WorkshopService.getMyWorkshops(user.id);
            setWorkshops(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingBranches(false);
        }
    };

    const handleSwitchBranch = async (targetId: string) => {
        if (!user?.id) return;
        if (targetId === user.workshop_id) return;

        if (confirm('Ganti ke cabang ini? Halaman akan dimuat ulang.')) {
            try {
                await WorkshopService.switchBranch(user.id, targetId);
                showToast('Berhasil pindah cabang!', 'success');
                // Reload to refresh Auth Context with new workshop_id
                window.location.reload();
            } catch (error) {
                showToast('Gagal pindah cabang', 'error');
            }
        }
    };



    const handleUpdatePin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user?.id) return;

        if (pinForm.newPin.length < 4) {
            showToast("PIN minimal 4 digit", "error");
            return;
        }

        if (pinForm.newPin !== pinForm.confirmPin) {
            showToast("Konfirmasi PIN tidak cocok", "error");
            return;
        }

        try {
            // Using the imported AuthService directly - ensure it's imported at top or dynamically if needed
            // For now, let's assume standard import at top is sufficient or dynamic import if we want to be safe
            // But simpler is better:
            const { AuthService } = await import('@/services/AuthService');
            await AuthService.updatePin(user.id, pinForm.newPin);

            showToast("PIN berhasil diubah! Silakan login ulang.", "success");
            setShowPinModal(false);
            setPinForm({ newPin: '', confirmPin: '' });
        } catch (error) {
            console.error(error);
            showToast("Gagal mengubah PIN", "error");
        }
    };

    const handleEditClick = async (workshop: any) => {
        try {
            const admin = await WorkshopService.getBranchAdmin(workshop.id);
            setEditingWorkshop(workshop);
            setEditingAdmin(admin);
            setEditForm({
                name: workshop.name,
                phone: workshop.phone || '',
                address: workshop.address || '',
                adminPhone: admin?.phone || '',
                adminPin: '', // Don't show old PIN
                isActive: workshop.is_active !== false // Default true if undefined
            });
            setShowEditModal(true);
        } catch (error) {
            console.error(error);
            showToast("Gagal memuat data cabang", "error");
        }
    };

    const handleUpdateBranch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingWorkshop) return;

        try {
            // 1. Update Workshop
            await WorkshopService.updateBranch(editingWorkshop.id, {
                name: editForm.name,
                phone: editForm.phone,
                address: editForm.address,
                is_active: editForm.isActive
            });

            // 2. Update Admin (if exists)
            if (editingAdmin) {
                await WorkshopService.updateBranchAdmin(
                    editingAdmin.id,
                    editForm.adminPhone,
                    editForm.adminPin // Optional
                );
            }

            showToast("Data cabang berhasil diperbarui!", "success");
            setShowEditModal(false);
            loadWorkshops();
        } catch (error) {
            console.error(error);
            showToast("Gagal update cabang", "error");
        }
    };

    const handleAddBranch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user?.id) return;

        try {
            await WorkshopService.createBranch(
                user.id,
                newBranchName,
                newBranchPhone,
                newBranchAddress,
                newBranchManagerPhone,
                newBranchManagerPin
            );
            showToast('Cabang baru & akun admin berhasil dibuat!', 'success');
            setShowAddModal(false);
            setNewBranchName('');
            setNewBranchPhone('');
            setNewBranchAddress('');
            setNewBranchManagerPhone('');
            setNewBranchManagerPin('');
            loadWorkshops(); // Refresh list
        } catch (error) {
            showToast('Gagal membuat cabang', 'error');
        }
    };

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

    const activeWorkshop = workshops.find(w => w.id === user?.workshop_id);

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
                            {/* NEW: Active Branch Name */}
                            {activeWorkshop ? (
                                <p className="text-blue-600 text-xs font-bold mt-1 flex items-center gap-1">
                                    <Store size={12} /> {activeWorkshop.name}
                                </p>
                            ) : (
                                <p className="text-slate-400 text-xs italic mt-1">
                                    {loadingBranches ? 'Memuat info toko...' : 'Belum ada toko aktif'}
                                </p>
                            )}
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

                        {/* Change PIN Button */}
                        <button
                            onClick={() => setShowPinModal(true)}
                            className="w-full mt-2 py-2 flex items-center justify-center gap-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                        >
                            <Key size={14} /> Ganti PIN / Kata Sandi
                        </button>
                    </div>
                </div>

                {/* Branch Management Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <Store size={18} /> Kelola Cabang
                        </h3>
                        {/* Only Owner can add branch */}
                        {user?.role === 'owner' && (
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-blue-700 transition"
                            >
                                + Tambah
                            </button>
                        )}
                    </div>

                    <div className="space-y-2">
                        {loadingBranches ? (
                            <p className="text-center text-sm text-slate-400 py-4">Memuat cabang...</p>
                        ) : workshops.length > 0 ? (
                            workshops
                                .sort((a, b) => (b.is_main_branch === true ? 1 : 0) - (a.is_main_branch === true ? 1 : 0)) // Sort: Main Branch First
                                .map(shop => {
                                    const isActive = shop.id === user?.workshop_id;
                                    const isMain = shop.is_main_branch === true;

                                    return (
                                        <div key={shop.id} className={`flex items-center justify-between p-3 rounded-xl border ${isActive ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-100'}`}>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className={`font-bold text-sm ${isActive ? 'text-blue-700' : 'text-slate-700'}`}>
                                                        {shop.name}
                                                    </h4>
                                                    {/* Badges */}
                                                    <div className="flex gap-1">
                                                        {isMain && (
                                                            <span className="text-[10px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded font-bold border border-yellow-200">
                                                                PUSAT
                                                            </span>
                                                        )}
                                                        {isActive && (
                                                            <span className="text-[10px] bg-blue-200 text-blue-800 px-1.5 py-0.5 rounded font-bold">
                                                                AKTIF
                                                            </span>
                                                        )}
                                                        {shop.is_active === false && (
                                                            <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold border border-red-200">
                                                                NON-AKTIF
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-0.5">{shop.address || 'Alamat belum diatur'}</p>
                                            </div>

                                            {!isActive && user?.role === 'owner' && (
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleEditClick(shop)}
                                                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white rounded transition"
                                                        title="Edit Cabang"
                                                    >
                                                        <Pencil size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleSwitchBranch(shop.id)}
                                                        className="text-xs text-slate-500 hover:text-blue-600 font-medium px-2 py-1 hover:bg-white rounded transition"
                                                    >
                                                        Pindah
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                        ) : (
                            <div className="text-center py-4 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <p className="text-sm text-slate-500">Belum ada cabang yang terhubung.</p>
                            </div>
                        )}
                    </div>

                    {/* Claim Button Logic:
                        Show IF:
                        1. User has a workshop_id in their session (active context)
                        2. BUT this workshop_id is NOT in the list of proper 'workshops' (meaning not owned by user)
                        3. AND we are not currently loading
                    */}
                    {user?.workshop_id && !workshops.find(w => w.id === user.workshop_id) && !loadingBranches && (
                        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl animate-in fade-in">
                            <h4 className="font-bold text-yellow-800 text-sm mb-2">⚠️ Akses Toko Terbatas</h4>
                            <p className="text-xs text-yellow-700 mb-3">
                                Toko ini belum resmi menjadi milik Anda.
                            </p>
                            <button
                                onClick={async () => {
                                    if (!user?.id || !user?.workshop_id) return;
                                    try {
                                        await WorkshopService.claimWorkshop(user.id, user.workshop_id);
                                        showToast("Berhasil mengklaim toko!", "success");
                                        loadWorkshops(); // Immediate Refresh
                                    } catch (e) {
                                        showToast("Gagal klaim toko", "error");
                                    }
                                }}
                                className="w-full py-2 bg-yellow-600 hover:bg-yellow-700 text-white text-xs font-bold rounded-lg transition"
                            >
                                KLAIM TOKO INI SEKARANG
                            </button>
                        </div>
                    )}

                    {/* Orphaned Workshops Discovery (Recovery Mode) */}
                    {user?.role === 'owner' && (
                        <OrphanedWorkshops
                            currentUserId={user.id}
                            onClaimSuccess={() => {
                                showToast("Berhasil mengambil alih toko!", "success");
                                loadWorkshops();
                            }}
                        />
                    )}
                </div>

                {/* App Info */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Info size={18} /> Informasi Aplikasi
                    </h3>
                    <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Versi Aplikasi</span>
                            <span className="font-medium text-slate-700">v1.1.0 (Multi-Branch)</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Status Database</span>
                            <span className="font-medium text-green-600 flex items-center gap-1">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div> Connected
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




            {/* Add Branch Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 animate-in slide-in-from-bottom-10 duration-200">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">Tambah Cabang Baru</h3>
                        <form onSubmit={handleAddBranch} className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Nama Cabang / Toko</label>
                                <input
                                    type="text"
                                    required
                                    value={newBranchName}
                                    onChange={e => setNewBranchName(e.target.value)}
                                    placeholder="Contoh: Cabang Jakarta Selatan"
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Nomor Telepon</label>
                                <input
                                    type="text"
                                    value={newBranchPhone}
                                    onChange={e => setNewBranchPhone(e.target.value)}
                                    placeholder="08..."
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Alamat</label>
                                <textarea
                                    value={newBranchAddress}
                                    onChange={e => setNewBranchAddress(e.target.value)}
                                    placeholder="Alamat lengkap..."
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none h-24 resize-none"
                                />
                            </div>

                            <div className="pt-2 border-t border-slate-100">
                                <h4 className="text-sm font-bold text-slate-800 mb-2">Akun Login Cabang</h4>
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-xs font-medium text-slate-500 mb-1 block">Nomor HP Admin</label>
                                        <input
                                            type="tel"
                                            value={newBranchManagerPhone}
                                            onChange={e => setNewBranchManagerPhone(e.target.value)}
                                            placeholder="Untuk login cabang (08...)"
                                            className="w-full p-2.5 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-medium text-slate-500 mb-1 block">PIN Akses</label>
                                        <input
                                            type="password"
                                            value={newBranchManagerPin}
                                            onChange={e => setNewBranchManagerPin(e.target.value)}
                                            placeholder="6 digit PIN"
                                            maxLength={6}
                                            className="w-full p-2.5 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm font-mono"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 rounded-xl hover:bg-slate-200"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 text-white font-bold bg-blue-600 rounded-xl hover:bg-blue-700"
                                >
                                    Simpan & Buat
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Edit Branch Modal */}
            {showEditModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 animate-in slide-in-from-bottom-10 duration-200 max-h-[90vh] overflow-y-auto">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">Edit Cabang</h3>
                        <form onSubmit={handleUpdateBranch} className="space-y-4">
                            {/* Status Switch */}
                            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <span className="text-sm font-medium text-slate-700">Status Cabang</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={editForm.isActive}
                                        onChange={e => setEditForm({ ...editForm, isActive: e.target.checked })}
                                    />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                                    <span className="ml-2 text-xs font-bold text-slate-600">
                                        {editForm.isActive ? 'AKTIF' : 'NON-AKTIF'}
                                    </span>
                                </label>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Nama Cabang</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.name}
                                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Nomor Telepon Toko</label>
                                <input
                                    type="text"
                                    value={editForm.phone}
                                    onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Alamat</label>
                                <textarea
                                    value={editForm.address}
                                    onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none h-20 resize-none"
                                />
                            </div>

                            {editingAdmin && (
                                <div className="pt-2 border-t border-slate-100">
                                    <h4 className="text-sm font-bold text-slate-800 mb-2">Login Admin Cabang</h4>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-xs font-medium text-slate-500 mb-1 block">Nomor HP Admin</label>
                                            <input
                                                type="tel"
                                                value={editForm.adminPhone}
                                                onChange={e => setEditForm({ ...editForm, adminPhone: e.target.value })}
                                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-medium text-slate-500 mb-1 block">Reset PIN (Isi jika ingin mengganti)</label>
                                            <input
                                                type="password"
                                                value={editForm.adminPin}
                                                onChange={e => setEditForm({ ...editForm, adminPin: e.target.value })}
                                                placeholder="Biarkan kosong jika tetap"
                                                maxLength={6}
                                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm font-mono placeholder:text-slate-300"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 rounded-xl hover:bg-slate-200"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 text-white font-bold bg-blue-600 rounded-xl hover:bg-blue-700"
                                >
                                    Simpan Perubahan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Change PIN Modal (Self) */}
            {showPinModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 animate-in slide-in-from-bottom-10 duration-200">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">Ganti PIN Masuk</h3>
                        <form onSubmit={handleUpdatePin} className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">PIN Baru</label>
                                <input
                                    type="password"
                                    required
                                    value={pinForm.newPin}
                                    onChange={e => setPinForm({ ...pinForm, newPin: e.target.value })}
                                    placeholder="Minimal 4 digit"
                                    maxLength={6} // Or more if needed
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none font-mono text-center text-lg tracking-widest"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 mb-1 block">Konfirmasi PIN Baru</label>
                                <input
                                    type="password"
                                    required
                                    value={pinForm.confirmPin}
                                    onChange={e => setPinForm({ ...pinForm, confirmPin: e.target.value })}
                                    placeholder="Ketik ulang PIN baru"
                                    maxLength={6}
                                    className="w-full p-3 rounded-lg border border-slate-200 focus:border-blue-500 outline-none font-mono text-center text-lg tracking-widest"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPinModal(false)}
                                    className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 rounded-xl hover:bg-slate-200"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 text-white font-bold bg-blue-600 rounded-xl hover:bg-blue-700"
                                >
                                    Simpan PIN
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

// Helper Component for finding lost workshops
function OrphanedWorkshops({ currentUserId, onClaimSuccess }: { currentUserId: string, onClaimSuccess: () => void }) {
    const [orphans, setOrphans] = useState<any[]>([]);

    useEffect(() => {
        WorkshopService.getOrphanedWorkshops().then(setOrphans).catch(console.error);
    }, []);

    if (orphans.length === 0) return null;

    return (
        <div className="mt-6 p-4 bg-orange-50 border border-orange-200 rounded-xl animate-in fade-in slide-in-from-bottom-4">
            <h4 className="font-bold text-orange-800 text-sm mb-2 flex items-center gap-2">
                <Shield size={16} /> Ditemukan Toko Tanpa Pemilik
            </h4>
            <p className="text-xs text-orange-700 mb-3">
                Sistem menemukan toko lama yang belum terhubung ke akun manapun. Apakah ini milik Anda?
            </p>
            <div className="space-y-2">
                {orphans.map(shop => (
                    <div key={shop.id} className="bg-white p-3 rounded-lg border border-orange-100 flex justify-between items-center">
                        <div>
                            <p className="font-bold text-slate-700 text-sm">{shop.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">ID: {shop.id.slice(0, 8)}...</p>
                        </div>
                        <button
                            onClick={async () => {
                                if (confirm(`Klaim toko "${shop.name}" sebagai milik Anda?`)) {
                                    console.log("Attempting to claim workshop:", shop.id, "for user:", currentUserId);
                                    try {
                                        const result = await WorkshopService.claimWorkshop(currentUserId, shop.id);
                                        console.log("Claim result:", result);
                                        onClaimSuccess();
                                        setOrphans(prev => prev.filter(p => p.id !== shop.id));
                                    } catch (e: any) {
                                        console.error("Claim failed details:", e);
                                        alert(`Gagal klaim: ${e.message || JSON.stringify(e)}`);
                                    }
                                }
                            }}
                            className="bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded hover:bg-orange-700"
                        >
                            Klaim
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
