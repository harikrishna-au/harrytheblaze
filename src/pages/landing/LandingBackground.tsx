/** Soft flame and pine light behind the sign-in card, as on the landing page. */
export const LandingBackground = () => (
  <div
    className="pointer-events-none absolute inset-0"
    aria-hidden
    style={{
      background:
        "radial-gradient(46% 60% at 88% 14%, rgba(244,88,31,0.17), transparent 70%), radial-gradient(38% 44% at 4% 94%, rgba(31,77,67,0.07), transparent 70%)",
    }}
  />
);
