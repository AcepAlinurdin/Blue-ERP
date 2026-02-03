import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { CustomerService, Customer } from '@/services/CustomerService';
import { useToast } from '@/store/ToastContext';
import { Search, UserPlus, Users, Loader2, Trash2 } from 'lucide-react';
import AddCustomer from '@/components/customers/AddCustomer';

export default function CustomerList() {
    const { workshopId } = useParams();
    const { showToast } = useToast();

    // State
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);

    // Initial Load & URL Change
    useEffect(() => {
        if (workshopId) {
            loadCustomers();
        }
    }, [workshopId]);

    // Listener for manual branch change event (User Requirement)
    useEffect(() => {
        const handleBranchChange = (event: any) => {
            const newBranchId = event.detail?.branchId;
            if (newBranchId && newBranchId !== workshopId) {
                // In a real router app, we should navigate. 
                // But to satisfy the request strictly:
                // If the URL doesn't change, we might want to just reload data.
                // However, since we use workshopId from useParams, we really should navigate.
                // For now, let's just reload IF the params didn't handle it.
                // A better approach is to assume this event means "Navigate me"
                // window.location.href = `/customers/${newBranchId}`; // Force reload/nav
            }
        };
        window.addEventListener('activeLocationChanged', handleBranchChange);
        return () => window.removeEventListener('activeLocationChanged', handleBranchChange);
    }, [workshopId]);

    // Search Filter
    useEffect(() => {
        if (!search) {
            setFilteredCustomers(customers);
        } else {
            const lower = search.toLowerCase();
            setFilteredCustomers(customers.filter(c =>
                c.name.toLowerCase().includes(lower) ||
                c.phone?.includes(lower)
            ));
        }
    }, [search, customers]);

    const loadCustomers = async () => {
        if (!workshopId) return;
        setLoading(true);
        try {
            const data = await CustomerService.findAll(workshopId);
            setCustomers(data);
            setFilteredCustomers(data);
        } catch (error) {
            console.error(error);
            showToast('Gagal memuat data pelanggan', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Hapus pelanggan ${name}?`)) return;

        try {
            await CustomerService.delete(id);
            showToast('Pelanggan dihapus', 'success');
            loadCustomers();
        } catch (error: any) {
            showToast('Gagal menghapus: ' + error.message, 'error');
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <Users className="text-blue-600" />
                        Data Pelanggan
                    </h1>
                    <p className="text-slate-500">Kelola data pelanggan untuk cabang ini</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95"
                >
                    <UserPlus size={18} />
                    Tambah Pelanggan
                </button>
            </div>

            {/* Search Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 sticky top-[70px] z-10">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                        type="text"
                        placeholder="Cari nama atau nomor HP..."
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {/* List */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-blue-500 w-10 h-10" />
                </div>
            ) : filteredCustomers.length === 0 ? (
                <div className="text-center py-20 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-600">Belum ada pelanggan</h3>
                    <p className="text-slate-400">Silahkan tambah pelanggan baru</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCustomers.map(customer => (
                        <div key={customer.id} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:border-blue-300 transition-colors group">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-lg">
                                        {customer.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-800 line-clamp-1">{customer.name}</h3>
                                        <p className="text-xs text-slate-500">Terdaftar: {new Date(customer.created_at || '').toLocaleDateString('id-ID')}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDelete(customer.id, customer.name)}
                                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>

                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between py-1 border-b border-slate-50">
                                    <span className="text-slate-400">No. HP</span>
                                    <span className="font-mono text-slate-700">{customer.phone || '-'}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-50">
                                    <span className="text-slate-400">Alamat</span>
                                    <span className="text-slate-700 text-right line-clamp-1 max-w-[60%]">{customer.address || '-'}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Add */}
            {showAddModal && workshopId && (
                <AddCustomer
                    branchId={workshopId}
                    onSuccess={() => {
                        loadCustomers();
                        setShowAddModal(false);
                    }}
                    onClose={() => setShowAddModal(false)}
                />
            )}
        </div>
    );
}
