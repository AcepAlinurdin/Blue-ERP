import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import './Layout.css';

export default function Layout() {
    return (
        <div className="app-layout">
            <Outlet />
            <BottomNav />
        </div>
    );
}
