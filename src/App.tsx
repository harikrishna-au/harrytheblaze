import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { ClerkProvider } from "@clerk/clerk-react";
import Home from "./pages/Home";
import Guidelines from "./pages/Guidelines";
import FindMin from "./pages/findmin";

import BalloonMathGame from "./pages/BalloonMath";
import HiddenMaze from "./pages/HiddenMaze";
import PlacementPage from "./pages/PlacementPage";
import { Jobs } from "@/study/pages/Jobs";
import { CommunicationRounds } from "./pages/communication-rounds";
import { CommunicationRoundsP2 } from "./pages/communication-rounds-p2";
import { CommunicationRoundsCapgemini } from "./pages/communication-rounds-capgemini";
import TermsOfService from "./pages/TermsOfService";
import RefundPolicy from "./pages/RefundPolicy";
import AboutUs from "./pages/AboutUs";
import PremiumRoute from "@/components/PremiumRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import BuntyStatus from "@/components/BuntyStatus";
import OfflineNotice from "@/components/OfflineNotice";
import {
  BrandMigrationGate,
  BrandMigratedNotice,
  isLegacyBrandHost,
} from "@/components/BrandMigration";
import ConnectPage from "./pages/ConnectPage";
import PlacedGuruPage from "./pages/PlacedGuruPage";
import Campaign from "./pages/Campaign";
import StartPage from "./pages/StartPage";
import GoogleOAuthCallback from "./pages/GoogleOAuthCallback";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import BlogWrite from "./pages/BlogWrite";
import BlogMyPosts from "./pages/BlogMyPosts";
import BlogAdmin from "./pages/BlogAdmin";
import TryInterview from "./pages/try/TryInterview";
import TryCommunication from "./pages/try/TryCommunication";
import CoachesPage from "./pages/coaches/CoachesPage";
import CoachPage from "./pages/coaches/CoachPage";
import PathPage from "./app/PathPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import ConsentBanner from "@/components/ConsentBanner";
import HackWithInfyLanding from "./pages/hackwithinfy/HackWithInfyLanding";
import HackWithInfySyllabus from "./pages/hackwithinfy/HackWithInfySyllabus";
import HackWithInfyResources from "./pages/hackwithinfy/HackWithInfyResources";
import HackWithInfyTips from "./pages/hackwithinfy/HackWithInfyTips";
import HackWithInfyPreviousYears from "./pages/hackwithinfy/HackWithInfyPreviousYears";
import ForgePage from "./pages/ForgePage";
import ForgeProfilePage from "./pages/ForgeProfilePage";
import InfosysSEPage from "./pages/infosys-se/InfosysSEPage";
import InfosysSEMock from "./pages/infosys-se/InfosysSEMock";
import InfosysSPDSEPage from "./pages/infosys-sp-dse/InfosysSPDSEPage";
import { Frame, Loading, RequireUser } from "@/study/ui";
import { StudyLive } from "@/study/live";
import { useStudy } from "@/study/store";
import { Login, Signup } from "@/study/pages/Auth";
import { Today } from "@/study/pages/Home";
import { NotFound, Profile, Setup } from "@/study/pages/Account";
import { PracticeList, PracticeSkill } from "@/study/pages/Practice";
import { Mistakes, Progress } from "@/study/pages/Progress";
import { MistakesRunner, Runner } from "@/study/pages/Runner";
import { Check } from "@/study/pages/Check";
import { CodingQuestions } from "@/study/pages/Coding";
import { Plan } from "@/study/pages/Plan";
import { CompanyList, CompanyPage } from "@/study/pages/Companies";
import { FullPreview } from "@/study/pages/Full";
import { FeedbackPage } from "@/study/pages/Feedback";
import { Playbook } from "@/study/pages/Playbook";
import { Pass, PassDone } from "@/study/pages/Pass";
import { AiPractice, CommunicationHub, Games, InterviewHub } from "@/study/pages/Hubs";
import { More } from "@/study/pages/More";
import PrivateRoute from "@/components/PrivateRoute";
import ScenarioInterviewGate from "@/components/ScenarioInterviewGate";
import GeoSudo from "./pages/GeoSudo";
import GridChallenge from "./pages/GridChallenge";
import MotionChallenge from "./pages/MotionChallenge";
import BallPathGame from "./pages/games/BallPathGame";
import AttentionPatternGame from "./pages/games/AttentionPatternGame";
import StatementReasoningGame from "./pages/games/StatementReasoningGame";
import SwitchChallenge from "./pages/SwitchChallenge";
import DigitChallenge from "./pages/DigitChallenge";
import BARTGame from "./pages/BARTGame";
import SwithChallenge from "./pages/SwithChallenge";
import InductiveChallenge from "./pages/InductiveChallenge";
import DualTaskChallenge from "./pages/DualTaskChallenge";

