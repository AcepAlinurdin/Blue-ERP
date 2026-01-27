import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentMethodCardProps {
    id: string;
    label: string;
    icon: LucideIcon;
    isActive: boolean;
    onClick: () => void;
}

export function PaymentMethodCard({ id, label, icon: Icon, isActive, onClick }: PaymentMethodCardProps) {
    return (
        <button
            className={cn("payment-option-btn", isActive && "active")}
            onClick={onClick}
        >
            <Icon size={24} className="mb-1" />
            <span className="text-xs font-medium">{label}</span>
        </button>
    );
}
