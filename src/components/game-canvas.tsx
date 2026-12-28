"use client";

import dynamic from "next/dynamic";

function GameLoading({ label }: { label: string }) {
  return (
    <div className="grid h-full place-items-center">
      <p className="kicker">{label}</p>
    </div>
  );
}

const SkimGame = dynamic(() => import("@/games/skim/SkimGame"), {
  ssr: false,
  loading: () => <GameLoading label="Setting the lake" />,
});

const OneCutGame = dynamic(() => import("@/games/one-cut/OneCutGame"), {
  ssr: false,
  loading: () => <GameLoading label="Laying the paper" />,
});

const NightSignalGame = dynamic(() => import("@/games/night-signal/NightSignalGame"), {
  ssr: false,
  loading: () => <GameLoading label="Lighting the chart" />,
});

const SugarlineGame = dynamic(() => import("@/games/sugarline/SugarlineGame"), {
  ssr: false,
  loading: () => <GameLoading label="Lining the highway" />,
});

const views = {
  skim: SkimGame,
  "one-cut": OneCutGame,
  "night-signal": NightSignalGame,
  sugarline: SugarlineGame,
} as const;

export function GameCanvas({ slug }: { slug: string }) {
  const View = views[slug as keyof typeof views];
  if (!View) return null;
  return <View />;
}
