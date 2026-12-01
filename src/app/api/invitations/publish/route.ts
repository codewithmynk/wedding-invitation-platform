import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminSupabase } from '@/lib/admin';

export async function POST(req: Request) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }

    const body = await req.json();
    const { invitationId, slug, templateId, groomName, brideName, weddingDate, configJson } = body;

    if (!slug || !templateId || !groomName || !brideName || !weddingDate) {
      return NextResponse.json({ error: 'Missing required couple or wedding details.' }, { status: 400 });
    }

    const cleanSlug = String(slug).toLowerCase().trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      return NextResponse.json({ error: 'Invalid URL slug format.' }, { status: 400 });
    }

    const admin = createAdminSupabase();

    const [{ data: tpl }, { data: settings }] = await Promise.all([
      admin.from('templates').select('id').eq('id', templateId).eq('is_active', true).maybeSingle(),
      admin.from('platform_settings').select('expiry_days_after_wedding').eq('id', 1).maybeSingle(),
    ]);

    if (!tpl) {
      return NextResponse.json({ error: 'Selected template is unavailable.' }, { status: 404 });
    }

    const expiryDays = settings?.expiry_days_after_wedding ?? 7;
    const wedding = new Date(`${weddingDate}T23:59:59+05:30`);
    wedding.setDate(wedding.getDate() + expiryDays);
    const expiresAt = wedding.toISOString();

    if (invitationId) {
      const { data: updated, error: updErr } = await admin
        .from('invitations')
        .update({
          slug: cleanSlug,
          template_id: tpl.id,
          groom_name: groomName,
          bride_name: brideName,
          wedding_date: weddingDate,
          expires_at: expiresAt,
          config_json: configJson,
          status: 'paid',
          amount_paid_inr: 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', invitationId)
        .eq('user_id', user.id)
        .select('id, slug')
        .single();

      if (updErr || !updated) {
        return NextResponse.json({ error: updErr?.message || 'Update failed.' }, { status: 400 });
      }
      return NextResponse.json({ invitationId: updated.id, slug: updated.slug });
    }

    const { data: inserted, error: insErr } = await admin
      .from('invitations')
      .insert({
        user_id: user.id,
        slug: cleanSlug,
        template_id: tpl.id,
        groom_name: groomName,
        bride_name: brideName,
        wedding_date: weddingDate,
        expires_at: expiresAt,
        config_json: configJson,
        status: 'paid',
        amount_paid_inr: 0,
      })
      .select('id, slug')
      .single();

    if (insErr || !inserted) {
      return NextResponse.json({ error: insErr?.message || 'Publish failed.' }, { status: 400 });
    }

    return NextResponse.json({ invitationId: inserted.id, slug: inserted.slug });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Could not publish invitation.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
