import BuntyStatus from "@/components/BuntyStatus";

/** Shown while a page's own code is downloading. */
export default function PageLoading() {
  return (
    <BuntyStatus
      state="loading"
      title="Opening the page"
      description="Bunty is getting it ready."
      className="min-h-[60vh]"
    />
  );
}
