import { useCallback, useEffect, useState } from 'react';
import { SignedIn, UserButton, useAuth } from '@clerk/clerk-react';
import { ArrowLeft, Loader2, UserRound } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import SEO from '@/components/SEO';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import ProblemPanel from '@/arena/components/session/ProblemPanel';
import EditorPanel, { type SupportedLanguage } from '@/arena/components/session/EditorPanel';
import ResultsPanel, { type ExecuteResult } from '@/arena/components/session/ResultsPanel';
import { API_ENDPOINTS } from '@/arena/lib/api';
import '@/arena/arena.css';
import AppShell from './AppShell';

type Language = SupportedLanguage;
type Summary = { id: string; position: number; title: string; difficulty: string; category: string };
type Question = Summary & {
  description: string;
  constraints: string[];
  hints: string[];
  examples: { input: string; output: string }[];
  starter_code: Record<Language, string>;
};

const storageKey = (id: string, lang: Language) => `everyday-india:${id}:${lang}`;

const difficultyColors: Record<string, string> = {
  easy: '#FFCB5C',
  medium: '#F4B63F',
  hard: '#FF7A63',
};

export default function EverydayIndiaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const [questions, setQuestions] = useState<Summary[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [language, setLanguage] = useState<Language>('javascript');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const getJson = useCallback(async (url: string, options?: RequestInit) => {
    const token = await getToken({ skipCache: true });
    if (!token) throw new Error('Please sign in again.');
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Could not reach practice server');
    return payload;
  }, [getToken]);

  useEffect(() => {
    if (id) return;
    let live = true;
    setError('');
    getJson(API_ENDPOINTS.PRACTICE).then((payload) => {
      if (live) setQuestions(payload.questions);
    }).catch((err) => { if (live) setError(err.message); });
    return () => { live = false; };
  }, [getJson, id]);

  useEffect(() => {
    if (!id) { setQuestion(null); return; }
    let live = true;
    setQuestion(null);
    setError('');
    setResult(null);
    getJson(`${API_ENDPOINTS.PRACTICE}/${encodeURIComponent(id)}`).then((payload) => {
      if (live) setQuestion(payload.question);
    }).catch((err) => { if (live) setError(err.message); });
    return () => { live = false; };
  }, [getJson, id]);

  useEffect(() => {
    if (!question) return;
    try {
      setCode(localStorage.getItem(storageKey(question.id, language)) ?? question.starter_code[language]);
    } catch {
      setCode(question.starter_code[language]);
    }
    setResult(null);
  }, [question, language]);

  const updateCode = useCallback((value: string) => {
    setCode(value);
    if (question) {
      try { localStorage.setItem(storageKey(question.id, language), value); } catch { /* storage can be unavailable */ }
    }
  }, [question, language]);

  const execute = async (visibleOnly: boolean) => {
    if (!question || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const payload = await getJson(`${API_ENDPOINTS.PRACTICE}/${question.id}/execute`, {
        method: 'POST',
        body: JSON.stringify({ code, language, visibleOnly }),
      });
      const execResult: ExecuteResult = payload.results;
      setResult(execResult);
      if (execResult.compilationError) {
        toast.error('Compilation error');
      } else if (execResult.passed === execResult.totalTests) {
        toast.success(`${visibleOnly ? 'Run' : 'Submit'}: ${execResult.passed}/${execResult.totalTests} passed!`);
      } else {
        toast.error(`${execResult.passed}/${execResult.totalTests} test cases passed`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      setResult({
        totalTests: 0,
        passed: 0,
        failed: 0,
        results: [],
        compilationError: null,
        overallRuntime: 0,
        serviceError: message,
      });
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  if (!id) {
    return (
      <AppShell>
        <SEO title="Everyday India Coding 50 | you’re selected" description="Fifty coding challenges based on familiar daily situations." />
        <div className="ws-page">
          <p className="ws-sub"><Link className="ws-link" to="/coding-questions">Problems</Link> / Everyday India Coding 50</p>
          <h1 className="ws-h1">Everyday India Coding 50</h1>
          <p className="ws-sub">A separate set of 50 coding challenges. Run the visible example, then submit to check all test cases.</p>
          {error && <p role="alert" className="ws-empty">{error}</p>}
          <div className="ws-list" style={{ marginTop: 24 }}>
            {questions.length === 0 && !error && <p className="ws-empty">No practice questions are available yet.</p>}
            {questions.map((item) => (
              <Link key={item.id} to={`/everyday-india-coding/${item.id}`} className="ws-row" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, textDecoration: 'none' }}>
                <span><b>{item.position}. {item.title}</b><small style={{ display: 'block' }}>{item.category}</small></span>
                <span className={`ws-diff ${item.difficulty[0].toUpperCase() + item.difficulty.slice(1)}`}>{item.difficulty}</span>
              </Link>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!question) {
    return (
      <div className="arena flex min-h-screen flex-col items-center justify-center bg-[#15140F] px-4 text-center">
        <SEO title="Everyday India Coding 50 | you’re selected" description="Fifty coding challenges based on familiar daily situations." />
        {error ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm text-[#FF7A63]">{error}</p>
            <Link
              to="/everyday-india-coding"
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-semibold text-[#F0EDE6] hover:bg-white/[0.06]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Everyday India 50
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[#9aa1a9]">
            <Loader2 className="h-4 w-4 animate-spin text-[#F4B63F]" />
            <span>Loading challenge…</span>
          </div>
        )}
      </div>
    );
  }

  const diffColor = difficultyColors[question.difficulty.toLowerCase()] ?? '#FFCB5C';

  return (
    <div className="arena flex flex-col h-screen bg-[#15140F]">
      <SEO title={`${question.title} | Everyday India Coding 50`} description="Fifty coding challenges based on familiar daily situations." />
      {/* ── Arena-style top bar ── */}
      <div
        className="relative flex items-center justify-between px-4 h-12 border-b border-white/[0.08] shrink-0"
        style={{ background: 'linear-gradient(180deg, #0e1114, #15140F)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/everyday-india-coding"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9aa1a9] hover:text-[#F0EDE6] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All 50</span>
          </Link>
          <span className="hidden sm:flex items-center gap-2 text-xs">
            <span
              className="px-2 py-0.5 rounded-full font-semibold"
              style={{ color: '#FFCB5C', background: 'rgba(244,182,63,0.12)', border: '1px solid rgba(244,182,63,0.25)' }}
            >
              Everyday India 50
            </span>
            <span
              className="px-2 py-0.5 rounded-full capitalize border"
              style={{ color: diffColor, borderColor: `${diffColor}40`, background: `${diffColor}12` }}
            >
              {question.difficulty}
            </span>
            <span className="text-[#7d786b] truncate max-w-[180px]">{question.category}</span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-[#e8ebee] truncate max-w-[36vw]">
          <span className="font-mono text-[#F4B63F]">#{question.position}</span>
          <span className="truncate">{question.title}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <SignedIn>
            <div className="ring-1 ring-white/10 rounded-full hover:ring-[#F4B63F]/40 transition-all">
              <UserButton afterSignOutUrl="/">
                <UserButton.MenuItems>
                  <UserButton.Link label="My profile" labelIcon={<UserRound size={16} />} href="/profile" />
                </UserButton.MenuItems>
              </UserButton>
            </div>
          </SignedIn>
        </div>
      </div>

      {/* ── Split panes (same layout as CodeTogether Arena) ── */}
      <div className="flex flex-1 min-h-0">
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          <ResizablePanel order={1} defaultSize={32} minSize={22}>
            <ProblemPanel
              difficulty={question.difficulty}
              initialQuestion={question}
              initialQuestionIndex={question.position - 1}
            />
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel order={2} defaultSize={68}>
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-hidden">
                <ResizablePanelGroup direction="vertical">
                  <ResizablePanel defaultSize={70} minSize={45}>
                    <EditorPanel
                      soloMode
                      exitTitle="Back to Everyday India 50"
                      code={code}
                      setCode={updateCode}
                      isSubmitting={busy}
                      onRun={() => execute(true)}
                      onSubmit={() => execute(false)}
                      onLanguageChange={(lang) => setLanguage(lang)}
                      language={language}
                      handleExitSession={() => navigate('/everyday-india-coding')}
                    />
                  </ResizablePanel>

                  <ResizableHandle withHandle />

                  <ResizablePanel defaultSize={30} minSize={20}>
                    <ResultsPanel isSubmitting={busy} executeResult={result} />
                  </ResizablePanel>
                </ResizablePanelGroup>
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
