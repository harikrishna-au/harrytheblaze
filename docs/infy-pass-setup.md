# Infy Pass: going live

Do these in order. The site shows the Infy Pass only once `pricing` sells it, so nothing appears early.

1. Database: run `supabase/migrations/20261226090000_infy_pass.sql`.
2. Functions, together: `supabase functions deploy create-razorpay-order verify-razorpay-payment razorpay-webhook validate-coupon se-premium-content admin-coupons verify-se-premium-payment create-se-premium-order`
3. Site: merge and let it deploy.
4. Functions, last: `supabase functions deploy pricing`. This is the switch that puts it on sale.

The price is ₹199. Change it with the `INFY_PASS_PRICE` secret (whole rupees). Coupon codes are in `/admin` → Payments.
