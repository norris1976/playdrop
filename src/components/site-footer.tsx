import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="font-serif text-2xl font-semibold">PLAYDROP</p>
          <p className="mt-1 max-w-md text-sm text-ink-soft">
            One tiny browser game, every Friday. Free to play. No download, no account.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          <Link href="/archive" className="underline decoration-ink/30 underline-offset-4">
            Archive
          </Link>
          <Link href="/#newsletter" className="underline decoration-ink/30 underline-offset-4">
            Friday letter
          </Link>
          <p className="text-ink-soft">Fraunces &amp; Space Grotesk</p>
        </div>
      </div>
    </footer>
  );
}
