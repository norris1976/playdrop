import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { GameArticle } from "@/components/game-article";
import { GameCanvas } from "@/components/game-canvas";
import { GameShell, LockedStage } from "@/components/game-shell";
import { JsonLd } from "@/components/json-ld";
import { games, getGame, isPlayable, stageColor } from "@/data/games";
import { gameJsonLd } from "@/lib/schema";

type Params = { slug: string };

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return { title: "Game not found" };
  return {
    title: { absolute: game.seoTitle },
    description: game.seoDescription,
    alternates: { canonical: `/games/${game.slug}` },
    openGraph: {
      title: game.seoTitle,
      description: game.seoDescription,
      url: `/games/${game.slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: game.seoTitle,
      description: game.seoDescription,
    },
  };
}

export async function generateViewport({
  params,
}: {
  params: Promise<Params>;
}): Promise<Viewport> {
  const { slug } = await params;
  const game = getGame(slug);
  return {
    themeColor: game ? stageColor(game) : "#FFF3D6",
  };
}

export default async function GamePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();
  return (
    <>
      <JsonLd data={gameJsonLd(game)} />
      <GameShell game={game}>
        {isPlayable(game) ? <GameCanvas slug={game.slug} /> : <LockedStage game={game} />}
      </GameShell>
      <GameArticle game={game} />
    </>
  );
}
