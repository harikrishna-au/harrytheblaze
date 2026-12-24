import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { Face } from "./Face";
import { markTourSeen, setTour, useGuru } from "./store";

const VOICE = "gu_voice_v1";
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
const PAD = 8;
const GAP = 16;

const visible = (selector?: string): HTMLElement | null => {
  if (!selector) return null;
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
  }
  return null;
};

/**
 * Guruji's walk. He opens the page, lights up one part of it and says what it is for. The card is a modal
 * dialog, so the keyboard stays with it and Escape ends the walk; the page behind only fades, it never goes dark.
 */
export function Tour() {
  const { tour } = useGuru();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const card = useRef<HTMLDialogElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [voice, setVoice] = useState(() => {
    try {
      return canSpeak && localStorage.getItem(VOICE) === "1";
    } catch {
      return false;
    }
  });
  const stop = tour?.stops[tour.at];
  const here = !stop?.to || stop.to === pathname;

  const end = useCallback(
    (finished: boolean) => {
      if (canSpeak) window.speechSynthesis.cancel();
      track("guru_tour", { step: finished ? "done" : "stop", at: tour?.at ?? 0 });
      markTourSeen();
      setTour(null);
    },
    [tour?.at],
  );

  useEffect(() => {
    const d = card.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Each stop opens its own page. Leaving with the browser's Back button is undone by the next stop.
  useEffect(() => {
    if (stop?.to && stop.to !== pathname) nav(stop.to);
    // Only when the stop changes: the student may have pressed Back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop]);

  // Keep the light on the part he is talking about, and the card beside it, while the page loads and settles.
  useLayoutEffect(() => {
    const d = card.current;
    const l = light.current;
    if (!stop || !d || !l) return;
    let el: HTMLElement | null = null;
    let frame = 0;
    let found = 0;
    let last = "";
    const phone = window.matchMedia("(max-width: 719px)").matches;

    const place = () => {
      frame = requestAnimationFrame(place);
      if (!el || !el.isConnected) {
        el = here ? visible(stop.target) : null;
        if (el) found = performance.now();
      }
      // A page that has just opened jumps to its top, so hold the part in view until that has settled.
      if (el && performance.now() - found < 700 && getComputedStyle(el).position !== "fixed") {
        const r = el.getBoundingClientRect();
        const spare = (innerHeight - r.height) / 2;
        const top = phone ? 72 : spare >= d.offsetHeight + GAP * 2 ? spare : 32;
        if (Math.abs(r.top - top) > 2)
          window.scrollTo({ top: scrollY + r.top - top, behavior: "instant" });
      }
      const cw = d.offsetWidth;
      const ch = d.offsetHeight;
      const r = el?.getBoundingClientRect();
      const key = r
        ? [r.x, r.y, r.width, r.height, cw, ch, innerWidth, innerHeight].join()
        : `none,${cw},${ch}`;
      if (key === last) return;
      last = key;

      if (!r) {
        l.dataset.on = "false";
        d.style.left = `${(innerWidth - cw) / 2}px`;
        d.style.top = `${phone ? innerHeight - ch - 12 : (innerHeight - ch) / 2}px`;
        return;
      }
      const x1 = Math.max(4, r.left - PAD);
      const y1 = Math.max(4, r.top - PAD);
      const x2 = Math.min(innerWidth - 4, r.right + PAD);
      const y2 = Math.min(innerHeight - 4, r.bottom + PAD);
      l.dataset.on = "true";
      l.style.cssText = `left:${x1}px;top:${y1}px;width:${Math.max(0, x2 - x1)}px;height:${Math.max(0, y2 - y1)}px`;

      let left: number;
      let top: number;
      if (phone) {
        left = (innerWidth - cw) / 2;
        const below = innerHeight - y2;
        top = below >= ch + GAP || y1 < innerHeight / 2 ? innerHeight - ch - 12 : 12;
      } else if (innerHeight - y2 >= ch + GAP * 2) {
        left = x1;
        top = y2 + GAP;
      } else if (y1 >= ch + GAP * 2) {
        left = x1;
        top = y1 - ch - GAP;
      } else if (innerWidth - x2 >= cw + GAP * 2) {
        left = x2 + GAP;
        top = y1;
      } else if (x1 >= cw + GAP * 2) {
        left = x1 - cw - GAP;
        top = y1;
      } else {
        // The part fills the window: sit in its bottom corner.
        left = x2 - cw - GAP;
        top = innerHeight - ch - GAP;
      }
      d.style.left = `${Math.min(Math.max(12, left), innerWidth - cw - 12)}px`;
      d.style.top = `${Math.min(Math.max(12, top), innerHeight - ch - 12)}px`;
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [stop, here]);

  // Focus moves to the new heading, so a screen reader reads each stop.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stop]);

  useEffect(() => {
    if (!voice || !stop) return;
    const u = new SpeechSynthesisUtterance(`${stop.title}. ${stop.body}`);
    u.lang = "en-IN";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [voice, stop]);

  if (!tour || !stop) return null;
  const last = tour.at + 1 >= tour.stops.length;
  const move = (by: number) => setTour({ ...tour, at: tour.at + by });

  return (
    <>
      <div className="gu-light" ref={light} data-on="false" aria-hidden="true" />
      <dialog
        ref={card}
        className="gu-stop"
        aria-labelledby="gu-stop-h"
        aria-describedby="gu-stop-b"
        onCancel={(e) => {
          e.preventDefault();
          end(false);
        }}
      >
        <div className="gu-stop-top">
          <Face size={56} mood={stop.mood ?? "point"} play key={tour.at} />
          <p className="st-small">
            {tour.at + 1} of {tour.stops.length}
          </p>
          {canSpeak && (
            <button
              type="button"
              className="gu-x"
              aria-pressed={voice}
              aria-label="Read aloud"
              title="Read aloud"
              onClick={() => {
                try {
                  localStorage.setItem(VOICE, voice ? "0" : "1");
                } catch {
                  /* only for this visit */
                }
                setVoice(!voice);
              }}
            >
              {voice ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </button>
          )}
          <button
            type="button"
            className="gu-x"
            aria-label="End the tour"
            onClick={() => end(false)}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <h2 id="gu-stop-h" ref={heading} tabIndex={-1}>
          {stop.title}
        </h2>
        <p id="gu-stop-b">{stop.body}</p>
        <progress
          className="gu-bar"
          value={tour.at + 1}
          max={tour.stops.length}
          aria-label="Tour progress"
        />
        <div className="gu-stop-acts">
          {tour.at > 0 && (
            <button type="button" className="st-btn" onClick={() => move(-1)}>
              <ArrowLeft aria-hidden="true" /> Back
            </button>
          )}
          {last && tour.kind === "site" && stop.to === "/companies" ? (
            <Link to="/signup" className="st-btn main" onClick={() => end(true)}>
              Create a free account
            </Link>
          ) : (
            <button
              type="button"
              className="st-btn main"
              onClick={() => (last ? end(true) : move(1))}
            >
              {last ? "Got it" : "Next"} {!last && <ArrowRight aria-hidden="true" />}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
