import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';
import { calculateExpiresAt } from '@/lib/admin';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }

    const body = await req.json();
    const { slug, templateId, groomName, brideName, weddingDate, configJson, invitationId } = body;

    if (!slug || !templateId || !groomName || !brideName || !weddingDate) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
    }

    const admin = createAdminSupabase();

    // Always read authoritative price from DB
    const { data: tpl, error: tplErr } = await admin
      .from('templates')
      .select('id, name, price_inr, is_active')
      .eq('id', templateId)
      .single();

    if (tplErr || !tpl || !tpl.is_active) {
      return NextResponse.json({ error: 'Selected template is unavailable.' }, { status: 400 });
    }

    const { data: settings } = await admin
      .from('platform_settings')
      .select('expiry_days_after_wedding')
      .eq('id', 1)
      .single();

    const expiryDays = settings?.expiry_days_after_wedding ?? 7;
    const expiresAt = calculateExpiresAt(weddingDate, expiryDays);

    let recordId = invitationId as string | undefined;

    if (recordId) {
      const { error: updErr } = await admin
        .from('invitations')
        .update({
          template_id: tpl.id,
          groom_name: groomName,
          bride_name: brideName,
          wedding_date: weddingDate,
          expires_at: expiresAt,
          config_json: configJson,
          updated_at: new Date().toISOString(),
        })
        .eq('id', recordId)
        .eq('user_id', user.id);

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 400 });
    } else {
      const { data: inserted, error: insErr } = await admin
        .from('invitations')
        .insert({
          user_id: user.id,
          slug: slug.toLowerCase(),
          template_id: tpl.id,
          groom_name: groomName,
          bride_name: brideName,
          wedding_date: weddingDate,
          expires_at: expiresAt,
          config_json: configJson,
          status: 'draft',
        })
        .select('id')
        .single();

      if (insErr || !inserted) return NextResponse.json({ error: insErr?.message || 'Insert failed.' }, { status: 400 });
      recordId = inserted.id;
    }

    if (!recordId) {
      return NextResponse.json({ error: 'Invitation record ID missing.' }, { status: 400 });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });

    const order = await razorpay.orders.create({
      amount: tpl.price_inr * 100, // paise
      currency: 'INR',
      receipt: `inv_${recordId.slice(0, 12)}`,
      notes: { invitationId: recordId, slug, templateId: tpl.id },
    });

    await admin
      .from('invitations')
      .update({ razorpay_order_id: order.id })
      .eq('id', recordId);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      invitationId: recordId,
      priceInr: tpl.price_inr,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Order creation failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
