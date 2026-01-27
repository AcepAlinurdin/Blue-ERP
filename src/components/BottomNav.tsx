import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Store, Package, Bot, ChefHat, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import './BottomNav.css';

export default function BottomNav() {
    const navItems = [
        { to: '/', icon: LayoutDashboard, label: 'Home' },
        { to: '/pos', icon: Store, label: 'Kasir' },
        { to: '/kitchen', icon: ChefHat, label: 'Dapur' },
        { to: '/products', icon: Package, label: 'Produk' },
        { to: '/assistant', icon: Bot, label: 'Asisten' },
        { to: '/settings', icon: Settings, label: 'Akun' },
    ];

    return (
        <>
            {/* Desktop Sidebar */}
            <nav className="desktop-nav">
                <div className="logo-container">
                    BP
                </div>
                <div className="nav-links-container">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => cn("nav-link", isActive && "active")}
                        >
                            {({ isActive }) => (
                                <>
                                    <item.icon className="icon" />
                                    <span className="nav-link-label">{item.label}</span>
                                    {isActive && <div className="active-indicator"></div>}
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>
            </nav>

            {/* Mobile Bottom Nav */}
            <nav className="mobile-nav">
                <div className="mobile-nav-container">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => cn("mobile-nav-link", isActive && "active")}
                        >
                            {() => (
                                <>
                                    <div className="mobile-icon-wrapper">
                                        <item.icon className="icon" />
                                    </div>
                                    <span className="mobile-label">{item.label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>
            </nav>
        </>
    );
}
