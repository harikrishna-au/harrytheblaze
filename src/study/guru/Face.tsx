import GurujiClip from "@/components/GurujiClip";
import type { GurujiMood } from "@/lib/guruji";

export type GuruMood = GurujiMood;

/** Guruji's face in a round frame. Decorative: the text beside it says who is talking. */
export function Face({
  mood = "idle",
  size = 48,
  play = false,
  loop = false,
  nonce,
  onEnd,
  bare = false,
}: {
  mood?: GuruMood;
  size?: number;
  play?: boolean;
  loop?: boolean;
  /** Changes to play the same move again. */
  nonce?: number;
  onEnd?: () => void;
  /** Standing on his own, without the round frame. */
  bare?: boolean;
}) {
  return (
    <span
      className={bare ? "gu-face bare" : "gu-face"}
      style={{ inlineSize: size, blockSize: size }}
      aria-hidden="true"
    >
      <GurujiClip mood={mood} play={play} loop={loop} nonce={nonce} onEnd={onEnd} />
    </span>
  );
}
