import { Link } from "react-router-dom";

/** The one disclaimer for the whole site. Pages and footers render this instead of writing their own. */
export const LEGAL_NOTE =
  "Independent practice platform. Not affiliated with, endorsed by or sponsored by Infosys, TCS, Wipro, Accenture, Cognizant, Capgemini, HCLTech or any other company. Company names are used only to describe what the practice prepares you for. Questions are original or compiled from public discussions and candidate reports. Hiring processes change, so check each company's official notice. We cannot promise a selection or a package.";

export const LegalNote = ({ className = "" }: { className?: string }) => (
  <p className={`text-xs leading-relaxed text-[var(--color-ink)]/60 ${className}`}>
    {LEGAL_NOTE}{" "}
    <Link to="/terms" className="underline underline-offset-2">
      Terms and takedown requests
    </Link>
    {" · "}
    <Link to="/privacy" className="underline underline-offset-2">
      Privacy
    </Link>
  </p>
);

export default LegalNote;
