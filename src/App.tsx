import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { ClerkProvider } from "@clerk/clerk-react";

import { JobPage } from "@/study/pages/Job";
import PremiumRoute from "@/components/PremiumRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import BuntyStatus from "@/components/BuntyStatus";
import OfflineNotice from "@/components/OfflineNotice";
import {
  BrandMigrationGate,
  BrandMigratedNotice,
  isLegacyBrandHost,
} from "@/components/BrandMigration";
import ConsentBanner from "@/components/ConsentBanner";
import { Frame, Loading, RequireUser } from "@/study/ui";
import { StudyLive, hasAccountHere } from "@/study/live";
import { useStudy } from "@/study/store";
import PrivateRoute from "@/components/PrivateRoute";
import ScenarioInterviewGate from "@/components/ScenarioInterviewGate";

import { lazy, Suspense, useState } from "react";
import BuntyClip from "@/components/BuntyClip";
// Every page is its own download, fetched when it is opened. JobPage stays in the main file because
// most visitors land on a job link and should not wait for a second download.
const Home = lazy(() => import("./pages/Home"));
const Guidelines = lazy(() => import("./pages/Guidelines"));
const FindMin = lazy(() => import("./pages/findmin"));
const BalloonMathGame = lazy(() => import("./pages/BalloonMath"));
const HiddenMaze = lazy(() => import("./pages/HiddenMaze"));
const Jobs = lazy(() => import("@/study/pages/Jobs").then((m) => ({ default: m.Jobs })));
const CommunicationRounds = lazy(() =>
  import("./pages/communication-rounds").then((m) => ({ default: m.CommunicationRounds })),
);
const CommunicationRoundsP2 = lazy(() =>
  import("./pages/communication-rounds-p2").then((m) => ({ default: m.CommunicationRoundsP2 })),
);
const CommunicationRoundsCapgemini = lazy(() =>
  import("./pages/communication-rounds-capgemini").then((m) => ({
    default: m.CommunicationRoundsCapgemini,
  })),
);
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const AboutUs = lazy(() => import("./pages/AboutUs"));
const ConnectPage = lazy(() => import("./pages/ConnectPage"));
const PlacedGuruPage = lazy(() => import("./pages/PlacedGuruPage"));
const Campaign = lazy(() => import("./pages/Campaign"));
const StartPage = lazy(() => import("./pages/StartPage"));
const GoogleOAuthCallback = lazy(() => import("./pages/GoogleOAuthCallback"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const BlogWrite = lazy(() => import("./pages/BlogWrite"));
const BlogMyPosts = lazy(() => import("./pages/BlogMyPosts"));
const BlogAdmin = lazy(() => import("./pages/BlogAdmin"));
const TryInterview = lazy(() => import("./pages/try/TryInterview"));
const TryCommunication = lazy(() => import("./pages/try/TryCommunication"));
const CoachesPage = lazy(() => import("./pages/coaches/CoachesPage"));
const CoachPage = lazy(() => import("./pages/coaches/CoachPage"));
const PathPage = lazy(() => import("./app/PathPage"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const HackWithInfyLanding = lazy(() => import("./pages/hackwithinfy/HackWithInfyLanding"));
const HackWithInfySyllabus = lazy(() => import("./pages/hackwithinfy/HackWithInfySyllabus"));
const HackWithInfyResources = lazy(() => import("./pages/hackwithinfy/HackWithInfyResources"));
const HackWithInfyTips = lazy(() => import("./pages/hackwithinfy/HackWithInfyTips"));
const HackWithInfyPreviousYears = lazy(
  () => import("./pages/hackwithinfy/HackWithInfyPreviousYears"),
);
const ForgePage = lazy(() => import("./pages/ForgePage"));
const ForgeProfilePage = lazy(() => import("./pages/ForgeProfilePage"));
const InfosysSEPage = lazy(() => import("./pages/infosys-se/InfosysSEPage"));
const InfosysSEMock = lazy(() => import("./pages/infosys-se/InfosysSEMock"));
const InfosysSPDSEPage = lazy(() => import("./pages/infosys-sp-dse/InfosysSPDSEPage"));
const Login = lazy(() => import("@/study/pages/Auth").then((m) => ({ default: m.Login })));
const Signup = lazy(() => import("@/study/pages/Auth").then((m) => ({ default: m.Signup })));
const Today = lazy(() => import("@/study/pages/Home").then((m) => ({ default: m.Today })));
const NotFound = lazy(() => import("@/study/pages/Account").then((m) => ({ default: m.NotFound })));
const Profile = lazy(() => import("@/study/pages/Account").then((m) => ({ default: m.Profile })));
const Setup = lazy(() => import("@/study/pages/Account").then((m) => ({ default: m.Setup })));
const PracticeList = lazy(() =>
  import("@/study/pages/Practice").then((m) => ({ default: m.PracticeList })),
);
const PracticeSkill = lazy(() =>
  import("@/study/pages/Practice").then((m) => ({ default: m.PracticeSkill })),
);
const Mistakes = lazy(() =>
  import("@/study/pages/Progress").then((m) => ({ default: m.Mistakes })),
);
const Progress = lazy(() =>
  import("@/study/pages/Progress").then((m) => ({ default: m.Progress })),
);
const MistakesRunner = lazy(() =>
  import("@/study/pages/Runner").then((m) => ({ default: m.MistakesRunner })),
);
const Runner = lazy(() => import("@/study/pages/Runner").then((m) => ({ default: m.Runner })));
const Check = lazy(() => import("@/study/pages/Check").then((m) => ({ default: m.Check })));
const CodingQuestions = lazy(() =>
  import("@/study/pages/Coding").then((m) => ({ default: m.CodingQuestions })),
);
const Plan = lazy(() => import("@/study/pages/Plan").then((m) => ({ default: m.Plan })));
const CompanyList = lazy(() =>
  import("@/study/pages/Companies").then((m) => ({ default: m.CompanyList })),
);
const CompanyPage = lazy(() =>
  import("@/study/pages/Companies").then((m) => ({ default: m.CompanyPage })),
);
const FullPreview = lazy(() =>
  import("@/study/pages/Full").then((m) => ({ default: m.FullPreview })),
);
const FeedbackPage = lazy(() =>
  import("@/study/pages/Feedback").then((m) => ({ default: m.FeedbackPage })),
);
const GurujiPage = lazy(() =>
  import("@/study/pages/Guruji").then((m) => ({ default: m.GurujiPage })),
);
const FirstTry = lazy(() =>
  import("@/study/pages/FirstTry").then((m) => ({ default: m.FirstTry })),
);
const Playbook = lazy(() =>
  import("@/study/pages/Playbook").then((m) => ({ default: m.Playbook })),
);
const Pass = lazy(() => import("@/study/pages/Pass").then((m) => ({ default: m.Pass })));
const PassDone = lazy(() => import("@/study/pages/Pass").then((m) => ({ default: m.PassDone })));
const AiPractice = lazy(() =>
  import("@/study/pages/Hubs").then((m) => ({ default: m.AiPractice })),
);
const CommunicationHub = lazy(() =>
  import("@/study/pages/Hubs").then((m) => ({ default: m.CommunicationHub })),
);
const Games = lazy(() => import("@/study/pages/Hubs").then((m) => ({ default: m.Games })));
const InterviewHub = lazy(() =>
  import("@/study/pages/Hubs").then((m) => ({ default: m.InterviewHub })),
);
const More = lazy(() => import("@/study/pages/More").then((m) => ({ default: m.More })));
const GeoSudo = lazy(() => import("./pages/GeoSudo"));
const GridChallenge = lazy(() => import("./pages/GridChallenge"));
const MotionChallenge = lazy(() => import("./pages/MotionChallenge"));
const BallPathGame = lazy(() => import("./pages/games/BallPathGame"));
const AttentionPatternGame = lazy(() => import("./pages/games/AttentionPatternGame"));
const StatementReasoningGame = lazy(() => import("./pages/games/StatementReasoningGame"));
const SwitchChallenge = lazy(() => import("./pages/SwitchChallenge"));
const DigitChallenge = lazy(() => import("./pages/DigitChallenge"));
const BARTGame = lazy(() => import("./pages/BARTGame"));
const SwithChallenge = lazy(() => import("./pages/SwithChallenge"));
const InductiveChallenge = lazy(() => import("./pages/InductiveChallenge"));
const DualTaskChallenge = lazy(() => import("./pages/DualTaskChallenge"));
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

// Loaded on demand: pulls in the Azure speech SDK, which must not run at app start.
const AIInterview = lazy(() => import("./pages/AIInterview"));

const queryClient = new QueryClient();
const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Reword Clerk's default auth errors so users immediately know to switch
// between Sign In and Sign Up instead of getting stuck.
const clerkLocalization = {
  unstable__errors: {
    form_identifier_not_found:
      "No account found with this email. Tap “I am new here” above to create one.",
    form_identifier_exists:
      "This email is already registered. Tap “I have an account” above to sign in.",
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

const JobFrame = () => {
  const { user } = useStudy();
  return <Frame nav={!!user || hasAccountHere()} />;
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
            <ConsentBanner />
            <Suspense fallback={<Loading>Opening the page</Loading>}>
              <Routes>
                <Route path="/" element={<Home />} />

                {/* Focus screens: no menu competing with the task. */}
                <Route element={<Frame />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/check" element={<Check />} />
                  <Route path="/prepare/:company" element={<FirstTry />} />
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

                {/* Where most people arrive. The menu waits until they have an account. */}
                <Route element={<JobFrame />}>
                  <Route path="/placement" element={<JobPage />} />
                  <Route path="/placement/:code" element={<JobPage />} />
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
                    <Route path="/guruji" element={<GurujiPage />} />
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
                <Route
                  path="/admin/connect"
                  element={<Navigate to="/admin?tab=connect" replace />}
                />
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
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
};

export default App;
