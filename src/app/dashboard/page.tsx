import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import { isExpired } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: invitations } = await supabase
    .from('invitations')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen bg-[#faf6f0] p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/" className="text-xs font-semibold text-[#8b1526] uppercase tracking-widest">
              ← Shubh Kankotri
            </Link>
            <h1 className="text-3xl font-serif font-bold mt-2">My Wedding Invitations</h1>
            <p className="text-sm text-stone-500">{user.email}</p>
          </div>
          <Link
            href="/create"
            className="px-5 py-2.5 rounded-full bg-[#8b1526] text-[#f7e2a8] text-sm font-semibold"
          >
            + New Invitation
          </Link>
        </div>

        <div className="grid gap-4 mt-8">
          {(!invitations || invitations.length === 0) && (
            <div className="bg-white rounded-2xl p-8 text-center border border-stone-200">
              <p className="text-stone-600">You haven&apos;t created any wedding invitations yet.</p>
            </div>
          )}
          {invitations?.map((inv) => {
            const expired = isExpired(inv.expires_at);
            return (
              <div
                key={inv.id}
                className="bg-white rounded-2xl p-6 border border-amber-900/15 shadow-sm flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs uppercase font-semibold px-2.5 py-0.5 rounded-full bg-rose-100 text-[#8b1526]">
                    {expired ? 'expired' : inv.status}
                  </span>
                  <h2 className="text-xl font-serif font-bold mt-2">
                    {inv.groom_name} &amp; {inv.bride_name}
                  </h2>
                  <p className="text-sm text-stone-500">
                    Slug: <code>/{inv.slug}</code> · Wedding: {inv.wedding_date} · Expires:{' '}
                    {new Date(inv.expires_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-3">
                  {inv.status === 'paid' && !expired && (
                    <Link
                      href={`/${inv.slug}`}
                      className="px-4 py-2 rounded-full bg-[#8b1526] text-[#f7e2a8] text-xs font-semibold"
                    >
                      View Live Site →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
