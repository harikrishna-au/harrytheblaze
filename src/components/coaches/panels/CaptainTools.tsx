import { useState } from "react";
import { Link } from "react-router-dom";
import { APPLY_ITEMS, loadApply, setApplyDone } from "@/lib/applyChecklist";
import type { Snapshot } from "@/lib/coachSnapshot";

/** Captain's tools: the closest fits, and a short checklist before you apply. Both stay on this device. */
const CaptainTools = ({ snap }: { snap: Snapshot }) => {
    const [done, setDone] = useState<string[]>(loadApply);
    return (
        <>
            <section className="cp-block" aria-labelledby="cp-targets">
                <h3 id="cp-targets" className="cp-h">My targets</h3>
                {snap.fits.length ? (
                    <ol className="cp-targets">
                        {snap.fits.map((f) => (
                            <li key={f.company}>
                                <Link to={`/companies/${f.company}`} className="ws-link">{f.name}</Link>
                                <span className="ws-faint">{f.fit} out of 100</span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="ws-muted">Rate your skills and I will rank where to aim. <Link to="/coaches/captain" className="ws-link">Rate my skills</Link></p>
                )}
                <p className="ws-faint">A fit estimate from your own ratings. It is not a prediction of who selects you.</p>
            </section>

            <fieldset className="cp-block cp-checks">
                <legend className="cp-h">Before I apply</legend>
                {APPLY_ITEMS.map((it) => (
                    <label key={it.id}>
                        <input type="checkbox" checked={done.includes(it.id)} onChange={(e) => setDone(setApplyDone(it.id, e.target.checked))} />
                        <span>{it.label}</span>
                        <Link to={it.to} className="ws-link">Open</Link>
                    </label>
                ))}
            </fieldset>
        </>
    );
};

export default CaptainTools;
