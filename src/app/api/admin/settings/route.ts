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
  const { data } = await admin.from('platform_settings').select('*').eq('id', 1).single();
  return NextResponse.json({ settings: data });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  const body = await req.json();
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from('platform_settings')
    .update({
      site_name: body.site_name,
      support_email: body.support_email,
      support_whatsapp: body.support_whatsapp,
      expiry_days_after_wedding: Number(body.expiry_days_after_wedding),
      storage_bucket_photos: body.storage_bucket_photos,
      storage_bucket_audio: body.storage_bucket_audio,
      max_photos_per_invite: Number(body.max_photos_per_invite),
      max_photo_mb: Number(body.max_photo_mb),
      allow_custom_audio: Boolean(body.allow_custom_audio),
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ settings: data });
}
