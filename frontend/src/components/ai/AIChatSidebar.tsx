import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Bot, User, Loader2, Sparkles, MessageSquare } from 'lucide-react';
import { aiAPI, type ChatMessage } from '../../services/api';

interface AIChatSidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

const SUGGESTED_PROMPTS = [
    'Invoice mana yang sudah overdue?',
    'Project mana yang progressnya paling lambat?',
    'Berapa total revenue bulan ini?',
    'Task apa yang paling urgent hari ini?',
];

export function AIChatSidebar({ isOpen, onClose }: AIChatSidebarProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isStreaming, setIsStreaming] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const abortRef = useRef<(() => void) | null>(null);

    const scrollToBottom = useCallback(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

    const sendMessage = useCallback((text: string) => {
        if (!text.trim() || isStreaming) return;

        const userMsg: ChatMessage = { role: 'user', content: text };
        const updatedMessages = [...messages, userMsg];
        setMessages(updatedMessages);
        setInput('');
        setIsStreaming(true);

        // Placeholder for assistant streaming reply
        setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

        abortRef.current = aiAPI.chatStream(
            updatedMessages,
            (chunk) => {
                setMessages(prev => {
                    const copy = [...prev];
                    copy[copy.length - 1] = {
                        role: 'assistant',
                        content: copy[copy.length - 1].content + chunk,
                    };
                    return copy;
                });
            },
            () => setIsStreaming(false),
            (err) => {
                setMessages(prev => {
                    const copy = [...prev];
                    copy[copy.length - 1] = { role: 'assistant', content: `Error: ${err}` };
                    return copy;
                });
                setIsStreaming(false);
            }
        ) ?? null;
    }, [messages, isStreaming]);

    const handleStop = () => {
        abortRef.current?.();
        setIsStreaming(false);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl border-l border-slate-200 flex flex-col z-50">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-violet-600">
                <div className="flex items-center gap-2 text-white">
                    <Sparkles className="w-5 h-5" />
                    <span className="font-semibold">AgencyFlow AI</span>
                </div>
                <button onClick={onClose} className="text-white/80 hover:text-white">
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                    <div className="text-center py-8">
                        <Bot className="w-12 h-12 text-indigo-200 mx-auto mb-3" />
                        <p className="text-slate-500 text-sm font-medium mb-1">Halo! Saya AI Assistant AgencyFlow.</p>
                        <p className="text-slate-400 text-xs mb-6">Tanya apa saja tentang project, invoice, dan data kamu.</p>
                        <div className="space-y-2">
                            {SUGGESTED_PROMPTS.map((p, i) => (
                                <button
                                    key={i}
                                    onClick={() => sendMessage(p)}
                                    className="w-full text-left text-xs px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-100 transition-colors"
                                >
                                    <MessageSquare className="w-3 h-3 inline mr-1.5" />
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((msg, i) => (
                    <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                            msg.role === 'user' ? 'bg-indigo-600' : 'bg-gradient-to-br from-indigo-500 to-violet-600'
                        }`}>
                            {msg.role === 'user'
                                ? <User className="w-4 h-4 text-white" />
                                : <Sparkles className="w-4 h-4 text-white" />
                            }
                        </div>
                        <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            msg.role === 'user'
                                ? 'bg-indigo-600 text-white rounded-tr-sm'
                                : 'bg-slate-100 text-slate-800 rounded-tl-sm'
                        }`}>
                            {msg.content || (isStreaming && i === messages.length - 1
                                ? <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                                : ''
                            )}
                        </div>
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-slate-200">
                <div className="flex gap-2 items-end">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                sendMessage(input);
                            }
                        }}
                        placeholder="Ketik pertanyaan..."
                        rows={1}
                        className="flex-1 resize-none px-3 py-2 bg-slate-100 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 max-h-24"
                    />
                    {isStreaming ? (
                        <button
                            onClick={handleStop}
                            className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            onClick={() => sendMessage(input)}
                            disabled={!input.trim()}
                            className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl transition-colors"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
