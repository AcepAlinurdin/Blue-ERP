
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import './Login.css'; // Re-use styling login

export default function Register() {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        pin: '',
        confirmPin: ''
    });
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validasi
        if (formData.pin !== formData.confirmPin) {
            setError('PIN tidak sama!');
            return;
        }

        if (formData.pin.length < 4) {
            setError('PIN minimal 4 digit');
            return;
        }

        setIsLoading(true);

        try {
            // 1. Cek apakah No HP sudah terdaftar
            const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .eq('phone', formData.phone)
                .single();

            if (existingUser) {
                throw new Error('Nomor HP sudah terdaftar!');
            }

            // 2. Daftar User Baru (Role: OWNER)
            const { error: insertError } = await supabase
                .from('users')
                .insert([{
                    name: formData.name,
                    phone: formData.phone,
                    pin: formData.pin, // Note: Should be hashed in production
                    role: 'owner' // SESUAI REQUEST: Langsung jadi Admin/Owner
                }]);

            if (insertError) throw insertError;

            // Sukses
            alert('Registrasi Berhasil! Silahkan Login.');
            navigate('/login');

        } catch (err: any) {
            setError(err.message || 'Gagal mendaftar');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-container">
            {/* Background Decorations (Sama dengan Login) */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="bg-blob blob-1"></div>
                <div className="bg-blob blob-2"></div>
                <div className="bg-blob blob-3"></div>
            </div>

            <Card className="login-card">
                <CardHeader className="login-header pb-2">
                    <div className="flex justify-start w-full mb-4">
                        <Link to="/login" className="text-slate-500 hover:text-blue-600 flex items-center gap-1 text-sm font-medium transition-colors">
                            <ArrowLeft size={16} /> Kembali ke Login
                        </Link>
                    </div>
                    <div className="brand-icon mb-2">
                        <span className="brand-text">BP</span>
                    </div>
                    <h2 className="welcome-title">Daftar Akun Baru</h2>
                    <p className="welcome-subtitle">Buat akun Administrator / Owner</p>
                </CardHeader>
                <CardContent className="px-8 pb-8">
                    <form onSubmit={handleSubmit} className="login-form space-y-4">
                        <div className="form-group">
                            <Label className="form-label">Nama Lengkap</Label>
                            <Input
                                placeholder="Nama Pemilik"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                className="input-field"
                            />
                        </div>

                        <div className="form-group">
                            <Label className="form-label">Nomor HP</Label>
                            <Input
                                type="tel"
                                placeholder="08xxxxxxxxxx"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                required
                                className="input-phone"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="form-group">
                                <Label className="form-label">PIN</Label>
                                <Input
                                    type="password"
                                    placeholder="••••••"
                                    maxLength={6}
                                    value={formData.pin}
                                    onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                                    required
                                    className="input-pin text-center"
                                />
                            </div>
                            <div className="form-group">
                                <Label className="form-label">Konfirmasi</Label>
                                <Input
                                    type="password"
                                    placeholder="••••••"
                                    maxLength={6}
                                    value={formData.confirmPin}
                                    onChange={(e) => setFormData({ ...formData, confirmPin: e.target.value })}
                                    required
                                    className="input-pin text-center"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="error-message text-center">
                                {error}
                            </div>
                        )}

                        <Button type="submit" className="submit-btn w-full mt-4" disabled={isLoading}>
                            {isLoading ? <Loader2 className="spin-loader" /> : null}
                            {isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
