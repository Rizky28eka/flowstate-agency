import { useState, type ReactNode } from 'react'
import { DashboardSidebar } from './DashboardSidebar'
import { DashboardHeader } from './DashboardHeader'

interface DashboardLayoutProps {
    children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
            <DashboardSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

            <main className="flex-1 min-w-0 lg:pl-64">
                <DashboardHeader onOpenMenu={() => setMenuOpen(true)} />
                <div className="p-4 sm:p-8 max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
