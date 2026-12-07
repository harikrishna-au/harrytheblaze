import { Link } from "react-router-dom";
import { SKILL_ORDER, type Snapshot } from "@/lib/coachSnapshot";

/** Guruji's tools: where each skill stands, and one tap to practise it. */
const GurujiTools = ({ snap }: { snap: Snapshot }) => (
    <section className="cp-block" aria-labelledby="cp-skills">
        <h3 id="cp-skills" className="cp-h">My skills</h3>
        {snap.ratings ? (
            <ul className="cp-skills">
                {SKILL_ORDER.map((s) => {
                    const r = snap.ratings![s];
                    const info = snap.skillInfo[s];
                    return (
                        <li key={s}>
                            <span className="cp-skill-name">{info.label}</span>
                            <span className="cp-meter" role="img" aria-label={`${r} out of 5`}>
                                {[1, 2, 3, 4, 5].map((n) => <i key={n} data-on={n <= r ? "1" : "0"} />)}
                            </span>
                            <Link to={info.to} className="ws-link">Practise</Link>
                        </li>
                    );
                })}
            </ul>
        ) : (
            <p className="ws-muted">Rate yourself on the six skills and I will show where to start. <Link to="/plan" className="ws-link">Rate my skills</Link></p>
        )}
        <p className="ws-faint">These come from your own ratings. They are how you feel, not a test score.</p>
    </section>
);

export default GurujiTools;
