import {
    LayoutDashboard,
    FolderKanban,
    Users,
    LogOut,
    FileText,
    Receipt,
    Settings,
    UserCog
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useIsAdmin } from '../../context/useIsAdmin'
import { useAuth } from '../../context/AuthContext'

interface SidebarItemProps {
    icon: React.ReactNode;
    label: string;
    path: string;
    active: boolean;
}

const SidebarItem = ({ icon, label, path, active }: SidebarItemProps) => (
    <Link
        to={path}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-af-brand/10 text-af-ink font-semibold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
    >
        {icon}
        {label}
    </Link>
);

const Logo = () => (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 2L28.1244 9V23L16 30L3.87564 23V9L16 2Z" fill="var(--color-af-brand)" />
        <path d="M16 10L21 13V19L16 22L11 19V13L16 10Z" fill="white" />
    </svg>
);

export function DashboardSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { logout } = useAuth();
    const location = useLocation();
    const isAdmin = useIsAdmin();

    const menuItems = [
        { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/dashboard' },
        { icon: <FolderKanban size={20} />, label: 'Projects', path: '/projects' },
        { icon: <FileText size={20} />, label: 'Quotations', path: '/quotations' },
        { icon: <Receipt size={20} />, label: 'Invoices', path: '/invoices' },
        { icon: <Users size={20} />, label: 'Clients', path: '/clients' },
        ...(isAdmin ? [{ icon: <UserCog size={20} />, label: 'Team', path: '/team' }] : []),
        { icon: <Settings size={20} />, label: 'Settings', path: '/settings' },
    ];

    return (
        <>
        {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={onClose} />}
        <aside className={`fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 z-50 flex flex-col transition-transform lg:translate-x-0 lg:visible ${open ? 'translate-x-0' : '-translate-x-full invisible'}`}>
            <div className="h-16 flex items-center px-6 border-b border-slate-100">
                <Link to="/dashboard" className="flex items-center gap-2.5">
                    <Logo />
                    <span className="text-xl font-bold text-slate-900 tracking-tight">AgencyFlow</span>
                </Link>
            </div>

            <nav className="flex-1 p-4 space-y-1">
                {menuItems.map((item, i) => (
                    <SidebarItem
                        key={i}
                        {...item}
                        active={location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path))}
                    />
                ))}
            </nav>

            <div className="p-4 border-t border-slate-100">
                <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-slate-600 hover:text-red-600 transition-colors text-sm font-medium"
                >
                    <LogOut size={20} />
                    Sign Out
                </button>
            </div>
        </aside>
        </>
    );
}
