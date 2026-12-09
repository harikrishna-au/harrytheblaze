/** Ink backdrop for the arena screens: a faint dot grid with a warm red-orange glow and a yellow one. */
const BackgroundEffects = () => (
  <div
    className="arena-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    style={{ background: "var(--ink)" }}
  >
    <div
      className="absolute inset-0 opacity-[0.5]"
      style={{
        backgroundImage: "radial-gradient(var(--dot) 1px, transparent 1px)",
        backgroundSize: "26px 26px",
        maskImage: "radial-gradient(ellipse 80% 70% at 50% 20%, #000 30%, transparent 80%)",
        WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 20%, #000 30%, transparent 80%)",
      }}
    />
    <div
      className="arena-aurora ct-drift"
      style={{
        top: "-14%",
        left: "-8%",
        width: "46vw",
        height: "46vw",
        background: "rgba(244,182,63,0.13)",
      }}
    />
    <div
      className="arena-aurora ct-drift-slow"
      style={{
        bottom: "-18%",
        right: "-10%",
        width: "50vw",
        height: "50vw",
        background: "rgba(229,67,45,0.15)",
      }}
    />
  </div>
);

export default BackgroundEffects;
