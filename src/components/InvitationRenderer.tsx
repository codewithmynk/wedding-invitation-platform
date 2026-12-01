'use client';

import { useEffect, useState } from 'react';
import type { InvitationConfig } from '@/lib/types';

interface Props {
  templateId: string;
  groomName: string;
  brideName: string;
  weddingDate: string;
  config: InvitationConfig;
  isPreview?: boolean;
}

const guDigits = (s: string) => s.replace(/\d/g, (d) => '૦૧૨૩૪૫૬૭૮૯'[Number(d)]);

export default function InvitationRenderer({
  templateId,
  groomName,
  brideName,
  weddingDate,
  config,
  isPreview = false,
}: Props) {
  const [lang, setLang] = useState<'gu' | 'en'>('gu');
  const [gateOpen, setGateOpen] = useState(false);
  const [countdown, setCountdown] = useState({ days: '00', hours: '00', minutes: '00', seconds: '00' });
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const isVelvet = templateId === 'velvet-royal';
  const theme = isVelvet
    ? {
        bg: '#faf4e8',
        primary: '#5c1120',
        primaryDeep: '#3b0813',
        accent: '#f3dc9b',
        cardText: '#261611',
      }
    : {
        bg: '#fdfaf6',
        primary: '#8b1526',
        primaryDeep: '#5c0a16',
        accent: '#f7e2a8',
        cardText: '#281416',
      };

  useEffect(() => {
    const target = new Date(`${weddingDate}T19:00:00+05:30`).getTime();
    const tick = () => {
      const ms = Math.max(0, target - Date.now());
      const s = Math.floor(ms / 1000);
      const fmt = (n: number) => {
        const str = String(n).padStart(2, '0');
        return lang === 'gu' ? guDigits(str) : str;
      };
      setCountdown({
        days: fmt(Math.floor(s / 86400)),
        hours: fmt(Math.floor((s % 86400) / 3600)),
        minutes: fmt(Math.floor((s % 3600) / 60)),
        seconds: fmt(s % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [weddingDate, lang]);

  const gName = lang === 'gu' ? config.groomGu || groomName : config.groomEn || groomName;
  const bName = lang === 'gu' ? config.brideGu || brideName : config.brideEn || brideName;
  const heroPhoto = config.photos?.[0];

  return (
    <div style={{ background: theme.bg, color: theme.cardText }} className="min-h-screen relative overflow-x-clip">
      {isPreview && (
        <div className="bg-amber-500 text-black text-center text-xs font-semibold py-1.5 px-4 sticky top-0 z-50">
          DRAFT PREVIEW — Complete payment to publish your live wedding link
        </div>
      )}

      {/* Entry Gate Overlay */}
      {!gateOpen && (
        <div
          onClick={() => setGateOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setGateOpen(true)}
          style={{
            background: `radial-gradient(circle at 50% 45%, ${theme.primary}, ${theme.primaryDeep})`,
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-opacity"
        >
          <div
            style={{ borderColor: theme.accent }}
            className="w-56 h-56 rounded-full border-2 flex flex-col items-center justify-center p-6 shadow-2xl bg-black/20"
          >
            <p style={{ color: theme.accent }} className="text-xs tracking-[0.25em] uppercase mb-2">
              {lang === 'gu' ? config.invocationGu : config.invocationEn}
            </p>
            <h2 className="text-2xl font-serif font-bold text-white leading-tight">
              {gName} <span style={{ color: theme.accent }}>&amp;</span> {bName}
            </h2>
          </div>
          <span
            style={{ background: theme.accent, color: theme.primaryDeep }}
            className="mt-8 px-6 py-2.5 rounded-full font-semibold text-sm shadow-lg"
          >
            {lang === 'gu' ? 'આમંત્રણ ખોલો' : 'Open Invitation'}
          </span>
        </div>
      )}

      {/* Hero Section */}
      <section
        style={{
          background: `radial-gradient(ellipse at 50% 0%, ${theme.primary}, ${theme.primaryDeep})`,
          color: '#fff',
        }}
        className="py-16 px-4 text-center"
      >
        <div className="max-w-3xl mx-auto">
          <p style={{ color: theme.accent }} className="text-base font-medium">
            {lang === 'gu' ? config.invocationGu : config.invocationEn}
          </p>
          <p className="text-xs uppercase tracking-[0.3em] opacity-80 mt-2">
            {lang === 'gu' ? 'શુભ વિવાહ' : 'Shubh Vivah'}
          </p>

          {heroPhoto && (
            <div
              style={{ borderColor: theme.accent }}
              className="w-64 h-80 mx-auto mt-8 p-1.5 rounded-t-full rounded-b-2xl border-2 shadow-2xl overflow-hidden bg-black/20"
            >
              <img
                src={heroPhoto}
                alt={`${gName} & ${bName}`}
                className="w-full h-full object-cover object-top rounded-t-full rounded-b-xl"
              />
            </div>
          )}

          <h1 className="mt-8 text-4xl sm:text-5xl font-serif font-bold">
            {gName} <span style={{ color: theme.accent }}>&amp;</span> {bName}
          </h1>
          <p style={{ color: theme.accent }} className="mt-3 text-lg">
            {weddingDate}
          </p>
          <p className="mt-1 text-sm opacity-85">
            📍 {lang === 'gu' ? config.venueNameGu : config.venueNameEn}
          </p>
        </div>
      </section>

      {/* Countdown */}
      <section className="py-12 px-4 text-center max-w-2xl mx-auto">
        <h2 style={{ color: theme.primary }} className="text-2xl font-serif font-bold">
          {lang === 'gu' ? 'લગ્નની શુભ ઘડી સુધી' : 'Until the Auspicious Hour'}
        </h2>
        <div className="grid grid-cols-4 gap-3 mt-6">
          {[
            { k: 'days', gu: 'દિવસ', en: 'Days' },
            { k: 'hours', gu: 'કલાક', en: 'Hours' },
            { k: 'minutes', gu: 'મિનિટ', en: 'Min' },
            { k: 'seconds', gu: 'સેકન્ડ', en: 'Sec' },
          ].map((u) => (
            <div
              key={u.k}
              style={{ borderColor: theme.primary }}
              className="rounded-t-full border-2 py-4 px-2 bg-white shadow-sm"
            >
              <div style={{ color: theme.primary }} className="text-2xl sm:text-3xl font-bold">
                {countdown[u.k as keyof typeof countdown]}
              </div>
              <div className="text-xs uppercase tracking-wider opacity-70 mt-1">
                {lang === 'gu' ? u.gu : u.en}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Invitation Card */}
      <section className="py-10 px-4">
        <div
          style={{ borderColor: theme.primary }}
          className="max-w-2xl mx-auto bg-white rounded-3xl border-2 p-6 sm:p-10 text-center shadow-lg"
        >
          <h2 style={{ color: theme.primary }} className="text-2xl font-serif font-bold">
            {lang === 'gu' ? 'આપ સહકુટુંબ પધારશોજી' : 'You Are Warmly Invited'}
          </h2>
          <p className="mt-4 leading-relaxed text-base sm:text-lg">
            {lang === 'gu' ? config.inviteMessageGu : config.inviteMessageEn}
          </p>
          <p style={{ color: theme.primary }} className="mt-6 font-semibold">
            {lang === 'gu' ? config.fromSignatureGu : config.fromSignatureEn}
          </p>
          {config.tahukoGu && lang === 'gu' && (
            <div className="mt-6 p-4 rounded-xl bg-rose-50 border border-dashed border-rose-300 whitespace-pre-line text-sm">
              {config.tahukoGu}
            </div>
          )}
        </div>
      </section>

      {/* Couple Details */}
      <section className="py-10 px-4 max-w-4xl mx-auto grid sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 text-center shadow border border-stone-200">
          <p style={{ color: theme.primary }} className="text-xs uppercase tracking-widest font-semibold">
            {lang === 'gu' ? 'વરરાજા' : 'The Groom'}
          </p>
          <h3 className="text-2xl font-serif font-bold mt-2">{gName}</h3>
          <p className="text-sm text-stone-600 mt-2">
            {lang === 'gu' ? config.groomParentsGu : config.groomParentsEn}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-6 text-center shadow border border-stone-200">
          <p style={{ color: theme.primary }} className="text-xs uppercase tracking-widest font-semibold">
            {lang === 'gu' ? 'કન્યા' : 'The Bride'}
          </p>
          <h3 className="text-2xl font-serif font-bold mt-2">{bName}</h3>
          <p className="text-sm text-stone-600 mt-2">
            {lang === 'gu' ? config.brideParentsGu : config.brideParentsEn}
          </p>
        </div>
      </section>

      {/* Events */}
      {config.events?.length > 0 && (
        <section
          style={{ background: theme.primary, color: '#fff' }}
          className="py-14 px-4 mt-8"
        >
          <div className="max-w-3xl mx-auto text-center">
            <h2 style={{ color: theme.accent }} className="text-3xl font-serif font-bold">
              {lang === 'gu' ? 'માંગલિક પ્રસંગો' : 'Wedding Celebrations'}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 mt-8 text-left">
              {config.events.map((ev, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl p-5 bg-white/10 border border-white/20"
                >
                  <span
                    style={{ color: theme.accent }}
                    className="text-xs font-semibold uppercase tracking-wider"
                  >
                    {lang === 'gu' ? `${ev.dateGu} · ${ev.timeGu}` : `${ev.dateEn} · ${ev.timeEn}`}
                  </span>
                  <h3 className="text-xl font-bold mt-1">
                    {lang === 'gu' ? ev.nameGu : ev.nameEn}
                  </h3>
                  <p className="text-sm opacity-90 mt-1">
                    {lang === 'gu' ? ev.descriptionGu : ev.descriptionEn}
                  </p>
                  {ev.venue && <p className="text-xs opacity-75 mt-2">📍 {ev.venue}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gallery */}
      {config.photos?.length > 0 && (
        <section className="py-12 px-4 max-w-4xl mx-auto text-center">
          <h2 style={{ color: theme.primary }} className="text-3xl font-serif font-bold">
            {lang === 'gu' ? 'અમારી જોડી' : 'Together'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-6 mt-8">
            {config.photos.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setLightboxSrc(url)}
                className="rounded-2xl overflow-hidden shadow-lg border-4 border-white bg-white cursor-zoom-in"
              >
                <img src={url} alt={`Couple ${i + 1}`} className="w-full aspect-square object-cover object-top" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Venue & Contact */}
      <section className="py-12 px-4 text-center max-w-2xl mx-auto pb-24">
        <h2 style={{ color: theme.primary }} className="text-2xl font-serif font-bold">
          {lang === 'gu' ? 'શુભ સ્થળ અને સંપર્ક' : 'Venue & Contact'}
        </h2>
        <p className="mt-2 text-base">{lang === 'gu' ? config.venueNameGu : config.venueNameEn}</p>
        {config.mapUrl && (
          <a
            href={config.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ background: theme.primary, color: theme.accent }}
            className="inline-block mt-4 px-6 py-2.5 rounded-full text-sm font-semibold"
          >
            📍 {lang === 'gu' ? 'Google Maps માં ખોલો' : 'Open in Google Maps'}
          </a>
        )}
        {config.phones?.length > 0 && (
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {config.phones.map((p, i) => (
              <a
                key={i}
                href={`tel:+91${p}`}
                className="px-4 py-2 rounded-full border border-stone-300 bg-white text-sm font-medium"
              >
                📞 {p}
              </a>
            ))}
          </div>
        )}
        {config.hashtag && (
          <p style={{ color: theme.primary }} className="mt-8 font-serif italic text-lg">
            {config.hashtag}
          </p>
        )}
      </section>

      {/* Language Toggle */}
      <div
        style={{ background: theme.primary, borderColor: theme.accent }}
        className="fixed bottom-4 left-4 z-40 flex p-1 rounded-full border-2 shadow-lg"
      >
        {(['gu', 'en'] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            style={lang === l ? { background: '#fff', color: theme.primary } : { color: theme.accent }}
            className="px-3.5 py-1 rounded-full text-xs font-semibold transition"
          >
            {l === 'gu' ? 'ગુજરાતી' : 'English'}
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <img src={lightboxSrc} alt="Preview" className="max-h-[88vh] max-w-full rounded-xl" />
        </div>
      )}
    </div>
  );
}
