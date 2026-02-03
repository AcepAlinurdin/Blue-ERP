import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Store, Package, Bot, Settings, Users, ChefHat, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/authContext';
import './BottomNav.css';

export default function BottomNav() {
    const { user } = useAuth();
    // Use user.workshop_id as the source of truth for links
    // This prevents issues where useParams might be undefined in some contexts
    const workshopId = user?.workshop_id;
    const isOwner = user?.role === 'owner';

    // Define all possible items
    const allItems = [
        { to: `/dashboard/${workshopId}`, icon: LayoutDashboard, label: 'Home', roles: ['owner'] },
        { to: `/pos/${workshopId}`, icon: Store, label: 'Kasir', roles: ['owner', 'cashier'] },
        // [NEW] Owner Quick Links
        { to: `/menu/${workshopId}`, icon: Utensils, label: 'Menu', roles: ['owner'], external: true },
        { to: `/kitchen/${workshopId}`, icon: ChefHat, label: 'Dapur', roles: ['owner'], external: true },

        { to: `/products/${workshopId}`, icon: Package, label: 'Produk', roles: ['owner', 'cashier'] },
        { to: `/staff/${workshopId}`, icon: Users, label: 'Pegawai', roles: ['owner'] },
        { to: `/customers/${workshopId}`, icon: Users, label: 'Pelanggan', roles: ['owner', 'cashier'] },
        { to: `/assistant/${workshopId}`, icon: Bot, label: 'Asisten', roles: ['owner'] },
        { to: `/settings/${workshopId}`, icon: Settings, label: 'Profile', roles: ['owner'] },
    ];

    // Filter items based on user role
    const navItems = allItems.filter(item => item.roles.includes(user?.role || 'owner'));

    return (
        <>
            {/* Desktop Sidebar - ONLY FOR OWNER */}
            {isOwner && (
                <nav className="desktop-nav">
                    <div className="logo-container">
                        BP
                    </div>
                    <div className="nav-links-container">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                target={item.external ? "_blank" : undefined} // Open external links in new tab
                                className={({ isActive }) => cn("nav-link", isActive && "active")}
                            >
                                {({ isActive }) => (
                                    <>
                                        <item.icon className="icon" />
                                        <span className="nav-link-label">{item.label}</span>
                                        {isActive && !item.external && <div className="active-indicator"></div>}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </div>
                </nav>
            )}

            {/* Mobile Bottom Nav - Visible for Mobile OR if user is CASHIER (No sidebar) */}
            <nav className={cn("mobile-nav", !isOwner && "force-desktop-visible")}>
                <div className="mobile-nav-container">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            target={item.external ? "_blank" : undefined}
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
