import { arenaFetch } from '@/arena/lib/arenaFetch';
import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { API_ENDPOINTS } from '@/arena/lib/api';
import {
    Trophy, Clock, Code, Home, RotateCcw, Eye,
    CheckCircle, XCircle, Zap, Loader2, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import BackgroundEffects from '@/arena/components/BackgroundEffects';

interface SessionResultsData {
    roomId: string;
    mode: string;
    difficulty: string;
    duration: number;
    question: {
        id: string;
        title: string;
        difficulty: string;
        tags: string[];
    };
    participant1: {
        userId: string;
        testCasesPassed: number;
        totalTestCases: number;
        runtime: number;
        language: string;
        finalCode: string;
        endReason: string;
    };
    participant2: {
        userId: string;
        testCasesPassed: number;
        totalTestCases: number;
        runtime: number;
        language: string;
        finalCode: string;
        endReason: string;
    };
}

const difficultyStyles: Record<string, string> = {
    easy: 'bg-accent/10 text-[var(--ok)] border border-accent/20',
    medium: 'bg-yellow-500/10 text-[var(--warn)] border border-yellow-500/20',
    hard: 'bg-red-500/10 text-[var(--bad)] border border-red-500/20',
};

interface RatingChangeInfo {
    userId: string;
    oldRating: number;
    newRating: number;
    delta: number;
}

const SessionResults = () => {
    const { roomId } = useParams<{ roomId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useContext(AuthContext);
    // Rating change handed over from the live session (rated challenge matches only)
    const ratings: { winner: RatingChangeInfo; loser: RatingChangeInfo } | undefined =
        location.state?.ratings;
    const myRatingChange = ratings
        ? (ratings.winner.userId === user?.id ? ratings.winner
            : ratings.loser.userId === user?.id ? ratings.loser : undefined)
        : undefined;
    const [results, setResults] = useState<SessionResultsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showCodeModal, setShowCodeModal] = useState(false);

    useEffect(() => {
        if (!user || !roomId) {
            navigate('/arena', { replace: true });
            return;
        }

        const fetchResults = async () => {
            try {
                const res = await arenaFetch(`${API_ENDPOINTS.SESSION_RESULTS}/${roomId}`, {
                    credentials: 'include',
                });

                if (!res.ok) throw new Error('Failed to fetch results');

                const data = await res.json();
                setResults(data.results);

                if (data.results.mode === 'challenge') {
                    const myR = data.results.participant1.userId === user.id
                        ? data.results.participant1 : data.results.participant2;
                    const pR = data.results.participant1.userId === user.id
                        ? data.results.participant2 : data.results.participant1;

                    const won = myR.testCasesPassed > pR.testCasesPassed ||
                        (myR.testCasesPassed === pR.testCasesPassed && myR.runtime < pR.runtime);

                    if (won) {
                        setTimeout(() => {
                            confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
                        }, 500);
                    }
                }
            } catch (err: unknown) {
                toast.error(err instanceof Error ? err.message : 'Failed to load results');
                navigate('/arena', { replace: true });
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [user, roomId, navigate]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--ink)] flex items-center justify-center">
                <div className="flex items-center gap-3 text-[var(--fg-dim)]">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">Loading results…</span>
                </div>
            </div>
        );
    }

    if (!results) return null;

    const myResults = results.participant1.userId === user?.id
        ? results.participant1 : results.participant2;
    const partnerResults = results.participant1.userId === user?.id
        ? results.participant2 : results.participant1;

    const isChallenge = results.mode === 'challenge';
    const iWon = isChallenge && (
        myResults.testCasesPassed > partnerResults.testCasesPassed ||
        (myResults.testCasesPassed === partnerResults.testCasesPassed &&
            myResults.runtime < partnerResults.runtime)
    );
    const isDraw = isChallenge &&
        myResults.testCasesPassed === partnerResults.testCasesPassed &&
        myResults.runtime === partnerResults.runtime;

    const diff = (results.difficulty || results.question.difficulty).toLowerCase();

    return (
        <div className="relative min-h-screen bg-[var(--ink)] overflow-x-hidden">
            <BackgroundEffects />

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">

                {/* ── Outcome Header ── */}
                <div className="text-center space-y-3 animate-fade-in">
                    {isChallenge ? (
                        <>
                            {iWon && (
                                <div className="flex items-center justify-center gap-3">
                                    <Trophy className="w-10 h-10 text-[var(--warn)]" />
                                    <h1 className="text-4xl sm:text-5xl font-bold text-[var(--warn)] tracking-tight">Victory!</h1>
                                    <Trophy className="w-10 h-10 text-[var(--warn)]" />
                                </div>
                            )}
                            {isDraw && (
                                <div className="flex items-center justify-center gap-3">
                                    <Zap className="w-10 h-10 text-accent/90" />
                                    <h1 className="text-4xl sm:text-5xl font-bold text-accent/90 tracking-tight">Draw!</h1>
                                    <Zap className="w-10 h-10 text-accent/90" />
                                </div>
                            )}
                            {!iWon && !isDraw && (
                                <h1 className="text-4xl sm:text-5xl font-bold text-[var(--fg)] tracking-tight">Good Try!</h1>
                            )}
                        </>
                    ) : (
                        <h1 className="text-4xl sm:text-5xl font-bold text-[var(--fg)] tracking-tight">Session Complete!</h1>
                    )}
                    <p className="text-[var(--fg-dim)] text-sm">Great work on the coding challenge</p>

                    {/* Elo rating change (B1) */}
                    {myRatingChange && (
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--wash)] border border-[var(--line)]">
                            <span className={`text-lg font-bold tabular-nums ${myRatingChange.delta >= 0 ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}`}>
                                {myRatingChange.delta >= 0 ? '+' : ''}{myRatingChange.delta}
                            </span>
                            <span className="text-[var(--fg-dim)] text-xs">
                                {myRatingChange.oldRating} → {myRatingChange.newRating}
                            </span>
                        </div>
                    )}
                </div>

                {/* ── Problem Info ── */}
                <Card className="bg-[var(--wash)] border border-[var(--line)] backdrop-blur-xl">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-[var(--fg)] text-sm font-medium flex items-center gap-2">
                            <Code className="w-4 h-4 text-[var(--fg-dim)]" />
                            {results.question.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${difficultyStyles[diff] ?? difficultyStyles.easy}`}>
                                {diff.charAt(0).toUpperCase() + diff.slice(1)}
                            </span>
                            <span className="text-[var(--fg-dim)] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                {formatTime(results.duration)}
                            </span>
                            <span className="text-[var(--fg-dim)] capitalize">{results.mode} Mode</span>
                        </div>
                        {results.question.tags?.length > 0 && (
                            <div className="flex gap-1.5 flex-wrap">
                                {results.question.tags.map((tag, i) => (
                                    <span key={i} className="px-2 py-0.5 bg-[var(--wash)] border border-[var(--line)] text-[var(--fg-dim)] rounded text-xs">
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ── Performance Cards ── */}
                <div className="grid sm:grid-cols-2 gap-4">
                    {/* Your Results */}
                    <Card className={`border backdrop-blur-xl transition-all ${
                        iWon
                            ? 'border-yellow-400/40 bg-yellow-500/[0.06]'
                            : 'border-[var(--line)] bg-[var(--wash)]'
                    }`}>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-[var(--fg)] text-sm font-medium flex items-center gap-2">
                                Your Performance
                                {iWon && <Trophy className="w-4 h-4 text-[var(--warn)]" />}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 pt-0">
                            <PerformanceRow
                                label="Test Cases"
                                value={`${myResults.testCasesPassed}/${myResults.totalTestCases}`}
                                passed={myResults.testCasesPassed === myResults.totalTestCases}
                                showIcon
                            />
                            <PerformanceRow label="Runtime" value={`${myResults.runtime}ms`} mono />
                            <PerformanceRow label="Language" value={myResults.language} capitalize />
                        </CardContent>
                    </Card>

                    {/* Partner Results */}
                    {isChallenge && (
                        <Card className={`border backdrop-blur-xl transition-all ${
                            !iWon && !isDraw
                                ? 'border-yellow-400/40 bg-yellow-500/[0.06]'
                                : 'border-[var(--line)] bg-[var(--wash)]'
                        }`}>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-[var(--fg)] text-sm font-medium flex items-center gap-2">
                                    Partner's Performance
                                    {!iWon && !isDraw && <Trophy className="w-4 h-4 text-[var(--warn)]" />}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 pt-0">
                                <PerformanceRow
                                    label="Test Cases"
                                    value={`${partnerResults.testCasesPassed}/${partnerResults.totalTestCases}`}
                                    passed={partnerResults.testCasesPassed === partnerResults.totalTestCases}
                                    showIcon
                                />
                                <PerformanceRow label="Runtime" value={`${partnerResults.runtime}ms`} mono />
                                <PerformanceRow label="Language" value={partnerResults.language} capitalize />
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* ── Action Buttons ── */}
                <div className="flex flex-wrap gap-3 justify-center pt-2">
                    <Button
                        onClick={() => navigate('/arena/matchmaking', {
                            state: { mode: results.mode, difficulty: results.difficulty }
                        })}
                        className="rounded-full px-6 h-10 bg-[var(--fg)] text-[var(--ink)] hover:opacity-90 transition-all text-sm font-medium"
                    >
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Play Again
                    </Button>
                    <Button
                        onClick={() => setShowCodeModal(true)}
                        variant="ghost"
                        className="rounded-full px-6 h-10 text-[var(--fg-dim)] hover:text-[var(--fg)] border border-[var(--line)] hover:border-[var(--line-strong)] transition-all text-sm"
                    >
                        <Eye className="w-4 h-4 mr-2" />
                        View Solutions
                    </Button>
                    <Button
                        onClick={() => navigate('/arena')}
                        variant="ghost"
                        className="rounded-full px-6 h-10 text-[var(--fg-dim)] hover:text-[var(--fg)] border border-[var(--line)] hover:border-[var(--line-strong)] transition-all text-sm"
                    >
                        <Home className="w-4 h-4 mr-2" />
                        Home
                    </Button>
                </div>
            </div>

            {/* ── Code Comparison Modal ── */}
            {showCodeModal && (
                <div
                    className="fixed inset-0 bg-[var(--ink)]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                    onClick={() => setShowCodeModal(false)}
                >
                    <div
                        className="bg-[var(--ink-2)] border border-[var(--line)] rounded-xl max-w-6xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between">
                            <h2 className="text-[var(--fg)] text-sm font-semibold">Code Comparison</h2>
                            <button
                                onClick={() => setShowCodeModal(false)}
                                className="text-[var(--fg-dim)] hover:text-[var(--fg)] transition-colors p-1 rounded hover:bg-[var(--wash-2)]"
                                aria-label="Close modal"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="grid md:grid-cols-2 gap-0 divide-x divide-[var(--line)] overflow-y-auto max-h-[calc(90vh-56px)]">
                            <CodePane title={`Your Code`} language={myResults.language} code={myResults.finalCode} />
                            <CodePane title="Partner's Code" language={partnerResults.language} code={partnerResults.finalCode} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

/* ── Sub-components ── */

const PerformanceRow = ({
    label, value, mono, capitalize: cap, passed, showIcon
}: {
    label: string;
    value: string;
    mono?: boolean;
    capitalize?: boolean;
    passed?: boolean;
    showIcon?: boolean;
}) => (
    <div className="flex items-center justify-between text-sm">
        <span className="text-[var(--fg-dim)]">{label}</span>
        <div className="flex items-center gap-2">
            {showIcon && (
                passed
                    ? <CheckCircle className="w-4 h-4 text-[var(--ok)]" />
                    : <XCircle className="w-4 h-4 text-[var(--bad)]" />
            )}
            <span className={`font-medium ${
                showIcon
                    ? (passed ? 'text-[var(--ok)]' : 'text-[var(--warn)]')
                    : 'text-[var(--fg)]'
            } ${mono ? 'font-mono' : ''} ${cap ? 'capitalize' : ''}`}>
                {value}
            </span>
        </div>
    </div>
);

const CodePane = ({ title, language, code }: { title: string; language: string; code: string }) => (
    <div className="flex flex-col min-h-0">
        <div className="px-4 py-2.5 border-b border-[var(--line)] flex items-center justify-between bg-[var(--wash)]">
            <h3 className="text-[var(--fg)] text-xs font-medium">{title}</h3>
            <span className="text-[var(--fg-dim)] text-xs font-mono capitalize">{language}</span>
        </div>
        <pre className="flex-1 p-4 text-xs text-[var(--fg)] font-mono overflow-auto leading-5 whitespace-pre">
            <code>{code || '// No code submitted'}</code>
        </pre>
    </div>
);

export default SessionResults;
