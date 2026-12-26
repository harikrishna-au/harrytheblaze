// pricing: the passes the site sells, with their current prices. Public, no sign-in.
// The site switches its checkout to passes only when this function answers, so the
// old ₹299 checkout keeps working until this and create-razorpay-order are deployed.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { passes } from "../_shared/plans.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve((req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const p = passes();
  return new Response(
    JSON.stringify({
      version: 2,
      plans: [p.drive, p.season, p.infy].map(({ id, name, price, days, coupons }) => ({ id, name, price, days, coupons })),
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } },
  );
});
