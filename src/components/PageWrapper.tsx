import { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { useInShell } from "@/app/AppShell";

interface PageWrapperProps {
  children: ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
}

const PageWrapper = ({ children, showHeader = true, showFooter = true }: PageWrapperProps) => {
  const inShell = useInShell();
  return (
    <div
      className={
        inShell
          ? "flex flex-col text-foreground"
          : "min-h-screen flex flex-col bg-background text-foreground"
      }
    >
      {showHeader && <Header />}
      {/* Inside the app shell, pages start at the top: centring them vertically pushed
          the real content below the first screen on laptops. */}
      <main className={inShell ? "flex-1" : "flex-1 flex items-center justify-center"}>
        <div className={inShell ? "container mx-auto px-4 py-2" : "container mx-auto px-4 py-12"}>
          {children}
        </div>
      </main>
      {showFooter && <Footer />}
    </div>
  );
};

export default PageWrapper;
