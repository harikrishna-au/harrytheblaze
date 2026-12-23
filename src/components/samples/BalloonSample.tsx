import { useRef, useState } from "react";
import { BALLOON_ROUNDS, isNextBalloon } from "@/lib/gameSamples";

const BalloonSample = () => {
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const [popped, setPopped] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<{ won: boolean; seconds: number } | null>(null);
  const [wins, setWins] = useState(0);
  const since = useRef(0);

  const balloons = BALLOON_ROUNDS[round];
  const last = round === BALLOON_ROUNDS.length - 1;
  const order = [...balloons].sort((a, b) => a.value - b.value);
  const answers = order.map((b) => `${b.sum} = ${b.value}`).join(", ");

  const open = (n: number) => {
    setRound(n);
    setPopped([]);
    setOutcome(null);
    since.current = performance.now();
  };
  const begin = () => {
    setStarted(true);
    setWins(0);
    open(0);
  };
  const pop = (i: number) => {
    if (outcome || popped.includes(i)) return;
    const seconds = Math.max(1, Math.round((performance.now() - since.current) / 1000));
    if (!isNextBalloon(balloons, popped, i)) return setOutcome({ won: false, seconds });
    const next = [...popped, i];
    setPopped(next);
    if (next.length === balloons.length) {
      setOutcome({ won: true, seconds });
      setWins((w) => w + 1);
    }
  };

  if (!started)
    return (
      <div>
        <p>Three rounds. Pop the balloons from the lowest answer to the highest.</p>
        <div className="ws-acts">
          <button type="button" className="ws-btn primary" onClick={begin}>
            Start the sample
          </button>
        </div>
      </div>
    );

  return (
    <div>
      <p className="font-semibold">
        Round {round + 1} of {BALLOON_ROUNDS.length}
      </p>
      <div className="gs-balloons" role="group" aria-label="Balloons">
        {balloons.map((b, i) => (
          <button
            key={b.sum}
            type="button"
            className="gs-balloon"
            aria-disabled={popped.includes(i) || !!outcome}
            data-popped={popped.includes(i) ? "" : undefined}
            onClick={() => pop(i)}
          >
            {b.sum}
            {popped.includes(i) && <span className="sr-only">, popped</span>}
          </button>
        ))}
      </div>
      <p role="status" className="ws-note">
        {!outcome
          ? popped.length
            ? `${popped.length} of 3 popped. Now the next lowest.`
            : "Pop the lowest answer first."
          : `${outcome.won ? `Correct, in ${outcome.seconds} s. Our full version allows 15 s.` : "Out of order."} ${answers}.${last ? ` You won ${wins} of ${BALLOON_ROUNDS.length} rounds.` : ""}`}
      </p>
      {outcome && (
        <div className="ws-acts">
          <button
            type="button"
            className="ws-btn primary"
            onClick={() => (last ? begin() : open(round + 1))}
          >
            {last ? "Play again" : "Next round"}
          </button>
        </div>
      )}
    </div>
  );
};

export default BalloonSample;
