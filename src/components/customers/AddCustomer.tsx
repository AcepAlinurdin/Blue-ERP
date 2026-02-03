import { useState } from 'react';
import { CustomerService } from '@/services/CustomerService';
import { useToast } from '@/store/ToastContext';
import { Loader2, Plus, X } from 'lucide-react';

interface AddCustomerProps {
    branchId: string;
    onSuccess: () => void;
    onClose: () => void;
}

export default function AddCustomer({ branchId, onSuccess, onClose }: AddCustomerProps) {
    const { showToast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        email: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            showToast('Nama pelanggan wajib diisi', 'error');
            return;
        }

        setIsLoading(true);
        try {
            await CustomerService.create({
                ...formData,
                branch_id: branchId
            });
            showToast('Pelanggan berhasil ditambahkan', 'success');
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error(error);
            showToast('Gagal menambah pelanggan: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-4 border-b">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <Plus size={20} className="text-blue-600" />
                        Tambah Pelanggan
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-red-500">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap *</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Contoh: Budi Santoso"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">No. WhatsApp / HP</label>
                        <input
                            type="tel"
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="0812..."
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Alamat (Opsional)</label>
                        <textarea
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Alamat lengkap..."
                            rows={2}
                            value={formData.address}
                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isLoading ? <Loader2 className="animate-spin" /> : 'Simpan Pelanggan'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
