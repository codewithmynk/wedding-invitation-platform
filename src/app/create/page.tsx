'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { createClient } from '@/lib/supabase/client';
import InvitationRenderer from '@/components/InvitationRenderer';
import type { EventItem, InvitationConfig, PlatformSettings, TemplateRecord } from '@/lib/types';

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const DEFAULT_CONFIG: InvitationConfig = {
  invocationGu: '॥ શ્રી ગણેશાય નમઃ ॥',
  invocationEn: 'Shree Ganeshay Namah',
  groomGu: 'ચિ. દર્શિત',
  groomEn: 'Darshit',
  groomParentsGu: 'શ્રી ભરતભાઈ પટેલ તથા શ્રીમતી લતાબેન પટેલના સુપુત્ર',
  groomParentsEn: 'Son of Shri Bharatbhai Patel & Smt. Lataben Patel',
  brideGu: 'ચિ. શ્રદ્ધા',
  brideEn: 'Shraddha',
  brideParentsGu: 'શ્રી કિરીટભાઈ પટેલ તથા શ્રીમતી દીપ્તિબેન પટેલના સુપુત્રી',
  brideParentsEn: 'Daughter of Shri Kiritbhai Patel & Smt. Diptiben Patel',
  inviteMessageGu: 'અમારા પરિવારના આ શુભ પ્રસંગે નવદંપતિને આશીર્વાદ આપવા આપ સહકુટુંબ પધારશોજી.',
  inviteMessageEn: 'Please grace this auspicious occasion with your family and bless the couple.',
  fromSignatureGu: 'લિ. પટેલ પરિવાર તથા સર્વ કુટુંબીજનો',
  fromSignatureEn: 'With love, Patel Parivar & Family',
  tahukoGu: '',
  venueNameGu: 'ગામ ગોધર, જિ. મહીસાગર',
  venueNameEn: 'Godhar, Dist. Mahisagar',
  mapUrl: '',
  phones: [''],
  hashtag: '#CoupleWeds',
  photos: [],
  events: [
    {
      nameGu: 'હસ્ત મેળાપ',
      nameEn: 'Hastmelap (Wedding)',
      dateGu: '૧૧ ડિસેમ્બર ૨૦૨૬',
      dateEn: '11 December 2026',
      timeGu: 'સાંજે ૭:૦૦ કલાકે',
      timeEn: '7:00 PM',
      venue: 'Main Wedding Venue',
      descriptionGu: 'અગ્નિની સાક્ષીએ શુભ લગ્ન.',
      descriptionEn: 'The sacred wedding ceremony before the holy fire.',
    },
  ],
};

