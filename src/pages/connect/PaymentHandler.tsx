import React, { useState } from "react";
import { Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuth } from "@clerk/clerk-react";
import { Expert } from "./ExpertCard";
import { TimeSlot } from "./TimeSlotPicker";
import { BookingFormData } from "./BookingForm";
import { trackMetaInitiateCheckout, trackMetaPurchase } from "@/lib/meta-pixel";
import { track } from "@/lib/analytics";

interface PaymentHandlerProps {
  expert: Expert;
  date: Date;
  slot: TimeSlot;
  formData: BookingFormData;
  onSuccess: () => void;
  onError: () => void;
}

const loadRazorpay = (): Promise<boolean> =>
  new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PaymentHandler = ({
  expert,
  date,
  slot,
  formData,
  onSuccess,
  onError,
}: PaymentHandlerProps) => {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);

  const platformFee = Math.round(expert.price_inr * 0.1);
  const totalAmount = expert.price_inr + platformFee;

  const handlePayment = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast.error("Please fill in all fields before proceeding");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      const clerkToken = await getToken();
      if (!clerkToken) throw new Error("Please sign in again before booking");

      const loaded = await loadRazorpay();
      if (!loaded) {
        toast.error("Payment SDK failed to load. Check your internet connection.");
        setLoading(false);
        return;
      }

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-booking-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${clerkToken}`,
          },
          body: JSON.stringify({
            booking_data: {
              expert_id: expert.id,
              user_name: formData.name,
              user_email: formData.email,
              message: formData.message,
              date: format(date, "yyyy-MM-dd"),
              start_time: `${slot.start}:00`,
              end_time: `${slot.end}:00`,
            },
          }),
        },
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create order");
      }
      const order = await res.json();
      const bookingId: string = order.booking_id;
      if (!bookingId) throw new Error("Booking reservation was not created");

      trackMetaInitiateCheckout({
        value: totalAmount,
        contentName: `Connect 1:1, ${expert.name}`,
      });

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount.toString(),
        currency: order.currency,
        name: "you’re selected",
        description: `20-min session with ${expert.name}`,
        order_id: order.id,
        prefill: { name: formData.name, email: formData.email },
        notes: {
          expert_id: expert.id,
          booking_date: format(date, "yyyy-MM-dd"),
          start_time: slot.start,
        },
        theme: { color: "#1c1917" },
        handler: async (response: any) => {
          const orderId: string = response.razorpay_order_id;
          try {
            // Clerk session tokens expire after ~60s. The student may spend longer
            // than that inside the UPI app, so never reuse the token from checkout start.
            const verifyToken = (await getToken()) ?? clerkToken;
            const verifyRes = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-booking-payment`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${verifyToken}`,
                },
                body: JSON.stringify({
                  booking_id: bookingId,
                  razorpay_order_id: orderId,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              },
            );

            if (verifyRes.ok) {
              await verifyRes.json();
              track("connect_booking_paid", { expert_id: expert.id, amount: totalAmount });
              trackMetaPurchase({
                value: totalAmount,
                contentName: `Connect 1:1, ${expert.name}`,
                contentIds: [expert.id],
                eventID: response.razorpay_payment_id,
              });
              setLoading(false);
              onSuccess();
            } else {
              const errData = await verifyRes.json().catch(() => ({}));
              const reason = (errData as any).error || "Booking creation failed after payment.";
              toast.error(reason, {
                description: `Your payment was captured. If your booking doesn't appear in "My Bookings" within 5 minutes, contact support with Order ID: ${orderId}`,
                duration: 12000,
              });
              setLoading(false);
              onError();
            }
          } catch (err: unknown) {
            console.error("[PaymentHandler] Verification error:", err);
            toast.error("Verification failed, your payment may have been captured.", {
              description: `Contact support with Order ID: ${orderId}`,
              duration: 12000,
            });
            setLoading(false);
            onError();
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      };

      const rzp = new (window as any).Razorpay(options);
      track("connect_payment_started", { expert_id: expert.id, amount: totalAmount });
      rzp.open();
    } catch (err: any) {
      track("connect_order_failed", {
        expert_id: expert.id,
        reason: String(err?.message ?? "unknown").slice(0, 60),
      });
      toast.error(err.message || "Payment failed. Please try again.");
      setLoading(false);
      onError();
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="bg-stone-50 border border-stone-100 rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Session with</span>
          <span className="text-stone-800 font-semibold">{expert.name}</span>
        </div>
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Date</span>
          <span className="text-stone-700">{format(date, "EEE, MMM d")}</span>
        </div>
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Time</span>
          <span className="text-stone-700">
            {slot.start} – {slot.end}
          </span>
        </div>
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Duration</span>
          <span className="text-stone-700">20 minutes</span>
        </div>
        <div className="h-px bg-stone-100" />
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Session fee</span>
          <span className="text-stone-700">₹{expert.price_inr}</span>
        </div>
        <div className="flex justify-between items-center text-sm font-['Inter']">
          <span className="text-stone-500">Platform fee (10%)</span>
          <span className="text-stone-700">₹{platformFee}</span>
        </div>
        <div className="h-px bg-stone-200" />
        <div className="flex justify-between items-center font-['Inter']">
          <span className="text-stone-700 font-semibold text-sm">Total</span>
          <span className="text-stone-900 font-bold text-xl">₹{totalAmount}</span>
        </div>
      </div>

      <button
        onClick={handlePayment}
        disabled={loading}
        className="w-full py-3.5 bg-stone-900 text-white rounded-xl text-sm font-medium font-['Inter'] hover:bg-stone-700 active:scale-95 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing...
          </>
        ) : (
          `Pay ₹${totalAmount} & Confirm Booking`
        )}
      </button>

      <div className="flex items-center justify-center gap-1.5 text-xs text-stone-400 font-['Inter']">
        <Shield className="w-3 h-3" />
        <span>Secure payment via Razorpay</span>
      </div>
    </div>
  );
};

export default PaymentHandler;
