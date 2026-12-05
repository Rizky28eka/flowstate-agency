import { useState } from 'react'
import { Menu, Sparkles } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AIChatSidebar } from '../ai/AIChatSidebar'

export function DashboardHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
    const { user } = useAuth();
    const [chatOpen, setChatOpen] = useState(false);

    return (
        <>
            <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
                <button onClick={onOpenMenu} aria-label="Open menu" className="p-2 text-slate-500 lg:invisible">
                    <Menu className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-4">
                    {/* AI Chat Button */}
                    <button
                        onClick={() => setChatOpen(true)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-af-brand hover:bg-af-branddim text-af-ink rounded-lg text-xs font-semibold transition-all shadow-sm"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Assistant
                    </button>

                    <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-medium text-slate-900">{user?.name || 'User'}</p>
                            <p className="text-xs text-slate-500 capitalize">{user?.role || 'member'}</p>
                        </div>
                        <div className="w-9 h-9 bg-slate-200 rounded-full flex items-center justify-center text-slate-500 font-bold overflow-hidden">
                            {user?.avatar_url ? (
                                <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                            ) : (
                                user?.name?.[0] || 'U'
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <AIChatSidebar isOpen={chatOpen} onClose={() => setChatOpen(false)} />
        </>
    );
}
