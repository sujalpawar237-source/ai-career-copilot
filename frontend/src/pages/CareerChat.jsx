import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2, UserRound } from 'lucide-react';
import api from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { cn } from '../lib/utils.js';

const CareerChat = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('acc_chat_session') || '');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!sessionId) return;
    setLoadingHistory(true);
    api.get('/chat/history', { params: { sessionId } })
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => setMessages([]))
      .finally(() => setLoadingHistory(false));
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const send = async (event) => {
    event.preventDefault();
    const message = input.trim();
    if (!message || sending) return;

    const nextSessionId = sessionId || crypto.randomUUID();
    setSessionId(nextSessionId);
    localStorage.setItem('acc_chat_session', nextSessionId);
    setMessages((items) => [...items, { role: 'user', content: message, createdAt: new Date().toISOString() }]);
    setInput('');
    setSending(true);

    try {
      const { data } = await api.post('/chat', { message, sessionId: nextSessionId });
      setMessages((items) => [...items, { role: 'assistant', content: data.reply, createdAt: new Date().toISOString() }]);
    } catch (error) {
      toast(error.message, 'error');
      setMessages((items) => items.slice(0, -1));
      setInput(message);
    } finally {
      setSending(false);
    }
  };

  const clear = async () => {
    if (!sessionId || !window.confirm('Clear this chat history?')) return;
    try {
      await api.delete('/chat/history', { params: { sessionId } });
      setMessages([]);
      localStorage.removeItem('acc_chat_session');
      setSessionId('');
      toast('Chat cleared');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Career Chat</h1><p className="text-sm text-slate-500 dark:text-slate-400">Ask about resumes, placements, interviews, skills, and career strategy.</p></div>
        <button className="btn-secondary" onClick={clear} disabled={!sessionId}><Trash2 className="h-4 w-4" /> Clear</button>
      </div>

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loadingHistory ? <p className="text-center text-sm text-slate-500">Loading conversation...</p> : messages.length ? messages.map((message, index) => (
            <div key={`${message.createdAt}-${index}`} className={cn('flex gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
              {message.role === 'assistant' && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white"><Bot className="h-4 w-4" /></div>}
              <div className={cn('max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6', message.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100')}>
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
              {message.role === 'user' && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"><UserRound className="h-4 w-4" /></div>}
            </div>
          )) : <div className="flex h-full flex-col items-center justify-center text-center"><Bot className="mb-3 h-10 w-10 text-brand-600" /><h2 className="font-semibold">How can I help, {user?.name?.split(' ')[0]}?</h2><p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">Try asking for resume feedback, interview questions, skill gap advice, or placement strategy.</p></div>}
          {sending && <div className="flex gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white"><Bot className="h-4 w-4" /></div><div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm dark:bg-white/10"><span className="inline-flex gap-1"><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" /><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]" /></span></div></div>}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="border-t border-slate-200 p-4 dark:border-white/10">
          <div className="flex gap-2"><input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask your career copilot..." maxLength={4000} /><button className="btn-primary px-4" disabled={sending || !input.trim()}><Send className="h-4 w-4" /></button></div>
        </form>
      </div>
    </div>
  );
};

export default CareerChat;
