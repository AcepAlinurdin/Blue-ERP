import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Bot, Send, User, Sparkles } from 'lucide-react';
import { chatWithBusinessData } from '@/lib/gemini';
import './Assistant.css';

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
}

export default function Assistant() {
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

        // Mock Context Data
        const contextData = {
            date: new Date().toLocaleDateString('id-ID'),
            omzet_today: 1500000,
            transaction_count: 24,
            top_product: "Nasi Goreng Spesial",
            low_stock: ["Kerupuk Putih"],
        };

        try {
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
                text: "Maaf, saya sedang mengalami gangguan. Coba lagi nanti ya.",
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
                        <h1>Asisten Cerdas</h1>
                        <p><span className="status-dot"></span> Online</p>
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
                        <h3 className="font-bold text-slate-700 text-lg">Halo! Ada yang bisa saya bantu?</h3>
                        <p className="text-sm max-w-xs">Saya bisa bantu analisis penjualan, cek stok, atau kasih saran bisnis.</p>

                        <div className="suggestion-chips">
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Berapa omzet hari ini?")}>
                                💰 Berapa omzet hari ini?
                            </button>
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Produk apa yang paling laris?")}>
                                🔥 Produk terlaris?
                            </button>
                            <button className="suggestion-chip" onClick={() => handleSuggestion("Stok apa yang mau habis?")}>
                                📦 Cek stok menipis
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
                        <div className="message-bubble">
                            <div className="loading-indicator">
                                <div className="loading-dot"></div>
                                <div className="loading-dot"></div>
                                <div className="loading-dot"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="input-area">
                <Input
                    className="chat-input"
                    placeholder="Ketik pesan anda..."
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
