import { useInShell } from "@/app/AppShell";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import LegalNote from "@/components/LegalNote";

const LINKS = [
  { label: "About", to: "/about" },
  { label: "Terms", to: "/terms" },
  { label: "Privacy", to: "/privacy" },
  { label: "Refund Policy", to: "/refund" },
  { label: "Blog", to: "/blog" },
];

const FooterBar = () => (
  <footer className="bg-background">
    <Separator />
    <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-4 sm:flex-row sm:px-6">
      <p className="text-xs text-muted-foreground">
        © 2026 <span className="font-semibold text-foreground">you’re selected</span>
      </p>
      <nav aria-label="Footer" className="flex flex-wrap items-center justify-center">
        {LINKS.map(({ label, to }) => (
          <Button
            key={to}
            asChild
            variant="link"
            className="h-11 px-3 text-xs text-muted-foreground hover:text-foreground"
          >
            <Link to={to}>{label}</Link>
          </Button>
        ))}
      </nav>
    </div>
    <LegalNote className="container mx-auto px-4 pb-4 text-center sm:px-6" />
  </footer>
);

/** The shell already carries the legal note, so the footer only shows outside it. */
const Footer = () => (useInShell() ? null : <FooterBar />);

export default Footer;
