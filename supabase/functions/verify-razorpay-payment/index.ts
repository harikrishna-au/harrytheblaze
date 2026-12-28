
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";
import { verifyClerkToken } from "../_shared/clerk.ts";
import { normalizeCoupon } from "../_shared/coupon.ts";
import { grantInfy } from "../_shared/infy.ts";
import { grant, txnPass } from "../_shared/plans.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        // Extract and verify the Clerk JWT from the Authorization header.
        // Never trust clerk_user_id supplied in the request body.
        const authHeader = req.headers.get('Authorization') ?? '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
        const verified_clerk_user_id = token ? await verifyClerkToken(token) : null;

        if (!verified_clerk_user_id) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const { order_id, payment_id, signature, coupon_code } = await req.json();

        if (!order_id || !payment_id || !signature) {
            throw new Error("Missing required fields");
        }

        const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
        if (!secret) throw new Error("Server Misconfiguration: Secret missing");

        // Verify Signature
        // content = order_id + "|" + payment_id
        const generated_signature = await hmacSha256(order_id + "|" + payment_id, secret);

        if (generated_signature !== signature) {
            return new Response(JSON.stringify({ error: "Invalid payment signature" }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Signature is valid. Update Profile.
        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        // FAIL CLOSED: only orders we created through create-razorpay-order (which
        // enforces the premium price) may grant premium. Other Razorpay orders in the
        // same account (e.g. Connect expert-session bookings) have no row here, so a
        // valid signature for one of those must NOT upgrade the account.
        const { data: txn, error: txnError } = await supabaseAdmin
            .from('payment_transactions')
            .select('user_id, plan, created_at')
            .eq('txnid', order_id)
            .maybeSingle();
        if (txnError) throw txnError;
        if (!txn) {
            return new Response(JSON.stringify({ error: "Unknown order" }), {
                status: 404,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }
        if (txn.user_id !== verified_clerk_user_id) {
            return new Response(JSON.stringify({ error: "Order does not belong to this user" }), {
                status: 403,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        // Grant premium in the DB. This is the source of truth; the client falls
        // back to it if the Clerk metadata sync below ever fails.
        // A pass order grants that pass; a 'legacy' row (from before passes) grants lifetime.
        // A row with no valid plan grants nothing (fail closed); support can unlock by hand.
        let bought: ReturnType<typeof txnPass>;
        try {
            bought = txnPass(txn);
        } catch (e) {
            console.error('verify: refusing to grant', order_id, e);
            return new Response(JSON.stringify({ error: "We could not match this payment to a pass. Please contact support." }), {
                status: 409,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }
        // An Infy Pass opens Infosys preparation only, so the profile and Clerk are left alone.
        if (bought !== 'legacy' && bought.pass.id === 'infy') {
            const until = await grantInfy(supabaseAdmin, verified_clerk_user_id, order_id, bought.pass, bought.createdAt);
            await supabaseAdmin.from('payment_transactions').update({
                status: 'success',
                provider_reference_id: payment_id
            }).eq('txnid', order_id);
            await recordCoupon(supabaseAdmin, coupon_code, 'infy');
            return new Response(JSON.stringify({ success: true, plan: 'infy', expires_at: until }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }
        let access: { is_premium: boolean; plan_type: string; premium_expires_at: string | null } =
            { is_premium: true, plan_type: 'lifetime', premium_expires_at: null };
        if (bought !== 'legacy') {
            const { data: current, error: currentError } = await supabaseAdmin
                .from('profiles')
                .select('is_premium, plan_type, premium_expires_at')
                .eq('user_id', verified_clerk_user_id)
                .maybeSingle();
            if (currentError) throw currentError;
            access = grant(current, bought.pass, bought.createdAt);
        }
        const { error: profileError } = await supabaseAdmin.from('profiles').upsert({
            user_id: verified_clerk_user_id,
            ...access,
            updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

        if (profileError) throw profileError;

        // Log transaction first so the webhook/audit trail is right even if Clerk sync fails.
        await supabaseAdmin.from('payment_transactions').update({
            status: 'success',
            provider_reference_id: payment_id
        }).eq('txnid', order_id);

        // Sync to Clerk publicMetadata (best effort — payment is already recorded).
        // Do NOT fail the request if this errors: the user has paid and the DB says premium.
        let clerkSynced = false;
        const clerkSecret = Deno.env.get('CLERK_SECRET_KEY');
        if (clerkSecret) {
            for (let attempt = 0; attempt < 3 && !clerkSynced; attempt++) {
                try {
                    const clerkRes = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(verified_clerk_user_id)}/metadata`, {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${clerkSecret}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ public_metadata: { isPremium: true, planType: access.plan_type, premiumExpiry: access.premium_expires_at } }),
                    });
                    if (clerkRes.ok) clerkSynced = true;
                    else console.error(`Clerk metadata update failed (${clerkRes.status}): ${await clerkRes.text()}`);
                } catch (e) {
                    console.error('Clerk metadata update error', e);
                }
                if (!clerkSynced) await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
            }
        } else {
            console.error('CLERK_SECRET_KEY missing; premium granted in DB only');
        }

        await recordCoupon(supabaseAdmin, coupon_code, bought === 'legacy' ? null : bought.pass.id);

        return new Response(JSON.stringify({ success: true, clerk_synced: clerkSynced, plan: access.plan_type, expires_at: access.premium_expires_at }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });


    } catch (error: any) {
        console.error(error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

/** Counts a coupon. Always one spelling (UPPERCASE, trimmed), so reports never split one coupon in two. */
// deno-lint-ignore no-explicit-any
async function recordCoupon(db: any, raw: unknown, plan: string | null) {
    const code = normalizeCoupon(raw);
    if (!code) return;
    try {
        await db.from('coupon_usages').insert({
            coupon_code: code,
            plan, // each pass has its own codes, so uses are counted per pass
            amount: null // We default to tracking just the usage count for now
        });
    } catch (couponError) {
        console.warn("Failed to track coupon usage (ignoring to prevent payment failure):", couponError);
    }
}

async function hmacSha256(message: string, secret: string) {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const msgData = encoder.encode(message);

    const cryptoKey = await crypto.subtle.importKey(
        "raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const signed = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
    return Array.from(new Uint8Array(signed))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}