import { lazy, Suspense, useState } from "react";
import BuntyClip from "@/components/BuntyClip";
const AccentureGamesPage = lazy(() => import("@/pages/AccentureGamesPage"));
const ArenaLayout = lazy(() => import("@/arena/ArenaLayout"));
const ArenaStage = lazy(() => import("@/arena/ArenaStage"));
const ArenaSessionFrame = lazy(() => import("@/arena/SessionFrame"));
const ArenaHome = lazy(() => import("@/arena/pages/ArenaHome"));
const ArenaMatchmaking = lazy(() => import("@/arena/pages/Matchmaking"));
const ArenaSession = lazy(() => import("@/arena/pages/CodingSession"));
const ArenaResults = lazy(() => import("@/arena/pages/SessionResults"));
const MyProfile = lazy(() => import("@/pages/MyProfile"));
const ArenaLeaderboard = lazy(() => import("@/arena/pages/Leaderboard"));
const ArenaPrivateRoom = lazy(() => import("@/arena/pages/PrivateRoom"));
const ArenaJoin = lazy(() => import("@/arena/pages/JoinRoom"));
const EverydayIndiaPage = lazy(() => import("@/app/EverydayIndiaPage"));
import SplashScreen from "@/components/SplashScreen";
import CustomerSupport from "@/components/CustomerSupport";
import { MetaPixelTracker } from "@/components/MetaPixelTracker";
import CheckoutResume from "@/components/CheckoutResume";
import ScrollToTop from "./components/ScrollToTop";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { captureEntry } from "@/lib/intent";
import { InstallPrompt } from "@/components/InstallPrompt";

// Loaded on demand: pulls in the Azure speech SDK, which must not run at app start.
const AIInterview = lazy(() => import("./pages/AIInterview"));

const queryClient = new QueryClient();
const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Reword Clerk's default auth errors so users immediately know to switch
// between Sign In and Sign Up instead of getting stuck.
const clerkLocalization = {
  unstable__errors: {
    form_identifier_not_found:
      "No account found with this email. Tap “Sign Up. I'm new here” above to create one.",
    form_identifier_exists:
      "This email is already registered. Tap “Sign In. I have an account” above to log in.",
    form_password_incorrect:
      "Incorrect password. Try again, or use “Forgot password?” to reset it.",
  },
};

// Before the first render, so a redirect to sign-in cannot hide where the visitor came from.
captureEntry();

/** Old company dashboards open the games page with that company first. */
const CompanyGamesRedirect = () => {
  const { companyId = "" } = useParams();
  return <Navigate to={`/games?company=${encodeURIComponent(companyId)}`} replace />;
};

/** Referral links end on the dashboard with a note to open checkout. Everyone else goes Home. */
const DashboardRedirect = () => {
  const code = new URLSearchParams(useLocation().search).get("referral");
  let paying = !!code;
  try {
    if (code) localStorage.setItem("referral_coupon", code);
    paying ||= !!localStorage.getItem("auto_open_payment");
  } catch {
    /* storage is off */
  }
  return <Navigate to={paying ? "/pass" : "/today"} replace />;
};

/** Signed out, a plan starts with the free check. Older links ask for the check with `diagnostic=1`. */
const PlanGate = () => {
  const { ready, user } = useStudy();
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const check = params.get("diagnostic") === "1";
  if (!check && !ready) return <Loading />;
  if (check || !user) {
    params.delete("diagnostic");
    return <Navigate to={`/check${params.size ? `?${params}` : ""}`} replace />;
  }
  return <Plan />;
};

/** `npm run dev:ui` only. */
const TestStudents =
  import.meta.env.MODE === "mock" ? lazy(() => import("@/study/mock/TestStudents")) : null;

