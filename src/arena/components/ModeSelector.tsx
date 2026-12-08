import { Heart, Swords, Check } from 'lucide-react';

interface ModeSelectorProps {
  selectedMode: 'friendly' | 'challenge' | null;
  onModeSelect: (mode: 'friendly' | 'challenge') => void;
}

const modes = [
  {
    id: 'friendly' as const,
    icon: Heart,
    label: 'Collaborate',
    tag: 'Friendly',
    desc: 'Solve a problem side by side. Shared editor, no clock, no rating — just two minds learning out loud.',
  },
  {
    id: 'challenge' as const,
    icon: Swords,
    label: 'Compete',
    tag: 'Ranked',
    desc: 'First to pass every test wins. Timed, rated, head-to-head. Climb the leaderboard one duel at a time.',
  },
];

export const ModeSelector = ({ selectedMode, onModeSelect }: ModeSelectorProps) => {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2" role="group" aria-label="Choose how to play">
      {modes.map((mode) => {
        const active = selectedMode === mode.id;
        const Icon = mode.icon;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onModeSelect(mode.id)}
            aria-pressed={active}
            className="group relative min-h-40 overflow-hidden rounded-xl p-5 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fg)] active:translate-y-0"
            style={{
              background: 'var(--panel)',
              border: `2px solid ${active ? 'var(--coral)' : 'var(--line-strong)'}`,
              boxShadow: active ? '4px 4px 0 var(--coral)' : '3px 3px 0 var(--line)',
            }}
          >

            {active && (
              <span
                className="absolute top-4 right-4 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ background: 'var(--coral)', color: 'var(--fg)' }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}

            <div
              className="relative mb-3 flex h-10 w-10 items-center justify-center rounded-lg"
              style={{
                background: active ? 'var(--coral)' : 'var(--wash-2)',
                color: 'var(--fg)',
              }}
            >
              <Icon className="h-5 w-5" />
            </div>

            <div className="mb-1.5 flex items-center gap-2">
              <h3 className="font-display text-xl font-bold text-[var(--fg)]">{mode.label}</h3>
              <span
                className="rounded-full border border-[var(--line-strong)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              >
                {mode.tag}
              </span>
            </div>
            <p className="text-sm text-[var(--fg-dim)] leading-relaxed">{mode.desc}</p>
          </button>
        );
      })}
    </div>
  );
};
