
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';

export default function AdminSettingsPage() {
  const router = useRouter();
  const { token } = useGameStore();
  const [message, setMessage] = useState('');
  const [ttl, setTtl] = useState(6000);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    (async () => {
      try {
        const res = await fetch('/api/admin/settings', { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.withdrawPopupMessage) setMessage(data.withdrawPopupMessage);
        if (typeof data?.withdrawPopupTTL === 'number') setTtl(data.withdrawPopupTTL);
        if (typeof data?.withdrawPopupEnabled === 'boolean') setEnabled(data.withdrawPopupEnabled);
      } catch (e) {
        // ignore
      }
    })();
  }, [token, router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ withdrawPopupMessage: message, withdrawPopupTTL: Number(ttl || 6000), withdrawPopupEnabled: Boolean(enabled) }),
      });
      if (!res.ok) {
        setStatus('Failed to save');
        return;
      }
      setStatus('Saved');
    } catch (err) {
      setStatus('Error');
    } finally {
      setSaving(false);
      setTimeout(() => setStatus(''), 3000);
    }
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Site Settings</h1>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block font-medium mb-2">Withdraw popup message</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded border p-2" rows={4} />
          </div>
          <div>
            <label className="block font-medium mb-2">Popup TTL (ms)</label>
            <input type="number" value={ttl} onChange={(e) => setTtl(Number(e.target.value))} className="w-48 rounded border p-2" />
          </div>
          <div className="flex items-center gap-2">
            <input id="enabled" type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            <label htmlFor="enabled">Enable withdraw popup</label>
          </div>
          <div>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-green-600 text-white rounded">{saving ? 'Saving...' : 'Save'}</button>
            {status && <span className="ml-3">{status}</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
