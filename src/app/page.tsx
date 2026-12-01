import Link from 'next/link';
import { createServerSupabase } from '@/lib/supabase/server';
import type { TemplateRecord } from '@/lib/types';

export const dynamic = 'force-dynamic';

const FALLBACK_TEMPLATES: TemplateRecord[] = [
  {
    id: 'velvet-royal',
    name: 'Velvet Royal',
    subtitle: 'Velvet Red & Champagne Gold',
    description: 'Carved royal palace gate, Kankotri frame, scratch countdown & Mangalik Prasango.',
    price_inr: 999,
    accent_color: '#5c1120',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'crimson-kankotri',
    name: 'Crimson Kankotri',
    subtitle: 'Crimson, White & Galgota Toran',
    description: 'Jharokha gate with hanging Galgota & Asopalav haar, split hero & vertical timeline.',
    price_inr: 1199,
    accent_color: '#8b1526',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'bridal-jharokha',
    name: 'Bridal Jharokha',
    subtitle: 'Rose-Blush Silk, Haldi & Maroon Velvet',
    description: 'Carved haveli gate with Shubh-Labh & diyas, lotus mandala seal, Haldi diya countdown & keepsake gallery.',
    price_inr: 1499,
    accent_color: '#661018',
    is_active: true,
    sort_order: 3,
  },
];

export default async function HomePage() {
  let templates = FALLBACK_TEMPLATES;
  let expiryDays = 7;

  try {
    const supabase = await createServerSupabase();
    const [{ data: tpls }, { data: settings }] = await Promise.all([
      supabase.from('templates').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('platform_settings').select('expiry_days_after_wedding').eq('id', 1).maybeSingle(),
    ]);
    if (tpls && tpls.length > 0) templates = tpls;
    if (settings?.expiry_days_after_wedding) expiryDays = settings.expiry_days_after_wedding;
  } catch {
    // Uses fallback if Supabase env is not yet configured
  }

  return (
    <div className="min-h-screen bg-[#faf6f0] text-[#261611]">
      <header className="border-b border-amber-900/10 bg-white/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="font-serif text-xl font-bold text-[#8b1526]">
            Shubh Kankotri
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/create" className="text-stone-700 hover:text-[#8b1526]">Create Invite</Link>
            <Link href="/dashboard" className="text-stone-700 hover:text-[#8b1526]">My Invites</Link>
            <Link href="/admin" className="text-stone-700 hover:text-[#8b1526]">Admin</Link>
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-full bg-[#8b1526] text-[#f7e2a8] font-semibold"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-16">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-rose-100 text-[#8b1526] text-xs font-semibold tracking-widest uppercase">
            Digital Gujarati &amp; Indian Wedding Invitations
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-serif font-bold text-[#261611] leading-tight">
            Create Your Royal Digital Kankotri in Minutes
          </h1>
          <p className="mt-4 text-stone-600 text-lg">
            Sign up for free, choose a designer template, enter your family &amp; Mangalik event details, and publish instantly at <code className="px-2 py-0.5 rounded bg-amber-100 text-[#8b1526]">oursite.com/your-couple-slug</code>.
          </p>
          <p className="mt-2 text-xs text-stone-500">
            Free Launch Access · Active until {expiryDays} days after your wedding date · Bilingual Gujarati &amp; English
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/login"
              className="px-7 py-3 rounded-full bg-[#8b1526] text-[#f7e2a8] font-semibold shadow-lg hover:opacity-95"
            >
              Sign Up / Sign In to Create
            </Link>
          </div>
        </div>

        <section className="mt-20">
          <h2 className="text-2xl font-serif font-bold text-center">Choose Your Template</h2>
          <div className="grid md:grid-cols-3 gap-8 mt-8">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-3xl bg-white border border-amber-900/15 overflow-hidden shadow-md flex flex-col"
              >
                <div
                  style={{ background: tpl.accent_color }}
                  className="h-44 flex flex-col items-center justify-center text-white p-6 text-center"
                >
                  <span className="text-xs uppercase tracking-[0.25em] text-[#f7e2a8]">
                    {tpl.subtitle}
                  </span>
                  <h3 className="text-3xl font-serif font-bold mt-2">{tpl.name}</h3>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <p className="text-stone-600 text-sm leading-relaxed">{tpl.description}</p>
                  <div className="mt-6 flex items-center justify-between pt-4 border-t border-stone-100">
                    <div>
                      <span className="text-xs text-stone-500 block">Launch offer</span>
                      <span className="text-xl font-bold text-emerald-700">Free</span>
                    </div>
                    <Link
                      href={`/create?template=${tpl.id}`}
                      className="px-5 py-2.5 rounded-full bg-[#8b1526] text-[#f7e2a8] text-sm font-semibold"
                    >
                      Use Template →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
