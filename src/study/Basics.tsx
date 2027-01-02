import { ChevronRight } from "lucide-react";

/** For students who find logical questions hard: one way in for each common type, easiest first. */
const PATTERNS = [
  {
    name: "Number series",
    how: "Write the gap between each pair of numbers. The gaps often have a simpler pattern.",
    ask: "5, 8, 13, 20, 29, ?",
    answer: "The gaps are 3, 5, 7 and 9. The next gap is 11, so the answer is 40.",
  },
  {
    name: "Letter codes",
    how: "Compare the first letters, count how far they moved, then check it on the second letter.",
    ask: "CAT is written as DBU. How is DOG written?",
    answer: "Every letter moves one ahead: D to E, O to P, G to H. The answer is EPH.",
  },
  {
    name: "Directions",
    how: "Draw each walk as a line on paper. Keep north at the top.",
    ask: "You walk 3 km east, turn left and walk 4 km. How far are you from the start?",
    answer:
      "A left turn from east is north. The lines make a right angle with sides 3 and 4: 5 km.",
  },
  {
    name: "Family relations",
    how: "Start from the last person named and work back, one step at a time.",
    ask: "Anu’s mother is Ravi’s sister. Who is Ravi to Anu?",
    answer: "Ravi is the brother of Anu’s mother, so he is her uncle.",
  },
  {
    name: "Statements",
    how: "Ask “can I draw it so that this is false?” If you can, it does not have to be true.",
    ask: "All cats are animals. Some animals are black. Must some cats be black?",
    answer: "No. The black animals could all be dogs, so nothing is certain about cats.",
  },
];

export function ReasoningBasics({ open }: { open: boolean }) {
  return (
    <section id="basics" className="st-card quiet" aria-labelledby="basics-h">
      <div className="st-tight">
        <h2 id="basics-h">Find logical questions hard? Start here</h2>
        <p className="st-small">
          Five common types, easiest first. Try each one, open it to check, then do the warm-up set.
        </p>
      </div>
      <ol className="st-list">
        {PATTERNS.map((x, i) => (
          <li key={x.name}>
            <details className="st-details" open={open && i === 0}>
              <summary>
                <ChevronRight aria-hidden="true" />
                <span>
                  {i + 1}. {x.name}
                </span>
              </summary>
              <div className="bs-body">
                <p>{x.how}</p>
                <p>
                  <strong>{x.ask}</strong>
                </p>
                <details className="bs-answer">
                  <summary>Show the answer</summary>
                  <p>{x.answer}</p>
                </details>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
