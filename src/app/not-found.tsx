import Link from "next/link";
import { DropletIcon, Wordmark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div className="arcade-card max-w-md p-6 text-center">
        <div className="flex items-center justify-center gap-2">
          <DropletIcon className="h-8 w-8" />
          <Wordmark />
        </div>
        <p className="kicker mt-4">404</p>
        <h1 className="mt-2 font-serif text-4xl leading-none">This cabinet is empty</h1>
        <p className="mt-3 text-sm font-bold leading-relaxed text-ink-soft">
          That page isn&apos;t in the arcade. Friday&apos;s games are still on the hub.
        </p>
        <Link href="/" className="btn mt-5">
          Back to PLAYDROP
        </Link>
      </div>
    </main>
  );
}
