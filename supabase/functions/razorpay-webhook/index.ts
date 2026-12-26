
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";
import { LATE_STATUSES, recoverLatePayment } from "../_shared/late-payment.ts";
import { fulfilSePurchase } from "../_shared/se-premium.ts";
import { grantInfy } from "../_shared/infy.ts";
import { grant, txnPass } from "../_shared/plans.ts";

function escapeHtml(value: string) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

async function sendConnectEmail(to: string, subject: string, text: string) {
    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) return;
    const from = Deno.env.get('FROM_EMAIL') ?? 'onboarding@resend.dev';
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            from,
            to: [to],
            subject,
            html: `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#44403c"><h2 style="color:#1c1917">you’re selected · Connect 1:1</h2><p style="line-height:1.7">${escapeHtml(text)}</p><p style="color:#78716c;font-size:12px">The Connect team will confirm the schedule and email the meeting link to both participants.</p></div>`,
        }),
    });
    if (!response.ok) console.error('[razorpay-webhook] Connect email failed:', await response.text());
}

serve(async (req: Request) => {
    try {
        const signature = req.headers.get("x-razorpay-signature");
        if (!signature) {
            return new Response("No signature found", { status: 400 });
        }

        // Use RAZORPAY_WEBHOOK_SECRET if set, fall back to key secret
        const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? Deno.env.get('RAZORPAY_KEY_SECRET');
        if (!secret) throw new Error("Razorpay webhook secret not configured");

        // Read raw body for signature verification
        const rawBody = await req.text();

        // Verify Signature: HMAC-SHA256(rawBody, secret)
        const encoder = new TextEncoder();
        const cryptoKey = await crypto.subtle.importKey(
            "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
        );
        const signed = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(rawBody));
        const calculatedSignature = Array.from(new Uint8Array(signed))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');

        if (calculatedSignature !== signature) {
            console.error("Invalid Signature", { calculatedSignature, signature });
            return new Response("Invalid Signature", { status: 403 });
        }

        const payload = JSON.parse(rawBody);
        const event: string = payload.event;

        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        const clerkSecret = Deno.env.get('CLERK_SECRET_KEY');

        // ── One-time payment captured (legacy flow) ──────────────────────────
        if (event === 'payment.captured') {
            const payment = payload.payload.payment.entity;
            const orderId = payment.order_id;
            const userId = payment.notes?.user_id;
            const email = payment.email;
            // ── Infosys SE pack ───────────────────────────────────────────
            // Routed by OUR record of the order, not by notes on the payment, and
            // before any other branch: the lifetime-Premium fallback further down
            // would otherwise treat any known order as a Premium purchase.
            if (orderId) {
                const { data: sePurchase, error: seLookupError } = await supabaseAdmin
                    .from('se_purchases')
                    .select('order_id')
                    .eq('order_id', orderId)
                    .maybeSingle();
                // 42P01 = table does not exist yet (migration not run): treat as "not an SE order"
                // so ordinary Premium and Connect payments are never blocked by this lookup.
                if (seLookupError && seLookupError.code !== '42P01') throw seLookupError;
                if (sePurchase) {
                    const result = await fulfilSePurchase(supabaseAdmin, {
                        orderId,
                        paymentId: payment.id,
                        paidAmountPaise: payment.amount,
                    });
                    // Throw if the PDF email has not gone out yet so Razorpay retries the webhook.
                    if (!result.emailed) throw new Error(`SE pack email not sent yet for order ${orderId}`);
                    return new Response(JSON.stringify({ received: true }), {
                        headers: { "Content-Type": "application/json" }
                    });
                }
            }

            let bookingId = payment.notes?.booking_id;
            let paymentType = payment.notes?.type;

            // Razorpay does not consistently copy order notes onto every
            // payment payload, so resolve the signed order when needed.
            if ((!bookingId || !paymentType) && orderId) {
                const keyId = Deno.env.get('RAZORPAY_KEY_ID');
                const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
                if (keyId && keySecret) {
                    const orderResponse = await fetch(`https://api.razorpay.com/v1/orders/${orderId}`, {
                        headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
                    });
                    if (orderResponse.ok) {
                        const order = await orderResponse.json();
                        bookingId = bookingId ?? order.notes?.booking_id;
                        paymentType = paymentType ?? order.notes?.type;
                    }
                }
            }

            // Connect payment recovery: this path is authoritative when the
            // student's browser closes before client verification completes.
            if (paymentType === 'expert_session' && bookingId) {
                const { data: booking, error: bookingError } = await supabaseAdmin
                    .from('bookings')
                    .select('id, status, expert_id, end_time, payment_amount, razorpay_order_id, user_name, user_email, date, start_time, experts(name, email)')
                    .eq('id', bookingId)
                    .single();

                if (bookingError || !booking) {
                    throw bookingError ?? new Error(`Connect booking ${bookingId} not found`);
                }
                if (booking.razorpay_order_id !== orderId) {
                    throw new Error(`Connect order mismatch for booking ${bookingId}`);
                }
                if (booking.payment_amount && payment.amount !== booking.payment_amount * 100) {
                    throw new Error(`Connect payment amount mismatch for booking ${bookingId}`);
                }

                let justPaid = false;
                if (booking.status === 'payment_pending') {
                    const verifiedAt = new Date().toISOString();
                    const { error: updateError } = await supabaseAdmin
                        .from('bookings')
                        .update({
                            status: 'paid',
                            razorpay_payment_id: payment.id,
                            payment_verified_at: verifiedAt,
                            payment_failure_reason: null,
                        })
                        .eq('id', bookingId)
                        .eq('status', 'payment_pending');
                    if (updateError) throw updateError;

                    await supabaseAdmin.from('booking_events').insert({
                        booking_id: bookingId,
                        event_type: 'payment_verified',
                        from_status: 'payment_pending',
                        to_status: 'paid',
                        details: { razorpay_order_id: orderId, razorpay_payment_id: payment.id, source: 'webhook' },
                    });
                    justPaid = true;
                } else if (LATE_STATUSES.includes(booking.status)) {
                    const outcome = await recoverLatePayment(supabaseAdmin, booking as never, {
                        razorpay_order_id: orderId,
                        razorpay_payment_id: payment.id,
                        source: 'webhook',
                    });
                    if (outcome === 'paid') {
                        justPaid = true;
                    } else {
                        const adminEmail = Deno.env.get('CONNECT_ADMIN_EMAIL');
                        if (adminEmail) {
                            await sendConnectEmail(
                                adminEmail,
                                `REFUND NEEDED — late Connect payment from ${booking.user_name ?? 'a student'}`,
                                `Payment ${payment.id} (order ${orderId}) arrived after the checkout hold expired and the slot (${booking.date}, ${String(booking.start_time).slice(0, 5)} IST) is no longer free. Please refund it in Razorpay and mark the booking refunded in Connect Ops.`,
                            );
                        }
                    }
                }

                if (justPaid) {

                    const expert = booking.experts as { name: string; email: string | null } | null;
                    const schedule = `${booking.date}, ${String(booking.start_time).slice(0, 5)} IST`;
                    const notifications = [
                        booking.user_email
                            ? sendConnectEmail(
                                booking.user_email,
                                `Payment received — Connect 1:1 with ${expert?.name ?? 'your expert'}`,
                                `Hi ${booking.user_name ?? 'there'}, your payment is verified for the session with ${expert?.name ?? 'your expert'} on ${schedule}.`,
                            )
                            : Promise.resolve(),
                        expert?.email
                            ? sendConnectEmail(
                                expert.email,
                                `New paid Connect request — ${booking.user_name ?? 'Student'}`,
                                `${booking.user_name ?? 'A student'} has paid for a session with you on ${schedule}.`,
                            )
                            : Promise.resolve(),
                    ];
                    const adminEmail = Deno.env.get('CONNECT_ADMIN_EMAIL');
                    if (adminEmail) {
                        notifications.push(sendConnectEmail(
                            adminEmail,
                            `Connect action needed — ${booking.user_name ?? 'Student'}`,
                            `A paid booking for ${booking.user_name ?? 'a student'} with ${expert?.name ?? 'an expert'} on ${schedule} needs review in Connect Ops.`,
                        ));
                    }
                    await Promise.allSettled(notifications);
                }

                return new Response(JSON.stringify({ received: true }), {
                    headers: { "Content-Type": "application/json" }
                });
            }

            // ── Lifetime premium purchase ─────────────────────────────────
            // Resolve the buyer from the order we created (payment_transactions),
            // not from payment.notes — Razorpay doesn't always copy order notes
            // onto the payment entity, which used to leave paid users un-upgraded.
            let premiumUserId: string | undefined = undefined;
            let isLifetimeOrder = false;
            let bought: ReturnType<typeof txnPass> | null = null;
            let refused = false;
            if (orderId) {
                const { data: txn } = await supabaseAdmin
                    .from('payment_transactions')
                    .select('user_id, plan, created_at')
                    .eq('txnid', orderId)
                    .maybeSingle();
                if (txn?.user_id) {
                    premiumUserId = txn.user_id;
                    isLifetimeOrder = true;
                    // A pass order grants that pass; a 'legacy' row (from before passes) grants
                    // lifetime. No valid plan: grant nothing (fail closed), support can unlock.
                    try {
                        bought = txnPass(txn);
                    } catch (e) {
                        console.error('payment.captured: refusing to grant', orderId, e);
                        refused = true;
                    }
                }
            }
            // Fail closed, like verify-razorpay-payment: only orders we created (a payment_transactions
            // row) grant access. payment.notes.user_id alone is not trusted.
            if (!premiumUserId && userId) {
                console.error('payment.captured: no payment row for order, not granting', orderId, payment.id);
            }

            if (orderId) {
                await supabaseAdmin.from('payment_transactions').update({
                    status: 'success',
                    provider_reference_id: payment.id,
                    raw_response: payment
                }).eq('txnid', orderId);
            }

            if (premiumUserId && orderId && bought && bought !== 'legacy' && bought.pass.id === 'infy') {
                // Infosys preparation only: the profile and Clerk, which open the whole site, are left alone.
                // It throws when it cannot save, so Razorpay sends the webhook again.
                await grantInfy(supabaseAdmin, premiumUserId, orderId, bought.pass, bought.createdAt);
            } else if (premiumUserId && !refused) {
                const profile: Record<string, unknown> = {
                    user_id: premiumUserId,
                    is_premium: true,
                    updated_at: new Date().toISOString()
                };
                if (email) profile.email = email;
                if (bought && bought !== 'legacy') {
                    const { data: current, error: currentError } = await supabaseAdmin
                        .from('profiles')
                        .select('is_premium, plan_type, premium_expires_at')
                        .eq('user_id', premiumUserId)
                        .maybeSingle();
                    if (currentError) throw currentError;
                    Object.assign(profile, grant(current, bought.pass, bought.createdAt));
                } else if (isLifetimeOrder) {
                    profile.plan_type = 'lifetime';
                    profile.premium_expires_at = null;
                }
                const { error: profileError } = await supabaseAdmin
                    .from('profiles')
                    .upsert(profile, { onConflict: 'user_id' });
                // Throw so Razorpay retries the webhook instead of dropping the payment.
                if (profileError) throw profileError;

                if (isLifetimeOrder && clerkSecret) {
                    const clerkRes = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(premiumUserId)}/metadata`, {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${clerkSecret}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ public_metadata: { isPremium: true, planType: profile.plan_type ?? 'lifetime', premiumExpiry: profile.premium_expires_at ?? null } }),
                    });
                    if (!clerkRes.ok) {
                        // Throw → Razorpay retries; the DB is already updated so the client fallback works meanwhile.
                        throw new Error(`Clerk metadata update failed (${clerkRes.status}): ${await clerkRes.text()}`);
                    }
                }
            } else {
                console.error('payment.captured: no granted access for order', orderId, payment.id);
            }
        }

        // ── Subscription renewal (monthly users auto-renew) ───────────────────
        else if (event === 'subscription.charged') {
            const subscription = payload.payload?.subscription?.entity;
            const clerkUserId: string = subscription?.notes?.clerk_user_id;
            // current_end is Unix timestamp of when the current paid period ends
            const currentEnd: number = subscription?.current_end;

            if (!clerkUserId) {
                console.error('subscription.charged: no clerk_user_id in subscription notes');
                return new Response(JSON.stringify({ received: true }), {
                    headers: { "Content-Type": "application/json" }
                });
            }

            const newExpiry = currentEnd
                ? new Date(currentEnd * 1000).toISOString()
                : (() => { const d = new Date(); d.setDate(d.getDate() + 31); return d.toISOString(); })();

            // Subscription lifecycle: active ⇄ halted, either → cancelled (terminal).
            // A charge is real money, so always extend the paid period, but a late or
            // retried "charged" webhook must not re-activate a cancelled subscription.
            const { data: current } = await supabaseAdmin
                .from('profiles')
                .select('subscription_status, premium_expires_at')
                .eq('subscription_id', subscription.id)
                .maybeSingle();
            const renewal: Record<string, unknown> = {
                is_premium: true,
                updated_at: new Date().toISOString(),
            };
            // Never shorten an expiry a newer charge already set (webhooks can arrive out of order).
            if (!current?.premium_expires_at || Date.parse(current.premium_expires_at) < Date.parse(newExpiry)) {
                renewal.premium_expires_at = newExpiry;
            }
            if (current?.subscription_status !== 'cancelled') renewal.subscription_status = 'active';
            const { error: renewError } = await supabaseAdmin
                .from('profiles')
                .update(renewal)
                .eq('subscription_id', subscription.id);
            // Throw so Razorpay retries instead of dropping a paid renewal.
            if (renewError) throw renewError;

            if (clerkSecret) {
                await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkUserId)}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${clerkSecret}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        public_metadata: {
                            isPremium: true,
                            planType: 'monthly',
                            premiumExpiry: newExpiry,
                        },
                    }),
                }).catch(e => console.error('Clerk update failed on renewal:', e));
            }

            console.log(`subscription.charged: extended premium for ${clerkUserId} until ${newExpiry}`);
        }

        // ── Subscription cancelled (user or admin) ────────────────────────────
        else if (event === 'subscription.cancelled') {
            const subscription = payload.payload?.subscription?.entity;
            if (subscription?.id) {
                await supabaseAdmin.from('profiles').update({
                    subscription_status: 'cancelled',
                    updated_at: new Date().toISOString(),
                }).eq('subscription_id', subscription.id);
            }
            console.log(`subscription.cancelled: ${subscription?.id}`);
        }

        // ── Subscription halted (payment failures exhausted) ──────────────────
        else if (event === 'subscription.halted') {
            const subscription = payload.payload?.subscription?.entity;
            if (subscription?.id) {
                // Halted only follows active: a late "halted" must not overwrite a cancellation.
                await supabaseAdmin.from('profiles').update({
                    subscription_status: 'halted',
                    updated_at: new Date().toISOString(),
                }).eq('subscription_id', subscription.id)
                  .or('subscription_status.is.null,subscription_status.neq.cancelled');
            }
            console.log(`subscription.halted: ${subscription?.id}`);
        }

        return new Response(JSON.stringify({ received: true }), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (e: any) {
        console.error(e);
        return new Response(JSON.stringify({ error: e.message }), { status: 400 });
    }
});
