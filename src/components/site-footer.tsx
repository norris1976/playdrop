import Link from "next/link";
import { Wordmark } from "@/components/brand-mark";

export function SiteFooter() {
  return (
    <footer
      className="bg-ink text-butter"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <Wordmark invert className="text-4xl sm:text-5xl" />
          <p className="mt-2 text-sm font-extrabold text-butter">A new tiny game every Friday.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-4 text-sm font-extrabold">
          <Link href="/archive" className="underline decoration-butter/40 underline-offset-4">
            Archive
          </Link>
          <Link href="/#newsletter" className="underline decoration-butter/40 underline-offset-4">
            Friday letter
          </Link>
        </nav>
      </div>
    </footer>
  );
}
