
'use client';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { getSocket } from '@/lib/socket';

export default function ChatNew() {
  const messages = useGameStore((s) => s.messages);
  const token = useGameStore((s) => s.token);
  const username = useGameStore((s) => s.username);
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages.length]);
  function handleSend() { if (!text.trim() || text.length > 200) return; getSocket(token).emit('chat:send', { text: text.trim() }); setText(''); }

  return (
    <div className="rounded-2xl flex flex-col" style={{ background: 'linear-gradient(180deg, #1a2332 0%, #141c28 100%)', border: '1px solid rgba(255,255,255,0.06)', height: 280 }}>
      <div className="p-3 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}><span>💬</span><span className="text-sm font-semibold text-white">Live Chat</span><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /></div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">{messages.length === 0 ? (<div className="text-center text-slate-500 text-xs py-4">No messages yet</div>) : messages.map((msg, i) => { const isOwn = msg.username === username; return (<div key={i} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] rounded-2xl px-3 py-2 ${isOwn ? 'rounded-br-sm' : 'rounded-bl-sm'}`} style={{ background: isOwn ? 'linear-gradient(180deg, #22c55e 0%, #16a34a 100%)' : 'rgba(255,255,255,0.05)' }}>{!isOwn && <div className="text-[10px] font-semibold mb-0.5" style={{ color: 'hsl(' + msg.username.length * 30 + ', 70%, 60%)' }}>{msg.username}</div>}<div className={`text-sm ${isOwn ? 'text-black' : 'text-white'}`}>{msg.text}</div></div></div>); })}<div ref={bottomRef} /></div>
      <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}><div className="flex gap-2"><input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} maxLength={200} disabled={!token} placeholder={token ? 'Type a message…' : 'Login to chat'} className="flex-1 text-sm rounded-xl px-3 py-2 outline-none" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)' }} /><button onClick={handleSend} disabled={!token || !text.trim()} className="w-9 h-9 rounded-lg flex items-center justify-center disabled:opacity-40" style={{ background: 'linear-gradient(180deg, #22c55e 0%, #16a34a 100%)' }}><span className="text-black text-sm">➤</span></button></div><div className="text-right text-[9px] text-slate-600 mt-1">{text.length}/200</div></div>
    </div>
  );
}
