import { NavLink, useParams } from 'react-router-dom';
import { LayoutDashboard, Store, Package, Bot, Settings, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/authContext';
import './BottomNav.css';

export default function BottomNav() {
    const { user } = useAuth();
    // Use user.workshop_id as the source of truth for links
    // This prevents issues where useParams might be undefined in some contexts
    const workshopId = user?.workshop_id;

    // Define all possible items
    const allItems = [
        { to: `/dashboard/${workshopId}`, icon: LayoutDashboard, label: 'Home', roles: ['owner'] },
        { to: `/pos/${workshopId}`, icon: Store, label: 'Kasir', roles: ['owner', 'cashier'] },
        // { to: `/kitchen/${workshopId}`, icon: ChefHat, label: 'Dapur', roles: ['owner'] }, // Kitchen is public now, removed from Owner nav to reduce clutter? Or keep it? kept for owner to monitor
        { to: `/products/${workshopId}`, icon: Package, label: 'Produk', roles: ['owner', 'cashier'] },
        { to: `/staff/${workshopId}`, icon: Users, label: 'Pegawai', roles: ['owner'] },
        { to: `/assistant/${workshopId}`, icon: Bot, label: 'Asisten', roles: ['owner'] },
        { to: `/settings/${workshopId}`, icon: Settings, label: 'Akun', roles: ['owner'] },
    ];

    // Filter items based on user role
    // If user is cashier, they strictly see POS and Products (and maybe Home if we redirect Home->POS)
    const navItems = allItems.filter(item => item.roles.includes(user?.role || 'owner'));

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
