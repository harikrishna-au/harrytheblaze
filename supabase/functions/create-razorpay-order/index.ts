
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Razorpay from "npm:razorpay@2.9.2";
import { verifyClerkToken } from "../_shared/clerk.ts";
import { isPassId, passes, quote } from "../_shared/plans.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        // Require a verified Clerk session. The user id is never taken from the body.
        const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
        const userId = token ? await verifyClerkToken(token) : null;
        if (!userId) {
            return new Response(JSON.stringify({ error: 'Please sign in again to continue.' }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }
        const { amount: requested, coupon_code, plan } = await req.json();
        const code = typeof coupon_code === 'string' ? coupon_code.trim().toUpperCase() : '';

        // ── Server-side price enforcement ─────────────────────────────────────
        // Never trust the client's amount.
        let amount: number;
        let couponUsed: string | null = null;
        if (plan !== undefined) {
            // Passes: the price comes from _shared/plans.ts. Coupons only lower the Drive Pass.
            if (!isPassId(plan)) throw new Error('Unknown plan. Please refresh the page and try again.');
            const pass = passes()[plan];
            if (code && !pass.coupons) throw new Error('Coupons apply to the Drive Pass only.');
            const q = quote(pass, code);
            if (code && !q.coupon) throw new Error('This coupon is not valid.');
            amount = q.amount;
            couponUsed = q.coupon;
            if (requested !== undefined && requested !== amount) {
                throw new Error('The price has changed. Please refresh the page and try again.');
            }
        } else {
            // Old checkout (pages loaded before passes went live): the amount must equal either
            // the price of a valid coupon or one of PREMIUM_BASE_PRICES (default 99,299).
            amount = requested;
            if (!Number.isInteger(amount) || amount <= 0) throw new Error('Invalid amount');
            const basePrices = (Deno.env.get('PREMIUM_BASE_PRICES') ?? '99,299')
                .split(',').map((n) => Number(n.trim())).filter((n) => n > 0);
            let couponPrice: number | null = null;
            if (code) {
                const codes: Record<string, number> = JSON.parse(Deno.env.get('COUPON_CODES_JSON') ?? '{}');
                const price = codes[code];
                if (typeof price === 'number' && price > 0) couponPrice = price;
            }
            if (amount !== couponPrice && !basePrices.includes(amount)) {
                throw new Error('Invalid price. Please refresh the page and try again.');
            }
            if (couponPrice !== null) couponUsed = code;
        }

        const razorpay = new Razorpay({
            key_id: Deno.env.get('RAZORPAY_KEY_ID'),
            key_secret: Deno.env.get('RAZORPAY_KEY_SECRET'),
        });

        const options = {
            amount: amount * 100, // Razorpay works in subunits (paise)
            currency: "INR",
            receipt: `rcpt_${Date.now()}_${userId.slice(0, 5)}`,
            notes: {
                user_id: userId,
                ...(plan !== undefined ? { plan } : {}),
                ...(couponUsed ? { coupon_code: couponUsed } : {})
            }
        };

        const order = await razorpay.orders.create(options);

        // Log transaction
        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        const { error: txnError } = await supabaseAdmin.from('payment_transactions').insert({
            user_id: userId,
            txnid: order.id, // Storing Razorpay Order ID as txnid
            amount: amount,
            status: 'created',
            provider_reference_id: order.id,
            raw_response: order
        });
        // The webhook/verify steps look the buyer up by this row, so don't swallow a failure.
        // verify/webhook only honour orders that have this row, so don't hand out an order without it.
        if (txnError) {
            console.error('Failed to record payment_transactions row', order.id, txnError);
            throw new Error('Could not start payment. Please try again.');
        }

        return new Response(
            JSON.stringify(order),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );

    } catch (error: any) {
        console.error(error);
        return new Response(
            JSON.stringify({ error: error.message }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
        );
    }
});
