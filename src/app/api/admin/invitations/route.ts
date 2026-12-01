import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';
import { isAdminEmail } from '@/lib/admin';

async function requireAdmin() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) return null;
  return user;
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  const admin = createAdminSupabase();
  const [{ data: invitations }, { data: users }, { data: buckets }] = await Promise.all([
    admin.from('invitations').select('*').order('created_at', { ascending: false }),
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin.storage.listBuckets(),
  ]);
  return NextResponse.json({ invitations: invitations || [], users: users || [], buckets: buckets || [] });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  const { id, status, expires_at } = await req.json();
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from('invitations')
    .update({ status, expires_at, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ invitation: data });
}
