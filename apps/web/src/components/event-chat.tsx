'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { api, apiUrl, getAccessToken } from '@/lib/api';

interface ChatMessage {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; displayName: string; avatarKey: string | null };
}

// In-event chat. Loads history over REST, then streams live via Socket.IO.
// Only rendered for approved participants / organizer (access also enforced server-side).
export function EventChat({ eventId, selfId }: { eventId: string; selfId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // 1. load recent history (returned newest-first → reverse to chronological)
  useEffect(() => {
    api<ChatMessage[]>(`/events/${eventId}/chat`)
      .then((m) => setMessages([...m].reverse()))
      .catch(() => undefined);
  }, [eventId]);

  // 2. open the websocket, authenticate, join the event room
  useEffect(() => {
    const socket = io(`${apiUrl}/chat`, {
      transports: ['websocket'],
      auth: { token: getAccessToken() },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join', eventId);
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('message', (msg: ChatMessage) => setMessages((prev) => [...prev, msg]));

    return () => {
      socket.disconnect();
    };
  }, [eventId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !socketRef.current) return;
    socketRef.current.emit('message', { eventId, body });
    setDraft('');
  };

  return (
    <div className="card mt-12 flex flex-col">
      <div className="flex items-center justify-between border-b border-hairline p-4">
        <h2 className="font-display text-lg">Chat</h2>
        <span className={`h-2 w-2 rounded-full ${connected ? 'bg-green-500' : 'bg-hairline'}`} />
      </div>

      <div className="flex h-80 flex-col gap-3 overflow-y-auto p-4">
        {messages.length === 0 && <p className="text-sm text-muted">No messages yet.</p>}
        {messages.map((m) => {
          const mine = m.sender.id === selfId;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <span className="text-[11px] uppercase tracking-widest text-muted">
                {mine ? 'You' : m.sender.displayName}
              </span>
              <p
                className={`mt-1 max-w-[80%] border px-3 py-2 text-sm ${
                  mine ? 'border-ink bg-ink text-paper' : 'border-hairline'
                }`}
              >
                {m.body}
              </p>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-hairline p-3">
        <input
          className="input flex-1"
          placeholder="Write a message…"
          value={draft}
          maxLength={2000}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn-primary px-5" disabled={!connected}>
          Send
        </button>
      </form>
    </div>
  );
}