const App = () => {
  const [legacyHost] = useState(() => isLegacyBrandHost());
  const [showSplash, setShowSplash] = useState(() => {
    // Only on the home page, and only once per session. Visitors who arrive on a landing page
    // (the Infosys page, login, a blog post) go straight to what they came for.
    return window.location.pathname === "/" && !sessionStorage.getItem("hasShownSplash");
  });

  if (legacyHost) {
    return <BrandMigrationGate />;
  }

  const handleSplashFinish = () => {
    setShowSplash(false);
    sessionStorage.setItem("hasShownSplash", "true");
  };

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      signInUrl="/login"
      signUpUrl="/signup"
      localization={clerkLocalization}
      appearance={{
        baseTheme: undefined,
        variables: { colorPrimary: "#130e0b" },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
          <Toaster />
          <Sonner />
          <OfflineNotice />
          <BrandMigratedNotice />
          <CustomerSupport />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <MetaPixelTracker />
            <ScrollToTop />
            <StudyLive />
            <CheckoutResume />
            <AnalyticsTracker />
            <InstallPrompt />
            <ConsentBanner />
            <Routes>
              <Route path="/" element={<Home />} />

              {/* Focus screens: no menu competing with the task. */}
              <Route element={<Frame />}>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/check" element={<Check />} />
                <Route path="/pass" element={<Pass />} />
                <Route path="/feedback" element={<FeedbackPage />} />
                <Route path="/playbook" element={<Playbook />} />
                <Route path="/pass/done" element={<PassDone />} />
                {TestStudents && (
                  <Route
                    path="/test"
                    element={
                      <Suspense fallback={<Loading>Loading</Loading>}>
                        <TestStudents />
                      </Suspense>
                    }
                  />
                )}
                <Route element={<RequireUser setup={false} />}>
                  <Route path="/setup" element={<Setup />} />
                </Route>
                <Route element={<RequireUser />}>
                  <Route path="/practice/:skill/start" element={<Runner />} />
                  <Route path="/mistakes/start" element={<MistakesRunner />} />
                </Route>
              </Route>

              {/* The student's own places, with the menu. */}
              <Route element={<Frame nav />}>
                <Route path="/companies" element={<CompanyList />} />
                <Route path="/companies/:id" element={<CompanyPage />} />
                <Route path="/coding-questions" element={<CodingQuestions />} />
                <Route path="/full/:id" element={<FullPreview />} />
                <Route path="/plan" element={<PlanGate />} />
                <Route path="/ai" element={<AiPractice />} />
                <Route path="/ai-interview" element={<InterviewHub />} />
                <Route path="/game/communication-patterns" element={<CommunicationHub />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/refund" element={<RefundPolicy />} />
                <Route path="/more" element={<More />} />
                <Route path="/hiring" element={<Jobs />} />
                <Route element={<RequireUser setup={false} />}>
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/games" element={<Games />} />
                </Route>
                <Route element={<RequireUser />}>
                  <Route path="/today" element={<Today />} />
                  <Route path="/practice" element={<PracticeList />} />
                  <Route path="/progress" element={<Progress />} />
                  <Route path="/mistakes" element={<Mistakes />} />
                  <Route path="/practice/:skill" element={<PracticeSkill />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="/dashboard" element={<DashboardRedirect />} />
              <Route path="/dashboard/:companyId" element={<CompanyGamesRedirect />} />
              <Route path="/welcome" element={<Navigate to="/setup" replace />} />

              <Route path="/start/:company" element={<StartPage />} />
              <Route path="/oauth/google/callback" element={<GoogleOAuthCallback />} />
              {/* Admin keeps its own full-width console layout. */}
              <Route path="/admin" element={<BlogAdmin />} />
              <Route path="/admin/blog" element={<BlogAdmin />} />
              <Route path="/admin/connect" element={<Navigate to="/admin?tab=connect" replace />} />
              {/* The code arena: live 1v1 and pair coding. Signed-in only, loaded on demand. */}
              <Route
                path="/arena"
                element={
                  <PrivateRoute>
                    <ArenaLayout />
                  </PrivateRoute>
                }
              >
                {/* Lobby screens keep the site's menu. */}
                <Route element={<Frame nav classic />}>
                  <Route element={<ArenaStage />}>
                    <Route index element={<ArenaHome />} />
                    <Route path="matchmaking" element={<ArenaMatchmaking />} />
                    <Route path="session/:roomId/results" element={<ArenaResults />} />
                    <Route path="profile" element={<Navigate to="/profile" replace />} />
                    <Route path="leaderboard" element={<ArenaLeaderboard />} />
                    <Route path="private-room" element={<ArenaPrivateRoom />} />
                    <Route path="join/:code" element={<ArenaJoin />} />
                  </Route>
                </Route>
                {/* The live match (the code editor) is the only full-screen part. */}
                <Route element={<ArenaSessionFrame />}>
                  <Route path="session/:roomId" element={<ArenaSession />} />
                </Route>
              </Route>
              {/* Pages built before the study flow: the same menu, with their own older styles inside. */}
              <Route element={<Frame nav classic />}>
                <Route
                  path="/profile/activity"
                  element={
                    <PrivateRoute>
                      <MyProfile />
                    </PrivateRoute>
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route
                  path="/coupon-stats"
                  element={<Navigate to="/admin?tab=payments" replace />}
                />
                <Route
                  path="/ai-interview/:type"
                  element={
                    <ScenarioInterviewGate>
                      <PremiumRoute>
                        <Suspense
                          fallback={
                            <div className="flex min-h-screen items-center justify-center bg-[var(--color-paper)]">
                              <BuntyClip
                                mood="think"
                                loop
                                label="Loading"
                                className="w-[min(16rem,60vw)]"
                              />
                            </div>
                          }
                        >
                          <AIInterview />
                        </Suspense>
                      </PremiumRoute>
                    </ScenarioInterviewGate>
                  }
                />
                <Route
                  path="/forge"
                  element={
                    <PremiumRoute>
                      <ForgePage />
                    </PremiumRoute>
                  }
                />
                <Route
                  path="/forge/profile"
                  element={
                    <PremiumRoute>
                      <ForgeProfilePage />
                    </PremiumRoute>
                  }
                />
                {/* Job match is part of the Jobs page now. */}
                <Route path="/radar" element={<Navigate to="/hiring" replace />} />
                <Route path="/coaches" element={<CoachesPage />} />
                <Route path="/coaches/guruji" element={<CoachPage who="guruji" />} />
                <Route path="/coaches/buddy" element={<CoachPage who="buddy" />} />
                <Route path="/coaches/captain" element={<CoachPage who="captain" />} />
                <Route path="/accenture-cognitive-games">
                  <Route index element={<AccentureGamesPage id="hub" />} />
                  <Route path="matrix-flow" element={<AccentureGamesPage id="matrix" />} />
                  <Route path="balloon-math" element={<AccentureGamesPage id="balloon" />} />
                  <Route path="hidden-maze" element={<AccentureGamesPage id="maze" />} />
                </Route>
                <Route path="/try/interview" element={<TryInterview />} />
                <Route path="/try/communication" element={<TryCommunication />} />
                <Route path="/placement" element={<PlacementPage />} />
                <Route path="/placement/:code" element={<PlacementPage />} />
                <Route path="/share" element={<Campaign />} />
                <Route path="/campaign" element={<Navigate to="/share" replace />} />
                <Route
                  path="/connect"
                  element={
                    <PrivateRoute>
                      <ConnectPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/connect/:expertId"
                  element={
                    <PrivateRoute>
                      <ConnectPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/placed-guru"
                  element={
                    <PrivateRoute>
                      <PlacedGuruPage />
                    </PrivateRoute>
                  }
                />

                {/* Matrix Flow Game */}
                <Route
                  path="/game/matrix"
                  element={
                    <PrivateRoute>
                      <Guidelines />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/matrix/play"
                  element={
                    <PrivateRoute>
                      <FindMin />
                    </PrivateRoute>
                  }
                />

                {/* Balloon Math Game */}
                <Route
                  path="/game/balloon"
                  element={
                    <PrivateRoute>
                      <BalloonMathGame />
                    </PrivateRoute>
                  }
                />

                {/* Hidden Maze Game */}
                <Route
                  path="/game/hidden-maze"
                  element={
                    <PrivateRoute>
                      <HiddenMaze />
                    </PrivateRoute>
                  }
                />

                {/* Assessment Games */}
                <Route
                  path="/game/geo-sudo"
                  element={
                    <PrivateRoute>
                      <GeoSudo />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/grid-challenge"
                  element={
                    <PrivateRoute>
                      <GridChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/ball-path"
                  element={
                    <PrivateRoute>
                      <BallPathGame />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/attention-pattern"
                  element={
                    <PrivateRoute>
                      <AttentionPatternGame />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/statement-reasoning"
                  element={
                    <PrivateRoute>
                      <StatementReasoningGame />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/motion"
                  element={
                    <PrivateRoute>
                      <MotionChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/switch"
                  element={
                    <PrivateRoute>
                      <SwitchChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/digit"
                  element={
                    <PrivateRoute>
                      <DigitChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/bart"
                  element={
                    <PrivateRoute>
                      <BARTGame />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/swith"
                  element={
                    <PrivateRoute>
                      <SwithChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/inductive"
                  element={
                    <PrivateRoute>
                      <InductiveChallenge />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/game/dual-task"
                  element={
                    <PrivateRoute>
                      <DualTaskChallenge />
                    </PrivateRoute>
                  }
                />

                {/* Communication Game - Pattern 1 */}
                <Route
                  path="/game/communication"
                  element={
                    <ErrorBoundary>
                      <PremiumRoute>
                        <CommunicationRounds />
                      </PremiumRoute>
                    </ErrorBoundary>
                  }
                />

                {/* Communication Game - Pattern 2 */}
                <Route
                  path="/game/communication-p2"
                  element={
                    <ErrorBoundary>
                      <PremiumRoute>
                        <CommunicationRoundsP2 />
                      </PremiumRoute>
                    </ErrorBoundary>
                  }
                />

                {/* Communication Game - Pattern 3 (Capgemini) */}
                <Route
                  path="/game/communication-capgemini"
                  element={
                    <ErrorBoundary>
                      <PremiumRoute>
                        <CommunicationRoundsCapgemini />
                      </PremiumRoute>
                    </ErrorBoundary>
                  }
                />

                {/* Blog */}
                <Route path="/blog" element={<Blog />} />
                <Route
                  path="/blog/write"
                  element={
                    <PrivateRoute>
                      <BlogWrite />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/blog/my"
                  element={
                    <PrivateRoute>
                      <BlogMyPosts />
                    </PrivateRoute>
                  }
                />
                <Route path="/blog/:slug" element={<BlogPost />} />

                {/* HackWithInfy — landing is public (teaser), resources are premium */}
                <Route path="/hackwithinfy" element={<HackWithInfyLanding />} />
                <Route
                  path="/hackwithinfy/syllabus"
                  element={
                    <PremiumRoute>
                      <HackWithInfySyllabus />
                    </PremiumRoute>
                  }
                />
                <Route
                  path="/hackwithinfy/resources"
                  element={
                    <PremiumRoute>
                      <HackWithInfyResources />
                    </PremiumRoute>
                  }
                />
                <Route
                  path="/hackwithinfy/tips"
                  element={
                    <PremiumRoute>
                      <HackWithInfyTips />
                    </PremiumRoute>
                  }
                />
                <Route
                  path="/hackwithinfy/previous-years"
                  element={
                    <PremiumRoute>
                      <HackWithInfyPreviousYears />
                    </PremiumRoute>
                  }
                />

                {/* Infosys System Engineer: public sales page, guide gated inside the page */}
                <Route path="/infosys-se" element={<InfosysSEPage />} />
                <Route
                  path="/infosys-se/mock"
                  element={
                    <PrivateRoute>
                      <InfosysSEMock />
                    </PrivateRoute>
                  }
                />
                <Route path="/infosys-sp-dse" element={<InfosysSPDSEPage />} />

                <Route
                  path="/everyday-india-coding"
                  element={
                    <PrivateRoute>
                      <Suspense
                        fallback={
                          <BuntyStatus
                            state="loading"
                            title="Opening practice"
                            description="Bunty is getting your questions ready."
                          />
                        }
                      >
                        <EverydayIndiaPage />
                      </Suspense>
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/everyday-india-coding/:id"
                  element={
                    <PrivateRoute>
                      <Suspense
                        fallback={
                          <BuntyStatus
                            state="loading"
                            title="Opening practice"
                            description="Bunty is getting your challenge ready."
                          />
                        }
                      >
                        <EverydayIndiaPage />
                      </Suspense>
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/path"
                  element={
                    <PrivateRoute>
                      <PathPage />
                    </PrivateRoute>
                  }
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
};

export default App;
