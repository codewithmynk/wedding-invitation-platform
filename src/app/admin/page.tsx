'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { InvitationRecord, PlatformSettings, TemplateRecord } from '@/lib/types';

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
}

interface BucketRow {
  id: string;
  name: string;
  public: boolean;
}

export default function AdminPage() {
  const [tab, setTab] = useState<'templates' | 'invitations' | 'users' | 'settings'>('templates');
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [buckets, setBuckets] = useState<BucketRow[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/templates').then((r) => r.json()),
      fetch('/api/admin/settings').then((r) => r.json()),
      fetch('/api/admin/invitations').then((r) => r.json()),
    ]).then(([tData, sData, iData]) => {
      if (tData.error) {
        setError('Admin access required. Sign in with an email listed in ADMIN_EMAILS.');
        return;
      }
      setTemplates(tData.templates || []);
      setSettings(sData.settings || null);
      setInvitations(iData.invitations || []);
      setUsers(iData.users || []);
      setBuckets(iData.buckets || []);
    });
  }, []);

  const saveTemplate = async (tpl: TemplateRecord) => {
    setNotice('');
    const res = await fetch('/api/admin/templates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tpl),
    });
    const data = await res.json();
    if (res.ok) {
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? data.template : t)));
      setNotice(`Saved "${tpl.name}" (₹${tpl.price_inr})`);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setNotice('');
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setNotice('Platform settings & storage bucket limits updated.');
    }
  };

  const extendInvitation = async (inv: InvitationRecord, days: number) => {
    const nextExp = new Date(inv.expires_at);
    nextExp.setDate(nextExp.getDate() + days);
    const res = await fetch('/api/admin/invitations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: inv.id, status: 'paid', expires_at: nextExp.toISOString() }),
    });
    const data = await res.json();
    if (res.ok) {
      setInvitations((prev) => prev.map((i) => (i.id === inv.id ? data.invitation : i)));
      setNotice(`Extended /${inv.slug} by ${days} days.`);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#faf6f0] flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl border shadow text-center max-w-md">
          <h1 className="text-2xl font-serif font-bold text-[#8b1526]">Admin Panel</h1>
          <p className="text-sm text-stone-600 mt-2">{error}</p>
          <Link href="/login" className="inline-block mt-5 px-6 py-2.5 rounded-full bg-[#8b1526] text-[#f7e2a8] text-sm font-semibold">
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf6f0] p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <Link href="/" className="text-xs font-semibold text-[#8b1526] uppercase tracking-widest">
              ← Storefront
            </Link>
            <h1 className="text-3xl font-serif font-bold mt-1">Admin Control Center</h1>
          </div>
          <div className="flex gap-2">
            {(['templates', 'invitations', 'users', 'settings'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-full text-xs font-semibold capitalize border ${
                  tab === t ? 'bg-[#8b1526] text-[#f7e2a8] border-[#8b1526]' : 'bg-white text-stone-700 border-stone-300'
                }`}
              >
                {t === 'settings' ? 'Settings & Buckets' : t}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {notice}
          </div>
        )}

        {/* 1. Templates & Pricing */}
        {tab === 'templates' && (
          <div className="grid md:grid-cols-2 gap-6 mt-8">
            {templates.map((tpl) => (
              <div key={tpl.id} className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-serif font-bold">{tpl.name}</h2>
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={tpl.is_active}
                      onChange={(e) =>
                        setTemplates((prev) =>
                          prev.map((x) => (x.id === tpl.id ? { ...x, is_active: e.target.checked } : x))
                        )
                      }
                    />
                    Active
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-500 mb-1">Price (INR ₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={tpl.price_inr}
                    onChange={(e) =>
                      setTemplates((prev) =>
                        prev.map((x) => (x.id === tpl.id ? { ...x, price_inr: Number(e.target.value) } : x))
                      )
                    }
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-500 mb-1">Subtitle</label>
                  <input
                    value={tpl.subtitle}
                    onChange={(e) =>
                      setTemplates((prev) =>
                        prev.map((x) => (x.id === tpl.id ? { ...x, subtitle: e.target.value } : x))
                      )
                    }
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => saveTemplate(tpl)}
                  className="px-5 py-2 rounded-full bg-[#8b1526] text-[#f7e2a8] text-xs font-semibold"
                >
                  Save Template Price
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 2. Invitations & Expiry */}
        {tab === 'invitations' && (
          <div className="mt-8 space-y-3">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="bg-white rounded-2xl p-5 border border-stone-200 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-[#8b1526]">
                    {inv.status}
                  </span>
                  <h3 className="font-bold mt-1">
                    {inv.groom_name} &amp; {inv.bride_name} — <code>/{inv.slug}</code>
                  </h3>
                  <p className="text-xs text-stone-500">
                    Template: {inv.template_id} · Paid: ₹{inv.amount_paid_inr} · Wedding: {inv.wedding_date} · Expires:{' '}
                    {new Date(inv.expires_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => extendInvitation(inv, 7)}
                    className="px-3.5 py-1.5 rounded-full border border-stone-300 text-xs font-semibold"
                  >
                    +7 Days Expiry
                  </button>
                  <Link
                    href={`/${inv.slug}`}
                    className="px-3.5 py-1.5 rounded-full bg-[#8b1526] text-[#f7e2a8] text-xs font-semibold"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. Users */}
        {tab === 'users' && (
          <div className="mt-8 bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t">
                    <td className="p-4 font-medium">{u.email}</td>
                    <td className="p-4 uppercase text-xs">{u.role}</td>
                    <td className="p-4 text-stone-500">{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Settings & Storage Buckets */}
        {tab === 'settings' && settings && (
          <form onSubmit={saveSettings} className="mt-8 bg-white rounded-2xl p-6 border border-stone-200 space-y-5">
            <h2 className="text-xl font-serif font-bold">Platform Settings &amp; User Login Buckets</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">Site Name</label>
                <input
                  value={settings.site_name}
                  onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">
                  Expiry Days After Wedding Date
                </label>
                <input
                  type="number"
                  min={1}
                  value={settings.expiry_days_after_wedding}
                  onChange={(e) =>
                    setSettings({ ...settings, expiry_days_after_wedding: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">Photos Storage Bucket</label>
                <input
                  value={settings.storage_bucket_photos}
                  onChange={(e) => setSettings({ ...settings, storage_bucket_photos: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">Audio Storage Bucket</label>
                <input
                  value={settings.storage_bucket_audio}
                  onChange={(e) => setSettings({ ...settings, storage_bucket_audio: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">Max Photos Per Invite</label>
                <input
                  type="number"
                  min={1}
                  value={settings.max_photos_per_invite}
                  onChange={(e) => setSettings({ ...settings, max_photos_per_invite: Number(e.target.value) })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1">Max Photo Size (MB)</label>
                <input
                  type="number"
                  min={1}
                  value={settings.max_photo_mb}
                  onChange={(e) => setSettings({ ...settings, max_photo_mb: Number(e.target.value) })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs font-semibold uppercase text-stone-500 mb-2">Active Supabase Storage Buckets</p>
              <div className="flex flex-wrap gap-2">
                {buckets.map((b) => (
                  <span key={b.id} className="px-3 py-1 rounded-full bg-stone-100 text-xs font-medium">
                    {b.name} ({b.public ? 'public' : 'private'})
                  </span>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#8b1526] text-[#f7e2a8] text-sm font-semibold"
            >
              Save Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
