import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/authContext';
import { useToast } from '@/store/ToastContext';
import { Users, Plus, Trash2, Shield, Loader2 } from 'lucide-react';
import bcrypt from 'bcryptjs';

interface Staff {
    id: string;
    name: string;
    phone: string;
    role: string;
    created_at: string;
}

export default function StaffList() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAdding, setIsAdding] = useState(false);

    // Form State
    const [newName, setNewName] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newPin, setNewPin] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchStaff = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('workshop_id', user?.workshop_id)
                .neq('id', user?.id) // Don't show self
                .order('created_at', { ascending: false });

            if (error) throw error;
            setStaff(data || []);
        } catch (error) {
            console.error('Error fetching staff:', error);
            showToast('Gagal memuat data pegawai.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.workshop_id) {
            fetchStaff();
        }
    }, [user?.workshop_id]);

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName || !newPhone || !newPin) {
            showToast('Semua field wajib diisi!', 'error');
            return;
        }

        try {
            setSubmitting(true);

            // 1. Hash PIN
            const salt = await bcrypt.genSalt(10);
            const hashedPin = await bcrypt.hash(newPin, salt);

            // 2. Insert to DB
            const { error } = await supabase.from('users').insert([{
                name: newName,
                phone: newPhone,
                pin: hashedPin,
                role: 'cashier', // Always create Cashier
                workshop_id: user?.workshop_id,
                balance: 0 // Cashier doesn't need balance, but field exists
            }]);

            if (error) throw error;

            showToast('✅ Pegawai Berhasil Ditambahkan!', 'success');
            setIsAdding(false);
            setNewName('');
            setNewPhone('');
            setNewPin('');
            fetchStaff(); // Refresh list

        } catch (error: any) {
            console.error('Error adding staff:', error);
            showToast(error.message || 'Gagal menambah pegawai.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`Hapus pegawai "${name}"? Mereka tidak akan bisa login lagi.`)) return;

        try {
            const { error } = await supabase.from('users').delete().eq('id', id);
            if (error) throw error;
            showToast('Pegawai dihapus.', 'success');
            fetchStaff();
        } catch (error) {
            showToast('Gagal menghapus pegawai.', 'error');
        }
    };

    return (
        <div className="p-6 pb-24 min-h-screen bg-slate-50">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Users className="text-blue-600" /> Manajemen Pegawai
                </h1>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition"
                >
                    <Plus size={20} /> Tambah Kasir
                </button>
            </div>

            {/* Form Tambah Pegawai */}
            {isAdding && (
                <div className="bg-white p-6 rounded-xl shadow-md border border-blue-100 mb-8 animate-in fade-in slide-in-from-top-4">
                    <h2 className="font-bold text-lg mb-4 text-slate-700">Tambah Akun Kasir</h2>
                    <form onSubmit={handleAddStaff} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Nama Pegawai</label>
                            <input
                                type="text"
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                className="w-full p-3 bg-slate-50 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Cth: Budi Santoso"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-1">Nomor HP (Login)</label>
                                <input
                                    type="tel"
                                    value={newPhone}
                                    onChange={e => setNewPhone(e.target.value)}
                                    className="w-full p-3 bg-slate-50 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="08..."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-1">PIN (6 Digit)</label>
                                <input
                                    type="text"
                                    value={newPin}
                                    maxLength={6}
                                    onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                                    className="w-full p-3 bg-slate-50 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="123456"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 mt-4">
                            <button
                                type="button"
                                onClick={() => setIsAdding(false)}
                                className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg font-medium"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold disabled:opacity-50"
                            >
                                {submitting ? 'Menyimpan...' : 'Simpan Pegawai'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* List Pegawai */}
            {loading ? (
                <div className="flex justify-center p-12">
                    <Loader2 className="animate-spin text-slate-400" />
                </div>
            ) : staff.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-300">
                    <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">Belum ada pegawai.</p>
                    <p className="text-slate-400 text-sm">Tambahkan kasir untuk membantu operasional.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {staff.map((s) => (
                        <div key={s.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                                    {s.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{s.name}</h3>
                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                        <Shield size={12} className="text-blue-500" />
                                        <span className="uppercase font-semibold tracking-wider text-blue-600">{s.role}</span>
                                        <span>•</span>
                                        <span>{s.phone}</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => handleDelete(s.id, s.name)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Hapus Pegawai"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
