import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { ridesApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function PoolChat({ poolId, title = 'Pool Coordination Chat' }) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadMessages = useCallback(async () => {
    if (!poolId) return;
    try {
      const res = await ridesApi.getPoolMessages(poolId);
      setMessages(res.messages || []);
    } catch {
      // Ignore silent polling errors
    }
  }, [poolId]);

  useEffect(() => {
    loadMessages();
    const timer = setInterval(loadMessages, 5000);
    return () => clearInterval(timer);
  }, [loadMessages]);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !poolId) return;

    setSending(true);
    try {
      const res = await ridesApi.sendPoolMessage(poolId, text);
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
    } catch (err) {
      showToast(err.message || 'Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (!poolId) return null;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-900 flex items-center space-x-1.5">
          <MessageSquare className="w-4 h-4 text-sky-600" />
          <span>{title}</span>
        </span>
        <span className="text-[10px] font-mono text-slate-500">{poolId}</span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 h-40 overflow-y-auto space-y-2">
        {messages.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-10">
            Coordinate pickup gate or luggage updates with your cab group.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.isMine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3 py-1.5 text-xs ${
                  m.isMine
                    ? 'bg-sky-600 text-white'
                    : m.senderRole === 'driver'
                    ? 'bg-amber-50 border border-amber-200 text-amber-950'
                    : 'bg-slate-100 text-slate-900'
                }`}
              >
                <div className="text-[10px] font-bold opacity-80 mb-0.5">
                  {m.isMine ? 'You' : m.senderName}
                  {m.senderRole === 'driver' ? ' (Driver)' : ''}
                </div>
                <p className="leading-snug break-words">{m.message}</p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex space-x-2">
        <input
          type="text"
          value={draft}
          maxLength={300}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message co-flyers or captain (e.g. At Pillar P7)..."
          className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1 transition disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
