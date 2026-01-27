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
    const getRealBusinessData = async (ownerId: string) => { // Updated to accept ownerId
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
        const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();

        if (!ownerId) return { status: "Error: Owner ID missing" };

        try {
            // 1. Ambil Penjualan Hari Ini (Omzet & Jumlah Transaksi)
            const { data: transactions } = await supabase
                .from('transactions')
                .select('total_amount')
                .eq('owner_id', ownerId) // Strict Filter
                .eq('status', 'paid')
                .gte('date', startOfDay)
                .lte('date', endOfDay);

            const omzetToday = transactions?.reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;
            const txCount = transactions?.length || 0;

            // 2. Ambil Stok Menipis (Misal di bawah 5)
            const { data: lowStockData } = await supabase
                .from('products')
                .select('name, stock')
                .eq('owner_id', ownerId) // Strict Filter
                .lt('stock', 5)
                .limit(10); // Ambil maksimal 10 barang biar prompt tidak kepenuhan

            const lowStockItems = lowStockData?.map(p => `${p.name} (Sisa: ${p.stock})`) || [];

            // 3. Cari Produk Terlaris Hari Ini
            // Kita join transaction_items dengan transactions untuk filter tanggal
            const { data: soldItems } = await supabase
                .from('transaction_items')
                .select(`
                    qty,
                    products!inner (name, owner_id),
                    transactions!inner (date, status, owner_id)
                `)
                .eq('transactions.owner_id', ownerId) // Strict Filter
                .eq('transactions.status', 'paid')
                .gte('transactions.date', startOfDay)
                .lte('transactions.date', endOfDay);

            // Hitung manual ranking produk (Client side aggregation)
            const productSales: Record<string, number> = {};
            soldItems?.forEach((item: any) => {
                const name = item.products?.name || 'Produk Terhapus';
                productSales[name] = (productSales[name] || 0) + item.qty;
            });

            // Sort dari yang terbesar
            const sortedProducts = Object.entries(productSales).sort(([, a], [, b]) => b - a);
            const topProduct = sortedProducts.length > 0
                ? `${sortedProducts[0][0]} (${sortedProducts[0][1]} terjual)`
                : "Belum ada penjualan";

            // Return data siap pakai untuk AI
            return {
                tanggal_laporan: new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
                omzet_hari_ini: `Rp ${omzetToday.toLocaleString('id-ID')}`,
                jumlah_transaksi: txCount,
                produk_paling_laris_hari_ini: topProduct,
                stok_menipis: lowStockItems.length > 0 ? lowStockItems : ["Aman, semua stok > 5"],
                catatan_sistem: "Data diambil real-time dari database khusus untuk akun Anda."
            };

        } catch (error) {
            console.error("Gagal mengambil data database:", error);
            // Fallback jika database error, supaya AI tidak crash
            return {
                status: "Error mengambil data database",
                error_detail: error
            };
        }
    };

    const handleSend = async () => {
        if (!input.trim()) return;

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
            // 1. Ambil data REAL dulu dari database
            const realContextData = await getRealBusinessData(user?.id || ''); // Pass user ID

            console.log("Context Data dikirim ke AI:", realContextData); // Debugging di console

            // 2. Kirim ke AI (Gemini)
            const response = await chatWithBusinessData(input, realContextData);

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