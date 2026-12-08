import { arenaFetch } from '@/arena/lib/arenaFetch';
import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '@/arena/context/AuthContext';
import { API_ENDPOINTS } from '@/arena/lib/api';
import { Trophy, Flame, ArrowLeft, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import BackgroundEffects from '@/arena/components/BackgroundEffects';

type Period = 'all' | 'month' | 'week';

interface LeaderboardEntry {
    rank: number;
    userId: string;
    displayName: string;
    rating: number;
    peakRating: number;
    tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
    wins: number;
    losses: number;
    streak: number;
}

const tierColors: Record<LeaderboardEntry['tier'], string> = {
    Bronze: 'text-[var(--amber)]',
    Silver: 'text-[var(--silver)]',
    Gold: 'text-[var(--warn)]',
    Platinum: 'text-[var(--cool)]',
    Diamond: 'text-[var(--violet)]',
};

const periods: { key: Period; label: string }[] = [
    { key: 'all', label: 'All Time' },
    { key: 'month', label: 'This Month' },
    { key: 'week', label: 'This Week' },
];

const rankBadge = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
};

const Leaderboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [period, setPeriod] = useState<Period>('all');
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        const fetchLeaderboard = async () => {
            setLoading(true);
            try {
                const res = await arenaFetch(
                    `${API_ENDPOINTS.LEADERBOARD}?scope=global&period=${period}&limit=50`,
                    { credentials: 'include' },
                );
                if (!res.ok) throw new Error('Failed to load leaderboard');
                const data = await res.json();
                if (!cancelled) setEntries(data.entries ?? []);
            } catch {
                if (!cancelled) toast.error('Failed to load leaderboard');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        fetchLeaderboard();
        return () => { cancelled = true; };
    }, [period]);

    return (
        <div className="relative min-h-screen overflow-x-hidden">
            <BackgroundEffects />

            <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-8 pt-10 space-y-6">
                {/* Back button */}
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="group flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--fg-dim)] transition-colors hover:text-[var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fg)]"
                >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                    Back
                </button>

                {/* Title */}
                <div className="flex items-center gap-3 animate-fade-in">
                    <Trophy className="w-8 h-8 text-[var(--warn)]" />
                    <h1 className="text-3xl font-black text-foreground tracking-tight">Leaderboard</h1>
                </div>

                {/* Period tabs */}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Leaderboard time range">
                    {periods.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setPeriod(key)}
                            aria-pressed={period === key}
                            className={`min-h-11 px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fg)]
                                ${period === key
                                    ? 'bg-[var(--fg)] border-[var(--fg)] text-[var(--panel)]'
                                    : 'bg-[var(--panel)] border-[var(--line)] text-[var(--fg-dim)] hover:border-[var(--fg)] hover:text-[var(--fg)]'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {/* Table */}
                <div className="rounded-xl bg-[var(--panel)] border border-[var(--line)] backdrop-blur-xl overflow-x-auto animate-fade-in">
                  <div className="min-w-[540px]">
                    <div className="grid grid-cols-[3rem_1fr_5rem_4.5rem_3.5rem] gap-2 px-4 py-2.5 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-[var(--line)]">
                        <span>Rank</span>
                        <span>Player</span>
                        <span className="text-right">Rating</span>
                        <span className="text-right">W / L</span>
                        <span className="text-right">Streak</span>
                    </div>

                    {loading && (
                        <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground text-sm">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Loading rankings…
                        </div>
                    )}

                    {!loading && entries.length === 0 && (
                        <div className="py-10 text-center text-muted-foreground text-sm">
                            No rated matches {period !== 'all' ? 'in this period ' : ''}yet — play a challenge match to get ranked!
                        </div>
                    )}

                    {!loading && entries.map((entry) => {
                        const isMe = entry.userId === user?.id;
                        return (
                            <div
                                key={entry.userId}
                                className={`grid grid-cols-[3rem_1fr_5rem_4.5rem_3.5rem] gap-2 items-center px-4 py-2.5 text-sm border-b border-[var(--line)] last:border-b-0
                                    ${isMe ? 'bg-[var(--wash)] border-l-2 border-l-[var(--fg)]' : 'hover:bg-[var(--wash-2)]'}`}
                            >
                                <span className="font-mono text-muted-foreground">{rankBadge(entry.rank)}</span>
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Avatar className="h-7 w-7 shrink-0">
                                        <AvatarFallback className="bg-primary/20 text-primary text-xs border border-primary/30">
                                            {entry.displayName.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className={`truncate ${isMe ? 'text-[var(--fg)] font-semibold' : 'text-foreground'}`}>
                                        {entry.displayName}{isMe && <span className="text-muted-foreground text-xs ml-1.5">(you)</span>}
                                    </span>
                                </div>
                                <span className="text-right tabular-nums">
                                    <span className="font-semibold">{entry.rating}</span>
                                    <span className={`block text-[10px] ${tierColors[entry.tier]}`}>{entry.tier}</span>
                                </span>
                                <span className="text-right tabular-nums text-muted-foreground">
                                    <span className="text-[var(--ok)]">{entry.wins}</span>
                                    {' / '}
                                    <span className="text-[var(--bad)]">{entry.losses}</span>
                                </span>
                                <span className="text-right tabular-nums">
                                    {entry.streak > 0 ? (
                                        <span className="inline-flex items-center gap-0.5 text-[var(--hot)]">
                                            <Flame className="w-3.5 h-3.5" />{entry.streak}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">—</span>
                                    )}
                                </span>
                            </div>
                        );
                    })}
                  </div>
                </div>
            </div>
        </div>
    );
};

export default Leaderboard;
