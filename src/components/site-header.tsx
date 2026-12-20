import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight">
          PLAYDROP
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-3 text-sm font-medium sm:gap-6">
          <Link href="/#spotlight" className="hover:underline">
            <span className="sm:hidden">This week</span>
            <span className="hidden sm:inline">Game of the Week</span>
          </Link>
          <Link href="/archive" className="hover:underline">
            Archive
          </Link>
          <Link href="/#newsletter" className="hover:underline">
            Newsletter
          </Link>
        </nav>
      </div>
    </header>
  );
}
