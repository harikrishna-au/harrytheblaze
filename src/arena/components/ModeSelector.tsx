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
    accent: 'var(--teal)',
    accentBright: 'var(--teal-bright)',
    glow: 'rgba(244,182,63,0.5)',
  },
  {
    id: 'challenge' as const,
    icon: Swords,
    label: 'Compete',
    tag: 'Ranked',
    desc: 'First to pass every test wins. Timed, rated, head-to-head. Climb the leaderboard one duel at a time.',
    accent: 'var(--coral)',
    accentBright: 'var(--coral-bright)',
    glow: 'rgba(229,67,45,0.5)',
  },
];

export const ModeSelector = ({ selectedMode, onModeSelect }: ModeSelectorProps) => {
  return (
    <div className="grid sm:grid-cols-2 gap-5 max-w-2xl mx-auto">
      {modes.map((mode) => {
        const active = selectedMode === mode.id;
        const Icon = mode.icon;
        return (
          <button
            key={mode.id}
            onClick={() => onModeSelect(mode.id)}
            className="group relative text-left rounded-2xl p-6 transition-all duration-300 active:scale-[0.98] overflow-hidden"
            style={{
              background: 'var(--panel)',
              border: '2px solid var(--fg)',
              boxShadow: active ? '6px 6px 0 var(--coral)' : '4px 4px 0 var(--line)',
            }}
          >

            {/* selected check */}
            {active && (
              <span
                className="absolute top-4 right-4 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ background: 'var(--coral)', color: '#130E0B' }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}

            <div
              className="relative w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all duration-300"
              style={{
                background: active ? 'var(--coral)' : 'var(--wash-2)',
                color: active ? '#130E0B' : 'var(--fg-dim)',
              }}
            >
              <Icon className="w-6 h-6" />
            </div>

            <div className="flex items-center gap-2 mb-1.5">
              <h3 className="font-display text-xl font-bold text-[var(--fg)]">{mode.label}</h3>
              <span
                className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full"
                style={{ color: 'var(--fg)', border: '1px solid var(--line-strong)' }}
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
