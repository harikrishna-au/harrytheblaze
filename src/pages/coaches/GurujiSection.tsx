import CoachRead from "@/components/coaches/CoachRead";

/** Guruji reads the practice already on this device. The plan is optional, not a form to fill first. */
const GurujiSection = () => (
  <section className="ws-coach" aria-labelledby="guruji-title">
    <div className="ws-coach-body">
      <h2 id="guruji-title" className="ws-h2">
        Today's read
      </h2>
      <CoachRead who="guruji" />
    </div>
  </section>
);

export default GurujiSection;
