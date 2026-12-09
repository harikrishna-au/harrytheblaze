import GurujiClip from "@/components/GurujiClip";
import type { CoachId, GurujiMood } from "@/lib/guruji";

/** A coach's face for a section heading: the still, with the white keyed out. Decorative: the heading names the coach. */
const CoachFace = ({
  who,
  mood = "idle",
  size = 104,
}: {
  who: CoachId;
  mood?: GurujiMood;
  size?: number;
}) => (
  <div aria-hidden style={{ width: size, flex: "none" }}>
    <GurujiClip who={who} mood={mood} play={false} />
  </div>
);

export default CoachFace;
