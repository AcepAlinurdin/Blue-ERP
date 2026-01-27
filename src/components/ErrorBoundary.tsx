import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
    children?: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
                    <div className="bg-red-100 p-4 rounded-full mb-4">
                        <AlertTriangle size={48} className="text-red-500" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Terjadi Kesalahan</h1>
                    <p className="text-slate-600 max-w-md mb-6">
                        Maaf, aplikasi mengalami masalah tak terduga. Silakan coba muat ulang halaman.
                    </p>
                    {this.state.error && (
                        <div className="bg-slate-100 p-4 rounded-lg mb-6 max-w-lg w-full overflow-auto text-left">
                            <p className="font-mono text-xs text-red-600 break-all">
                                {this.state.error.toString()}
                            </p>
                        </div>
                    )}
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <RefreshCw size={18} />
                        Muat Ulang Halaman
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
