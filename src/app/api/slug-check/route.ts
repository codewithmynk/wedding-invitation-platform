import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

const RESERVED = new Set(['admin', 'login', 'create', 'dashboard', 'api', 'templates', 'privacy', 'terms']);

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get('slug') || '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw) || raw.length < 3) {
    return NextResponse.json({ available: false, reason: 'Use at least 3 lowercase letters, numbers, or hyphens.' });
  }
  if (RESERVED.has(raw)) {
    return NextResponse.json({ available: false, reason: 'This URL is reserved.' });
  }
  const admin = createAdminSupabase();
  const { data } = await admin.from('invitations').select('id').eq('slug', raw).maybeSingle();
  return NextResponse.json({ available: !data, reason: data ? 'Already taken by another couple.' : null });
}
