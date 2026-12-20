import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6">
      <div className="ink-card max-w-md p-6">
        <p className="kicker">404</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold">That drop isn&apos;t on the table.</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          The page is missing. The Friday games are still on the hub.
        </p>
        <Link href="/" className="btn mt-5">
          Back to PLAYDROP
        </Link>
      </div>
    </main>
  );
}
