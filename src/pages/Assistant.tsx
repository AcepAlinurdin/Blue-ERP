import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Bot, Send, User, Sparkles, Loader2 } from 'lucide-react';
import { chatWithBusinessData } from '@/lib/gemini';
import { supabase } from '@/lib/supabase'; // Pastikan import supabase ada
import './Assistant.css';

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
}

import { useAuth } from '@/store/authContext'; // New Import

export default function Assistant() {
    const { user } = useAuth(); // New Hook Usage
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // --- FUNGSI BARU: Ambil Data Real dari Supabase ---
    const getRealBusinessData = async (workshopId: string) => {
        const now = new Date();
        const startOfLocalDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayISO = startOfLocalDay.toISOString(); // Jam 00:00:00 Hari Ini (Waktu Lokal -> UTC)
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString();

        if (!workshopId) {
            console.error("DEBUG AI: Workshop ID is missing! Login required.");
            return { error: "ID Bengkel tidak terbaca. Harap Logout dan Login kembali untuk menyegarkan sesi." };
        }

        try {
            console.log("DEBUG AI: Fetching business data for workshop:", workshopId);

            // 1. Ambil Penjualan (Order POS) Hari Ini
            const { data: transactions, error: txError } = await supabase
                .from('transactions')
                .select('id, total_amount, status, created_at')
                .eq('workshop_id', workshopId)
                .gte('created_at', todayISO);

            if (txError) throw txError;

            const salesPaid = transactions?.filter(t => t.status === 'paid').reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;
            const salesTotal = transactions?.reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;
            const countOrder = transactions?.length || 0;

            // 2. Ambil Top Up Saldo Hari Ini
            const { data: topups, error: tuError } = await supabase
                .from('topup_transactions')
                .select('amount, status, created_at')
                .eq('workshop_id', workshopId)
                .gte('created_at', todayISO);

            if (tuError) throw tuError;
            const topupPaidTotal = topups?.filter(t => t.status === 'paid').reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0;

            // 3. Produk Terlaris (Top 5)
            let topProducts: string[] = [];
            if (transactions && transactions.length > 0) {
                const txIds = transactions.map(t => t.id);
                const { data: items } = await supabase
                    .from('transaction_items')
                    .select('qty, products (name)')
                    .in('transaction_id', txIds);

                if (items) {
                    const counts: any = {};
                    items.forEach((it: any) => {
                        const name = it.products?.name || "Unknown";
                        counts[name] = (counts[name] || 0) + (it.qty || 0);
                    });
                    topProducts = Object.entries(counts)
                        .sort((a: any, b: any) => b[1] - a[1])
                        .slice(0, 5)
                        .map(([name, qty]) => `${name} (${qty} terjual)`);
                }
            }

            // 4. Omzet Sebulan (Hanya Paid)
            const { data: history } = await supabase
                .from('transactions')
                .select('total_amount')
                .eq('workshop_id', workshopId)
                .eq('status', 'paid')
                .gte('created_at', thirtyDaysAgo);

            const monthlyOmzet = history?.reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;

            // 5. Stok Kritis
            const { data: products } = await supabase
                .from('products')
                .select('name, stock')
                .eq('workshop_id', workshopId)
                .lt('stock', 10);

            const results = {
                laporan_bisnis: {
                    tanggal: now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
                    workshop_id: workshopId
                },
                performa_hari_ini: {
                    omzet_lunas: `Rp ${salesPaid.toLocaleString('id-ID')}`,
                    omzet_kotor_termasuk_belum_bayar: `Rp ${salesTotal.toLocaleString('id-ID')}`,
                    total_pemasukan_topup_lunas: `Rp ${topupPaidTotal.toLocaleString('id-ID')}`,
                    jumlah_pesanan: countOrder
                },
                performa_30_hari_terakhir: {
                    total_omzet_lunas: `Rp ${monthlyOmzet.toLocaleString('id-ID')}`,
                    rata_rata_harian: `Rp ${Math.round(monthlyOmzet / 30).toLocaleString('id-ID')}`
                },
                analisa_tambahan: {
                    produk_terlaris_hari_ini: topProducts.length > 0 ? topProducts : ["Belum ada data penjualan produk hari ini"],
                    stok_kurang_dari_10: products?.length ? products.map(p => `${p.name} (Sisa: ${p.stock})`) : ["Semua stok aman"]
                },
                catatan_sistem: "Gunakan data ini untuk memberikan laporan kepada pemilik toko. Jika data 0, sampaikan dengan motivasi agar penjualan lebih ditingkatkan."
            };

            console.log("DEBUG AI: Context successfully prepared:", results);
            return results;

        } catch (error) {
            console.error("DEBUG AI: Database error:", error);
            return { error: "Gagal mengambil data dari database." };
        }
    };

    const handleSend = async () => {
        if (!input.trim()) return;

        console.log("DEBUG AI: Handling send for user workshop:", user?.workshop_id);

        const userMessage: Message = {
            id: Date.now().toString(),
            text: input,
            sender: 'user',
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const contextData = await getRealBusinessData(user?.workshop_id || '');
            const response = await chatWithBusinessData(input, contextData);

            const aiMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: response,
                sender: 'ai',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, aiMessage]);

        } catch (error) {
            console.error('Chat Error:', error);
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Maaf, ada kendala koneksi ke database atau AI. Silakan coba lagi.",
                sender: 'ai',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSuggestion = (text: string) => {
        setInput(text);
        // Optional: auto send
        // handleSend();
    };

    return (
        <div className="assistant-container">
            {/* Header */}
            <header className="assistant-header">
                <div className="assistant-info">
                    <div className="assistant-avatar">
                        <Bot className="h-6 w-6" />
                    </div>
                    <div className="assistant-details">
                        <h1>Asisten Bisnis (Live Data)</h1>
                        <p><span className="status-dot"></span> Terhubung ke Database</p>
                    </div>
                </div>
            </header>

            {/* Chat Area */}
            <div className="chat-area">
                {messages.length === 0 ? (
                    <div className="welcome-state">
                        <div className="bg-slate-100 p-4 rounded-full mb-4">
                            <Sparkles className="h-8 w-8 text-blue-500" />
                        </div>
                        <h3 className="font-bold text-slate-700 text-lg">Halo! Saya siap menganalisa data toko Anda.</h3>
                        <p className="text-sm max-w-xs text-slate-500">
                            Saya akan membaca transaksi dan stok secara langsung dari database hari ini.
                        </p>

                        <div className="suggestion-chips">
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Berapa omzet hari ini?")}>
                                💰 Omzet Hari Ini
                            </button>
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Apa produk paling laku hari ini?")}>
                                🔥 Produk Terlaris
                            </button>
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Ada stok yang mau habis?")}>
                                📦 Cek Stok Kritis
                            </button>
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Buatkan ringkasan penjualan hari ini")}>
                                📊 Ringkasan Harian
                            </button>
                        </div>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                            <div className={`message-avatar ${msg.sender === 'ai' ? 'ai' : 'user-avatar'}`}>
                                {msg.sender === 'ai' ? <Bot className="h-5 w-5" /> : <User className="h-4 w-4" />}
                            </div>
                            <div>
                                <div className="message-bubble">
                                    {msg.text}
                                </div>
                                <span className="message-time">
                                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    ))
                )}

                {isLoading && (
                    <div className="message-wrapper ai">
                        <div className="message-avatar ai">
                            <Bot className="h-5 w-5" />
                        </div>
                        <div className="message-bubble flex items-center gap-3">
                            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                            <span className="text-sm text-slate-500">Sedang membaca database...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="input-area">
                <Input
                    className="chat-input"
                    placeholder="Tanya soal penjualan, stok, atau analisa..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    disabled={isLoading}
                />
                <button
                    className="send-btn"
                    onClick={handleSend}
                    disabled={isLoading || !input.trim()}
                >
                    <Send className="h-5 w-5 ml-0.5" />
                </button>
            </div>
        </div>
    );
}