import type { Metadata } from "next";
import { ArchiveBrowser } from "@/components/archive-browser";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WeeklyFormatNote } from "@/components/weekly-format-note";
import { games, lockedDropExample } from "@/data/games";
import { archiveBreadcrumbJsonLd, collectionJsonLd } from "@/lib/schema";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Archive",
  description:
    "Every PLAYDROP weekly drop. SKIM, ONE CUT, and NIGHT SIGNAL stay unlocked. Later games lock in the archive when their week ends.",
  alternates: { canonical: "/archive" },
  openGraph: {
    title: `Archive · ${SITE_NAME}`,
    description:
      "The PLAYDROP archive of tiny weekly browser games, including the permanently unlocked launch collection.",
    url: "/archive",
  },
};

export default function ArchivePage() {
  return (
    <>
      <JsonLd data={collectionJsonLd(games)} />
      <JsonLd data={archiveBreadcrumbJsonLd()} />
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="kicker">All drops</p>
        <h1 className="mt-2 font-serif text-5xl tracking-wide sm:text-6xl">Archive</h1>
        <p className="mt-4 max-w-2xl text-base font-extrabold leading-relaxed text-ink-soft">
          One tiny game each Friday. During its week it is free to play. After that, a normal drop stays here and the
          cabinet locks. The Launch Collection never locks.
        </p>
        <div className="mt-8">
          <WeeklyFormatNote />
        </div>
        <div className="mt-8">
          <ArchiveBrowser games={games} lockedExample={lockedDropExample} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
