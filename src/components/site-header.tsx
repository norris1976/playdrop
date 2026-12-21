import Link from "next/link";
import { DropletIcon, Wordmark } from "@/components/brand-mark";

export function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-40 border-b-[3px] border-ink bg-butter"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-1.5" aria-label="PLAYDROP home">
          <DropletIcon className="h-8 w-8 shrink-0" />
          <Wordmark />
        </Link>
        <nav aria-label="Primary" className="flex shrink-0 items-center gap-2">
          <Link href="/archive" className="btn btn-tiny btn-ghost px-3">
            Archive
          </Link>
          <Link href="/#newsletter" className="sticker sticker-link bg-lemon">
            Fri drop
          </Link>
        </nav>
      </div>
    </header>
  );
}
