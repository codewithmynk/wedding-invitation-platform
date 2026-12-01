import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, invitationId } = await req.json();

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expected !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: inv } = await admin
      .from('invitations')
      .select('id, slug, template_id')
      .eq('id', invitationId)
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (!inv) {
      return NextResponse.json({ error: 'Invitation not found for order.' }, { status: 404 });
    }

    const { data: tpl } = await admin
      .from('templates')
      .select('price_inr')
      .eq('id', inv.template_id)
      .single();

    await admin
      .from('invitations')
      .update({
        status: 'paid',
        amount_paid_inr: tpl?.price_inr ?? 0,
        razorpay_payment_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', inv.id);

    return NextResponse.json({ ok: true, slug: inv.slug });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Verification failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
