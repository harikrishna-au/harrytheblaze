import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { AskUseful, mayAskUseful } from "@/study/Ask";
import "./app.css";
import "@/study/classic.css";

/** Lets a page or the old Header/Footer know it is already inside the shell. */
const ShellContext = createContext<{ setNative: (v: boolean) => void } | null>(null);
export const useInShell = () => useContext(ShellContext) !== null;

/** After a finished practice: the way back, in the page itself so nothing covers the result. */
function AfterPractice({ pathname }: { pathname: string }) {
  const [asking] = useState(mayAskUseful);
  const [finishedOn, setFinishedOn] = useState<string | null>(null);
  useEffect(() => {
    const onRecorded = () => setFinishedOn(window.location.pathname);
    window.addEventListener("hb:activity-recorded", onRecorded);
    return () => window.removeEventListener("hb:activity-recorded", onRecorded);
  }, []);
  if (finishedOn !== pathname) return null;
  return (
    <section className="ws-after" aria-labelledby="after-h">
      <h2 id="after-h" className="ws-h2">
        Saved to your progress
      </h2>
      <div className="ws-acts">
        <Link to="/today" className="ws-btn primary">
          Back to Home
        </Link>
        <Link to="/practice" className="ws-btn">
          Practise something else
        </Link>
      </div>
      {asking && <AskUseful about="a game or round" />}
    </section>
  );
}

/**
 * The part of the frame that holds pages built before the study flow. The menus around it are the study
 * flow's own (src/study/ui.tsx); this only gives the page its older styles and components.
 */
export function ClassicStage({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [native, setNative] = useState(false);
  const [ctx] = useState(() => ({ setNative }));
  return (
    <ShellContext.Provider value={ctx}>
      <div className="ws st-classic" data-theme="light">
        <div className={`ws-main${native ? "" : " ws-legacy"}`}>
          {children}
          <AfterPractice pathname={pathname} />
        </div>
      </div>
    </ShellContext.Provider>
  );
}

/** Pages built for the shell render this themselves. It marks the page as native and renders its children. */
export default function AppShell({ children }: { children: ReactNode }) {
  const outer = useContext(ShellContext);
  useLayoutEffect(() => {
    if (!outer) return;
    outer.setNative(true);
    return () => outer.setNative(false);
  }, [outer]);
  if (outer) return <>{children}</>;
  return <ClassicStage>{children}</ClassicStage>;
}
