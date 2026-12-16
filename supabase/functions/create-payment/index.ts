
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";
import { encode as hex } from "https://deno.land/std@0.168.0/encoding/hex.ts";
import { verifyClerkToken } from "../_shared/clerk.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }
    // Retired: the site sells Drive and Season passes through create-razorpay-order. This old
    // PayU checkout sold one-time Premium and, through payu-webhook, granted access that never
    // ends, so it must not take new orders.
    if (Deno.env.get('PAYU_CHECKOUT_ENABLED') !== 'true') {
        return new Response(JSON.stringify({ error: 'This checkout has moved. Please refresh the page.' }), {
            status: 410,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    try {
        const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
        const userId = token ? await verifyClerkToken(token) : null;
        if (!userId) return new Response(JSON.stringify({ error: 'Please sign in again.' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

        const { amount, productinfo, firstname, email, phone } = await req.json();
        const allowedPrices = (Deno.env.get('PREMIUM_BASE_PRICES') ?? '99,299')
            .split(',').map((value) => Number(value.trim()));
        if (!Number.isInteger(amount) || !allowedPrices.includes(amount)) throw new Error('Invalid price');

        // PayU Credentials
        const key = Deno.env.get('PAYU_MERCHANT_KEY');
        const salt = Deno.env.get('PAYU_MERCHANT_SALT');
        if (!key || !salt) throw new Error('Payment service unavailable');

        const txnid = crypto.randomUUID().replace(/-/g, '').substring(0, 20); // PayU likes short txnids
        const udf1 = userId;

        // Hash Sequence: key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt
        const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}||||||||||${salt}`;

        const encoder = new TextEncoder();
        const data = encoder.encode(hashString);
        const hashBuffer = await crypto.subtle.digest("SHA-512", data);
        const hash = new TextDecoder().decode(hex(new Uint8Array(hashBuffer)));

        // A payment must have a durable transaction tied to the signed-in user.
        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        const { error: transactionError } = await supabaseAdmin.from('payment_transactions').insert({
            user_id: userId,
            txnid: txnid,
            amount: amount,
            status: 'pending'
        });
        if (transactionError) throw transactionError;

        return new Response(
            JSON.stringify({
                key,
                txnid,
                amount,
                productinfo,
                firstname,
                email,
                phone,
                udf1,
                hash,
                surl: `${Deno.env.get('SUPABASE_URL')}/functions/v1/payu-webhook`,
                furl: `${Deno.env.get('SUPABASE_URL')}/functions/v1/payu-webhook`,
                action: 'https://secure.payu.in/_payment' // or test.payu.in
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );

    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
        );
    }
});
