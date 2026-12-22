import { useCallback, useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any -- the Web Speech API has no built-in types */
const engine = () =>
  typeof window === "undefined"
    ? null
    : ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null);

/** Turns speech into text and hands the whole text so far to `onText`. */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<any>(null);
  const handler = useRef(onText);
  handler.current = onText;

  useEffect(
    () => () => {
      if (rec.current) rec.current.onresult = rec.current.onend = rec.current.onerror = null;
      rec.current?.abort();
    },
    [],
  );

  const start = useCallback((before = "") => {
    const Engine = engine();
    if (!Engine || rec.current) return;
    const r = new Engine();
    r.lang = "en-IN";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e: any) => {
      const parts: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const piece = String(e.results[i][0].transcript).trim();
        // Some Android phones resend the growing sentence as a new result each time.
        if (parts.length && piece.startsWith(parts[parts.length - 1])) parts.pop();
        if (piece) parts.push(piece);
      }
      handler.current([before.trim(), ...parts].filter(Boolean).join(" "));
    };
    r.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone access is off. Allow it in your browser, or type instead."
          : "Speech to text stopped working. Try again, or type instead.",
      );
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    setError("");
    try {
      r.start();
      rec.current = r;
      setListening(true);
    } catch {
      setError("Could not start the microphone. You can type instead.");
    }
  }, []);
  const stop = useCallback(() => rec.current?.stop(), []);

  return { supported: !!engine(), listening, error, start, stop };
}
