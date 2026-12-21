import Link from "next/link";
import { nextPlayableGame } from "@/data/games";

export function PlayNextLink({ slug }: { slug: string }) {
  const next = nextPlayableGame(slug);
  if (!next || next.slug === slug) return null;
  return (
    <Link href={`/games/${next.slug}`} className="btn btn-tiny btn-lemon">
      Play next: {next.title}
    </Link>
  );
}