function CreateBuilderInner() {
  const router = useRouter();
  const params = useSearchParams();
  const supabase = createClient();

  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [templateId, setTemplateId] = useState(params.get('template') || 'velvet-royal');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<{ available: boolean; reason: string | null } | null>(null);
  const [weddingDate, setWeddingDate] = useState('2026-12-11');
  const [config, setConfig] = useState<InvitationConfig>(DEFAULT_CONFIG);
  const [previewMode, setPreviewMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
    supabase.from('templates').select('*').eq('is_active', true).order('sort_order').then(({ data }) => {
      if (data?.length) setTemplates(data);
    });
    supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      if (data) setSettings(data);
    });
  }, [supabase]);

  useEffect(() => {
    if (!slug) {
      setSlugStatus(null);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/slug-check?slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      setSlugStatus(data);
    }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  const selectedTpl = templates.find((t) => t.id === templateId);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    if (!userEmail) {
      setError('Please sign in first to upload photos.');
      return;
    }
    setUploading(true);
    setError('');
    const bucket = settings?.storage_bucket_photos || 'couple-photos';
    const maxPhotos = settings?.max_photos_per_invite || 6;
    const uploadedUrls: string[] = [...config.photos];

    for (const file of Array.from(files)) {
      if (uploadedUrls.length >= maxPhotos) break;
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file);
      if (upErr) {
        setError(upErr.message);
        break;
      }
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      uploadedUrls.push(pub.publicUrl);
    }
    setConfig((c) => ({ ...c, photos: uploadedUrls }));
    setUploading(false);
  };

  const addEvent = () => {
    const empty: EventItem = {
      nameGu: '',
      nameEn: '',
      dateGu: '',
      dateEn: '',
      timeGu: '',
      timeEn: '',
      venue: config.venueNameEn,
      descriptionGu: '',
      descriptionEn: '',
    };
    setConfig((c) => ({ ...c, events: [...c.events, empty] }));
  };

  const handlePayAndPublish = async () => {
    setError('');
    if (!userEmail) {
      router.push('/login');
      return;
    }
    if (!slugStatus?.available) {
      setError('Please choose an available URL slug.');
      return;
    }
    setPaying(true);
    try {
      const res = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          templateId,
          groomName: config.groomEn,
          brideName: config.brideEn,
          weddingDate,
          configJson: config,
        }),
      });
      const orderData = await res.json();
      if (!res.ok) throw new Error(orderData.error || 'Could not start checkout.');

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: settings?.site_name || 'Shubh Kankotri',
        description: `${selectedTpl?.name || templateId} — /${slug}`,
        order_id: orderData.orderId,
        handler: async (response: Record<string, string>) => {
          const vRes = await fetch('/api/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...response, invitationId: orderData.invitationId }),
          });
          const vData = await vRes.json();
          if (vRes.ok && vData.slug) {
            router.push(`/${vData.slug}`);
          } else {
            setError(vData.error || 'Payment verification failed.');
          }
        },
        prefill: { email: userEmail },
        theme: { color: '#8b1526' },
      });
      rzp.open();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setPaying(false);
    }
  };

  if (previewMode) {
    return (
      <div>
        <div className="bg-stone-900 text-white px-4 py-2.5 flex justify-between items-center sticky top-0 z-50">
          <button
            type="button"
            onClick={() => setPreviewMode(false)}
            className="text-sm underline"
          >
            ← Back to Editor
          </button>
          <button
            type="button"
            onClick={handlePayAndPublish}
            disabled={paying}
            className="px-4 py-1.5 rounded-full bg-amber-400 text-black text-xs font-bold"
          >
            Pay ₹{selectedTpl?.price_inr ?? 999} &amp; Publish
          </button>
        </div>
        <InvitationRenderer
          templateId={templateId}
          groomName={config.groomEn}
          brideName={config.brideEn}
          weddingDate={weddingDate}
          config={config}
          isPreview
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf6f0] py-10 px-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-amber-900/15 p-6 sm:p-10 shadow-md">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xs font-semibold text-[#8b1526] uppercase tracking-widest">
            ← Back to Templates
          </Link>
          <span className="text-xs text-stone-500">
            {userEmail ? `Signed in: ${userEmail}` : <Link href="/login" className="underline text-[#8b1526]">Sign in to save &amp; pay</Link>}
          </span>
        </div>

        <h1 className="text-3xl font-serif font-bold mt-4">Build Your Wedding Invitation</h1>
        <p className="text-sm text-stone-500 mt-1">
          Live for {settings?.expiry_days_after_wedding ?? 7} days after your wedding date.
        </p>

        {/* Template & Slug */}
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Template</label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — ₹{t.price_inr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">
              Your Custom URL Slug
            </label>
            <div className="flex items-center rounded-xl border border-stone-300 overflow-hidden">
              <span className="bg-stone-100 px-3 py-2.5 text-xs text-stone-500">/</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="darshit-weds-shraddha"
                className="w-full px-3 py-2.5 text-sm outline-none"
              />
            </div>
            {slugStatus && (
              <p className={`text-xs mt-1 ${slugStatus.available ? 'text-emerald-700' : 'text-rose-600'}`}>
                {slugStatus.available ? '✓ Available!' : slugStatus.reason}
              </p>
            )}
          </div>
        </div>

        {/* Wedding Date & Hashtag */}
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Wedding Date</label>
            <input
              type="date"
              value={weddingDate}
              onChange={(e) => setWeddingDate(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Hashtag</label>
            <input
              value={config.hashtag}
              onChange={(e) => setConfig({ ...config, hashtag: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Couple Info */}
        <div className="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Groom Name (Gujarati)</label>
            <input
              value={config.groomGu}
              onChange={(e) => setConfig({ ...config, groomGu: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Groom Name (English)</label>
            <input
              value={config.groomEn}
              onChange={(e) => setConfig({ ...config, groomEn: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Bride Name (Gujarati)</label>
            <input
              value={config.brideGu}
              onChange={(e) => setConfig({ ...config, brideGu: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Bride Name (English)</label>
            <input
              value={config.brideEn}
              onChange={(e) => setConfig({ ...config, brideEn: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Invitation & Venue */}
        <div className="space-y-4 mt-6 pt-6 border-t">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Invitation Message (Gujarati)</label>
            <textarea
              rows={3}
              value={config.inviteMessageGu}
              onChange={(e) => setConfig({ ...config, inviteMessageGu: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Venue (Gujarati)</label>
              <input
                value={config.venueNameGu}
                onChange={(e) => setConfig({ ...config, venueNameGu: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Google Maps Link</label>
              <input
                value={config.mapUrl}
                onChange={(e) => setConfig({ ...config, mapUrl: e.target.value })}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Contact Phones (comma-separated)</label>
            <input
              value={config.phones.join(', ')}
              onChange={(e) => setConfig({ ...config, phones: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              placeholder="9898924323, 9666484960"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Photos */}
        <div className="mt-6 pt-6 border-t">
          <label className="block text-xs font-semibold uppercase text-stone-600 mb-2">
            Couple Photos (Stored in {settings?.storage_bucket_photos || 'couple-photos'} bucket)
          </label>
          <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} disabled={uploading} />
          {uploading && <p className="text-xs text-stone-500 mt-1">Uploading...</p>}
          <div className="flex flex-wrap gap-3 mt-3">
            {config.photos.map((url, idx) => (
              <img key={idx} src={url} alt="" className="w-20 h-20 object-cover rounded-xl border" />
            ))}
          </div>
        </div>

        {/* Events */}
        <div className="mt-6 pt-6 border-t">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase text-stone-600">Mangalik Events</span>
            <button type="button" onClick={addEvent} className="text-xs font-semibold text-[#8b1526] underline">
              + Add Event
            </button>
          </div>
          <div className="space-y-3">
            {config.events.map((ev, i) => (
              <div key={i} className="grid sm:grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 border">
                <input
                  placeholder="Event (Gujarati)"
                  value={ev.nameGu}
                  onChange={(e) => {
                    const next = [...config.events];
                    next[i] = { ...next[i], nameGu: e.target.value };
                    setConfig({ ...config, events: next });
                  }}
                  className="rounded-lg border px-2.5 py-1.5 text-sm"
                />
                <input
                  placeholder="Date"
                  value={ev.dateGu}
                  onChange={(e) => {
                    const next = [...config.events];
                    next[i] = { ...next[i], dateGu: e.target.value };
                    setConfig({ ...config, events: next });
                  }}
                  className="rounded-lg border px-2.5 py-1.5 text-sm"
                />
                <input
                  placeholder="Time"
                  value={ev.timeGu}
                  onChange={(e) => {
                    const next = [...config.events];
                    next[i] = { ...next[i], timeGu: e.target.value };
                    setConfig({ ...config, events: next });
                  }}
                  className="rounded-lg border px-2.5 py-1.5 text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-rose-700 bg-rose-50 p-3 rounded-xl">{error}</p>}

        <div className="mt-8 flex flex-wrap gap-4 justify-end">
          <button
            type="button"
            onClick={() => setPreviewMode(true)}
            className="px-6 py-3 rounded-full border border-[#8b1526] text-[#8b1526] font-semibold text-sm"
          >
            Live Preview
          </button>
          <button
            type="button"
            onClick={handlePayAndPublish}
            disabled={paying}
            className="px-7 py-3 rounded-full bg-[#8b1526] text-[#f7e2a8] font-semibold text-sm shadow-lg disabled:opacity-60"
          >
            {paying ? 'Starting Razorpay...' : `Pay ₹${selectedTpl?.price_inr ?? 999} & Publish`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading builder...</div>}>
      <CreateBuilderInner />
    </Suspense>
  );
}
