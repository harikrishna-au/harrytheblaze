import { useState, useEffect, useRef, useCallback } from "react";
import { SignedIn, SignedOut, SignInButton, useAuth } from "@clerk/clerk-react";
import OutlineButton from "@/components/OutlineButton";
import CompletionPopup from "@/components/CompletionPopup";
import FeedbackPopup from "@/components/FeedbackPopup";
import Header from "@/components/Header";
import SupportPopup from "@/components/SupportPopup";
import SEO from "@/components/SEO";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { toast } from "sonner";
import { START_TOUR_EVENT, TOUR_CLOSED_EVENT } from "@/app/GuidedTour";
import { DashboardFooter } from "@/components/dashboard/DashboardFooter";
import { ExploreHub } from "@/components/dashboard/ExploreHub";
import { TestimonialScroller } from "@/components/dashboard/TestimonialScroller";
import { CognitiveGamesPage } from "@/components/dashboard/CognitiveGamesPage";
import PaymentPopup from "@/components/PaymentPopup";
import { PromoBanner } from "@/components/PromoBanner";

import { useSearchParams, useParams, useNavigate } from "react-router-dom";
import { useInShell } from "@/app/AppShell";

const Dashboard = ({ forceGames = false }: { forceGames?: boolean }) => {
  // Inside the app shell there is no floating header to clear, so no top gap.
  const inShell = useInShell();
  const [searchParams] = useSearchParams();
  const params = useParams();
  // /games shows the games page without naming a company in the URL.
  const companyId = forceGames ? "games" : params.companyId;
  const navigate = useNavigate();

  const [showSupportPopup, setShowSupportPopup] = useState(false);
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const [showPaymentPopup, setShowPaymentPopup] = useState(false);
  const [feedbackType, setFeedbackType] = useState<"recruitment" | "platform">("recruitment");
  const { isPremium, loading: premiumLoading } = usePremiumStatus();
  const { isSignedIn } = useAuth();
  const [showTour, setShowTour] = useState(false);

  // Capture Referral Code
  useEffect(() => {
    const referralCode = searchParams.get("referral") || searchParams.get("refferal"); // Handle typo
    if (referralCode) {
      localStorage.setItem("referral_coupon", referralCode);
      localStorage.setItem("auto_open_payment", "true");
      // Optional: Clear param from URL? Maybe not needed for now.
    }
  }, [searchParams]);

  // Both the tour and the feedback survey are opened on a timer, and the effect
  // below re-runs as Clerk and the premium check settle. Each re-run used to queue
  // another copy of the same popup, so a new user could get the tour twice.
  const tourTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerFeedbackCheck = useCallback(() => {
    if (feedbackTimer.current) return;
    const hasSeenFeedback = localStorage.getItem("has_seen_feedback_v1");
    if (hasSeenFeedback || premiumLoading || !isSignedIn) return;
    feedbackTimer.current = setTimeout(() => {
      setShowFeedbackPopup(true);
      localStorage.setItem("has_seen_feedback_v1", "true");
    }, 2000);
  }, [premiumLoading, isSignedIn]);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem("has_seen_tour_v1");
    if (!hasSeenTour) {
      if (tourTimer.current) return;
      tourTimer.current = setTimeout(() => {
        if (!document.body.classList.contains("htb-tour-open")) setShowTour(true);
      }, 1000);
      // Feedback will be triggered after tour closes
      return;
    }
    // Tour already seen, safe to trigger feedback check directly
    triggerFeedbackCheck();
  }, [triggerFeedbackCheck]);

  useEffect(
    () => () => {
      if (tourTimer.current) clearTimeout(tourTimer.current);
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    [],
  );

  const handleTourClose = () => {
    setShowTour(false);
    // Trigger feedback check when tour is closed
    triggerFeedbackCheck();
  };
  // The tour lives above the routes. Opening it from here (first visit, or the Tour button) is an event,
  // and when it ends we carry on with the feedback survey as before.
  useEffect(() => {
    if (showTour) window.dispatchEvent(new CustomEvent(START_TOUR_EVENT));
  }, [showTour]);
  useEffect(() => {
    const onClosed = () => handleTourClose();
    window.addEventListener(TOUR_CLOSED_EVENT, onClosed);
    return () => window.removeEventListener(TOUR_CLOSED_EVENT, onClosed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle Auto-Open Payment (Referral Flow)
  useEffect(() => {
    const shouldAutoOpen = localStorage.getItem("auto_open_payment");
    // Waiting on the tour and the survey keeps this from opening a third overlay
    // on top of them; the flag survives until then, so the effect re-runs and
    // opens the popup once the others are dismissed.
    if (shouldAutoOpen && isSignedIn && !isPremium && !showTour && !showFeedbackPopup) {
      // Delay to let dashboard animations finish
      const timer = setTimeout(() => {
        setShowPaymentPopup(true);
        localStorage.removeItem("auto_open_payment");
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isSignedIn, isPremium, showTour, showFeedbackPopup]);

  const handleSubscribe = async () => {
    if (isPremium) {
      toast.success("You are already a Premium member!");
      return;
    }
    setShowPaymentPopup(true);
  };

  const showBanner =
    !companyId && (searchParams.get("promo") === "1" || (!isPremium && !premiumLoading));
  const companyName = companyId
    ? companyId.charAt(0).toUpperCase() + companyId.slice(1)
    : "Assessment";

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center font-sans selection:bg-secondary/20 selection:text-secondary-foreground ${companyId ? "overflow-y-auto" : "overflow-y-auto"}`}
    >
      <SEO
        title={forceGames ? "Cognitive games | you’re selected" : "Dashboard | you’re selected"}
        description="Your central hub for MNC cognitive practice. Track progress, access games, and sharpen your skills for top company assessments."
      />
      {!companyId && (searchParams.get("promo") === "1" || (!isPremium && !premiumLoading)) && (
        <div className="w-full relative z-40 mt-16">
          <PromoBanner onClaim={handleSubscribe} />
        </div>
      )}

      {!companyId && (
        <div className="w-full flex flex-col items-center z-50">
          {/* Header - Transparent/Minimal */}
          <Header onStartTour={() => setShowTour(true)} />
        </div>
      )}

      <CompletionPopup />
      <SupportPopup isOpen={showSupportPopup} onClose={() => setShowSupportPopup(false)} />
      <FeedbackPopup
        isOpen={showFeedbackPopup}
        onClose={() => setShowFeedbackPopup(false)}
        feedbackType={feedbackType}
      />
      <PaymentPopup isOpen={showPaymentPopup} onClose={() => setShowPaymentPopup(false)} />
      <div
        className={`relative z-10 flex-1 flex flex-col items-center w-full transition-[padding] duration-500 ${companyId ? `justify-start p-3 sm:p-4 ${inShell ? "pt-2" : "pt-16"}` : `p-3 sm:p-4 md:p-8 ${showBanner || inShell ? "pt-2 md:pt-4" : "pt-20 md:pt-24"}`}`}
      >
        <SignedIn>
          <div
            className={`flex flex-col items-center w-full max-w-[1280px] flex-1 ${companyId ? "justify-start" : "min-h-[60vh] justify-start"}`}
          >
            {/* Conditional Views */}
            {!companyId ? (
              // VIEW 1: Company Selection
              <ExploreHub isPremium={isPremium} accessLoading={premiumLoading} onSubscribe={handleSubscribe} />
            ) : (
              // VIEW 2: Cognitive Games
              <CognitiveGamesPage isPremium={isPremium} onSubscribe={handleSubscribe} />
            )}
          </div>
        </SignedIn>

        <SignedOut>
          <div className="text-center mt-20">
            <h2 className="text-2xl font-semibold mb-4 text-foreground">
              Please sign in to continue
            </h2>
            <SignInButton mode="modal">
              <OutlineButton variant="large">SIGN IN</OutlineButton>
            </SignInButton>
          </div>
        </SignedOut>
      </div>

      {!companyId && <TestimonialScroller />}

      {!companyId && (
        <DashboardFooter
          onFeedbackClick={() => {
            setFeedbackType("platform");
            setShowFeedbackPopup(true);
          }}
          onSupportClick={() => setShowSupportPopup(true)}
        />
      )}
    </div>
  );
};

export default Dashboard;
