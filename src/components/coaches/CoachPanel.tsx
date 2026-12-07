import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import CoachFace from "@/components/coaches/CoachFace";
import GurujiTools from "@/components/coaches/panels/GurujiTools";
import CaptainTools from "@/components/coaches/panels/CaptainTools";
import BuddyTools from "@/components/coaches/panels/BuddyTools";
import { COACHES } from "@/lib/coaches";
import type { Brief } from "@/lib/coachBrains";
import type { Snapshot } from "@/lib/coachSnapshot";
import type { CoachId } from "@/lib/guruji";

type Props = { who: CoachId; snap: Snapshot; brief: Brief; onClose: () => void };

/**
 * The side panel a coach opens when you tap them: what they see right now, their own tools, and the next steps.
 * A drawer on desktop, a sheet on phones. Everything on it comes from plain rules and the student's own activity.
 */
const CoachPanel = ({ who, snap, brief, onClose }: Props) => {
    const root = useRef<HTMLElement>(null);
    const c = COACHES[who];
    const theme = (() => { try { return localStorage.getItem("htb_theme") === "dark" ? "dark" : "light"; } catch { return "light"; } })();

    useEffect(() => { root.current?.focus(); }, []);

    return (
        <section
            ref={root}
            role="dialog"
            aria-modal="false"
            aria-labelledby={`cp-title-${who}`}
            tabIndex={-1}
            data-coach-panel
            data-theme={theme}
            className="ws cp-panel"
            onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
        >
            <header className="cp-head">
                <CoachFace who={who} size={64} />
                <div>
                    <p className="ws-kicker">{c.role}</p>
                    <h2 id={`cp-title-${who}`} className="ws-h2">{c.name}</h2>
                </div>
                <button type="button" className="cp-close" onClick={onClose} aria-label={`Close ${c.name}'s panel`}><X aria-hidden size={18} /></button>
            </header>

            <div className="cp-body">
                <section className="cp-now" aria-label="Right now">
                    <h3>{brief.headline}</h3>
                    {brief.lines.map((l) => <p key={l}>{l}</p>)}
                </section>

                {who === "guruji" && <GurujiTools snap={snap} />}
                {who === "captain" && <CaptainTools snap={snap} />}
                {who === "buddy" && <BuddyTools snap={snap} />}

                <section className="cp-block" aria-labelledby="cp-next">
                    <h3 id="cp-next" className="cp-h">Next</h3>
                    <ul className="cp-actions">
                        {brief.actions.map((a) => <li key={a.to + a.label}><Link to={a.to} onClick={onClose} className="ws-link">{a.label}</Link></li>)}
                    </ul>
                </section>
            </div>

            <footer className="cp-foot">
                <Link to={`/coaches/${c.slug}`} onClick={onClose} className="ws-link">Open {c.name}'s page for an AI note</Link>
                <p className="ws-faint">Plain rules wrote this panel, from your own activity on this device.</p>
            </footer>
        </section>
    );
};

export default CoachPanel;
