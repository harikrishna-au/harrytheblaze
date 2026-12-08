import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import Editor from '@monaco-editor/react';
import { Link, useParams } from 'react-router-dom';
import SEO from '@/components/SEO';
import { API_ENDPOINTS } from '@/arena/lib/api';
import AppShell from './AppShell';

type Language = 'javascript' | 'python' | 'java' | 'cpp';
type Summary = { id: string; position: number; title: string; difficulty: string; category: string };
type Question = Summary & {
  description: string;
  constraints: string[];
  hints: string[];
  examples: { input: string; output: string }[];
  starter_code: Record<Language, string>;
};
type TestResult = { testCaseId: string; passed: boolean; isHidden: boolean; input?: unknown; expected?: unknown; actual?: unknown; error?: string | null };
type Execution = { totalTests: number; passed: number; results: TestResult[]; compilationError: string | null };

const languages: Language[] = ['javascript', 'python', 'java', 'cpp'];
const storageKey = (id: string, lang: Language) => `everyday-india:${id}:${lang}`;

export default function EverydayIndiaPage() {
  const { id } = useParams();
  const { getToken } = useAuth();
  const [questions, setQuestions] = useState<Summary[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [language, setLanguage] = useState<Language>('javascript');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<Execution | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showHint, setShowHint] = useState(false);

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
    let live = true;
    getJson(API_ENDPOINTS.PRACTICE).then((payload) => {
      if (live) setQuestions(payload.questions);
    }).catch((err) => { if (live) setError(err.message); });
    return () => { live = false; };
  }, [getJson]);

  useEffect(() => {
    if (!id) { setQuestion(null); return; }
    let live = true;
    setQuestion(null);
    setError('');
    setResult(null);
    setShowHint(false);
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

  const updateCode = (value: string) => {
    setCode(value);
    if (question) {
      try { localStorage.setItem(storageKey(question.id, language), value); } catch { /* storage can be unavailable */ }
    }
  };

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
      setResult(payload.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <SEO title="Everyday India Coding 50 | you’re selected" description="Fifty coding challenges based on familiar daily situations." />
      <div className="ws-page">
        <p className="ws-sub"><Link className="ws-link" to="/coding-questions">Problems</Link> / Everyday India Coding 50</p>
        <h1 className="ws-h1">Everyday India Coding 50</h1>
        <p className="ws-sub">A separate set of 50 coding challenges. Run the visible example, then submit to check all test cases.</p>
        {error && <p role="alert" className="ws-empty">{error}</p>}
        {!id ? (
          <div className="ws-list" style={{ marginTop: 24 }}>
            {questions.length === 0 && !error && <p className="ws-empty">No practice questions are available yet.</p>}
            {questions.map((item) => (
              <Link key={item.id} to={`/everyday-india-coding/${item.id}`} className="ws-row" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, textDecoration: 'none' }}>
                <span><b>{item.position}. {item.title}</b><small style={{ display: 'block' }}>{item.category}</small></span>
                <span className={`ws-diff ${item.difficulty[0].toUpperCase() + item.difficulty.slice(1)}`}>{item.difficulty}</span>
              </Link>
            ))}
          </div>
        ) : question ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 24, marginTop: 24 }}>
            <section>
              <p className="ws-sub"><Link to="/everyday-india-coding" className="ws-link">← All 50</Link> · {question.difficulty}</p>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '12px 0' }}>{question.title}</h2>
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{question.description}</p>
              <h3 style={{ fontWeight: 700, marginTop: 24 }}>Example</h3>
              {question.examples.map((example, index) => <pre key={index} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: 'var(--color-paper-2)', padding: 16 }}>{example.input} → {example.output}</pre>)}
              <h3 style={{ fontWeight: 700, marginTop: 24 }}>Limits</h3>
              <ul>{question.constraints.map((limit, index) => <li key={index}>{limit}</li>)}</ul>
              <button type="button" className="ws-link" onClick={() => setShowHint(!showHint)}>{showHint ? 'Hide hint' : 'Show hint'}</button>
              {showHint && <p>{question.hints.join(' ')}</p>}
            </section>
            <section>
              <label htmlFor="practice-language" style={{ display: 'block', fontWeight: 700, marginBottom: 8 }}>Language</label>
              <select id="practice-language" className="ws-select" value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
                {languages.map((lang) => <option key={lang} value={lang}>{lang === 'cpp' ? 'C++' : lang[0].toUpperCase() + lang.slice(1)}</option>)}
              </select>
              <div style={{ border: '1px solid var(--color-rule)', marginTop: 12 }}>
                <Editor height="430px" language={language === 'cpp' ? 'cpp' : language} theme="vs" value={code} onChange={(value) => updateCode(value ?? '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, scrollBeyondLastLine: false }} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                <button type="button" className="ws-btn" disabled={busy} onClick={() => execute(true)}>{busy ? 'Running…' : 'Run example'}</button>
                <button type="button" className="ws-btn primary" disabled={busy} onClick={() => execute(false)}>{busy ? 'Checking…' : 'Submit all tests'}</button>
              </div>
              {result && <section aria-live="polite" style={{ marginTop: 20 }}>
                <h3 style={{ fontWeight: 700 }}>{result.passed} of {result.totalTests} tests passed</h3>
                {result.compilationError && <pre style={{ whiteSpace: 'pre-wrap' }}>{result.compilationError}</pre>}
                {result.results.map((test, index) => <div key={test.testCaseId} style={{ padding: '10px 0', borderBottom: '1px solid var(--color-rule)' }}>
                  <b>Test {index + 1}: {test.passed ? 'Passed' : 'Failed'}</b>
                  {test.isHidden ? <p>Hidden test</p> : <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>Input: {JSON.stringify(test.input)}{'\n'}Expected: {JSON.stringify(test.expected)}{'\n'}Actual: {JSON.stringify(test.actual)}{test.error ? `\nError: ${test.error}` : ''}</pre>}
                </div>)}
              </section>}
            </section>
          </div>
        ) : <p className="ws-sub" style={{ marginTop: 24 }}>Loading question…</p>}
      </div>
    </AppShell>
  );
}
