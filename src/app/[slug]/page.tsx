import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { isExpired } from '@/lib/admin';
import InvitationRenderer from '@/components/InvitationRenderer';

export const dynamic = 'force-dynamic';

export default async function CoupleSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminSupabase();

  const { data: inv } = await admin
    .from('invitations')
    .select('*')
    .eq('slug', slug.toLowerCase())
    .maybeSingle();

  if (!inv || inv.status !== 'paid') {
    notFound();
  }

  if (isExpired(inv.expires_at)) {
    return (
      <div className="min-h-screen bg-[#faf6f0] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white rounded-3xl border border-amber-900/15 p-8 shadow-md">
          <p className="text-xs uppercase tracking-widest text-[#8b1526] font-semibold">
            Celebration Concluded
          </p>
          <h1 className="text-3xl font-serif font-bold mt-3">
            {inv.groom_name} &amp; {inv.bride_name}
          </h1>
          <p className="text-sm text-stone-600 mt-3">
            This digital wedding invitation was active for 7 days following the wedding celebration on{' '}
            {inv.wedding_date} and has now archived.
          </p>
          <Link
            href="/"
            className="inline-block mt-6 px-5 py-2 rounded-full bg-[#8b1526] text-[#f7e2a8] text-xs font-semibold"
          >
            Create Your Own Invitation
          </Link>
        </div>
      </div>
    );
  }

  return (
    <InvitationRenderer
      templateId={inv.template_id}
      groomName={inv.groom_name}
      brideName={inv.bride_name}
      weddingDate={inv.wedding_date}
      config={inv.config_json}
    />
  );
}
