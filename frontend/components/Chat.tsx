
'use client';

import { useEffect, useRef, useState } from 'react';
import { useGameStore, ChatMessage } from '../store/gameStore';
import { getSocket } from '../lib/socket';

const MAX_LENGTH = 200;

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  const hh = date.getHours().toString().padStart(2, '0');
  const mm = date.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function Chat() {
  const messages = useGameStore((s) => s.messages);
  const token = useGameStore((s) => s.token);
  const username = useGameStore((s) => s.username);

  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_LENGTH) {
      setError(`Message must be ${MAX_LENGTH} characters or fewer.`);
      return;
    }
    setError('');
    getSocket(token).emit('chat:send', { text: trimmed });
    setText('');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSend();
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setText(val);
    if (val.length > MAX_LENGTH) {
      setError(`Message must be ${MAX_LENGTH} characters or fewer.`);
    } else {
      setError('');
    }
  }

  const isAuth = !!token && !!username;

  return (
    <div
      style={{ backgroundColor: '#131a27', border: '1px solid #2a3448' }}
      className="rounded-xl p-3 flex flex-col gap-2"
    >
      <h3 className="text-white font-semibold text-sm tracking-wide">Live Chat</h3>

      {/* Message list */}
      <div
        className="flex flex-col gap-1 overflow-y-auto pr-1"
        style={{ maxHeight: '250px' }}
      >
        {messages.map((msg: ChatMessage, i: number) => {
          const isOwn = msg.username === username;
          return (
            <div
              key={i}
              className={`flex flex-col text-xs ${isOwn ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`rounded px-2 py-1 max-w-[85%] ${
                  isOwn ? 'bg-slate-600' : 'bg-slate-800'
                }`}
              >
                <span style={{ color: '#2cd64f' }} className="font-semibold mr-1">
                  {msg.username}
                </span>
                <span className="text-slate-200">{msg.text}</span>
              </div>
              <span style={{ color: '#6b7280' }} className="text-[10px] mt-0.5 px-1">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="flex flex-col gap-1">
        {error && <p className="text-red-400 text-xs">{error}</p>}
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <input
              type="text"
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              maxLength={MAX_LENGTH}
              disabled={!isAuth}
              placeholder={isAuth ? 'Type a message…' : 'Login to chat'}
              className="w-full text-white text-xs rounded px-2 py-1.5 pr-14 outline-none disabled:opacity-50 disabled:cursor-not-allowed placeholder-slate-400"
              style={{ backgroundColor: '#1b2638', border: '1px solid #32435f' }}
            />
            {isAuth && (
              <span
                style={{ color: '#6b7280' }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] pointer-events-none"
              >
                {text.length}/{MAX_LENGTH}
              </span>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!isAuth || !text.trim() || text.length > MAX_LENGTH}
            style={{ backgroundColor: '#2cd64f', color: '#06130a' }}
            className="text-white text-xs font-semibold px-3 py-1.5 rounded disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
