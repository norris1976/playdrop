/**
 * PLAYDROP game registry.
 *
 * Adding next Friday's drop is one new object in `games`. Routes, the
 * archive, sitemap, and JSON-LD all read from here.
 *
 * `playable` is per game. The launch three stay true forever.
 * After a normal week, set that game's status to "archived-locked" and
 * `playable` to false.
 *
 * Flip `ALL_GAMES_FREE` to open every registered game in one line.
 */
export const ALL_GAMES_FREE = false;

export type GameStatus = "featured" | "launch-unlocked" | "archived-locked";

/** Per-game colour world. Missing fields fall back from `accentColor`. */
export type GameTheme = {
  sunset?: string;
  water?: string;
  deep?: string;
  accent?: string;
  paper?: string;
  shape?: string;
  cut?: string;
  piece?: string;
  sky?: string;
  beam?: string;
  signal?: string;
  reef?: string;
};

export type ResolvedTheme = {
  sunset: string;
  water: string;
  deep: string;
  accent: string;
  paper: string;
  shape: string;
  cut: string;
  piece: string;
  sky: string;
  beam: string;
  signal: string;
  reef: string;
};

export type GameCardData = {
  slug: string;
  title: string;
  tagline: string;
  weekNumber: number;
  releaseDate: string;
  genre: string;
  accentColor: string;
  theme?: GameTheme;
  status: GameStatus;
  playable: boolean;
};

export type GameEntry = GameCardData & {
  seoTitle: string;
  seoDescription: string;
  /** ISO date of the last rules or copy update. Sitemap falls back to `releaseDate`. */
  updatedDate?: string;
  howToPlay: string[];
  dailyRules: string[];
  controls: { label: string; detail: string }[];
  faq: { question: string; answer: string }[];
};

export const games: GameEntry[] = [
  {
    slug: "skim",
    title: "SKIM",
    tagline: "Drag anywhere, tap the splash, and skim a dawn lake.",
    weekNumber: 1,
    releaseDate: "2026-12-18",
    genre: "Stone skipping",
    accentColor: "#1F6F78",
    theme: {
      sunset: "#FFB36B",
      water: "#148C8C",
      deep: "#0B5E66",
      accent: "#FFD23F",
    },
    status: "featured",
    playable: true,
    updatedDate: "2026-12-21",
    seoTitle: "SKIM — Daily stone-skipping browser game",
    seoDescription:
      "Skip stones across a dawn lake in SKIM, a free daily browser game from PLAYDROP. Drag anywhere, tap the splash, three stones on a UTC-seeded lake. No signup.",
    howToPlay: [
      "Touch anywhere and drag backward. The stone pulls back on the pier while your thumb stays in open water. Mint means FLAT, lemon will skip, pink STEEP will plunk. Release to throw. A tiny drag cancels.",
      "Stones skip on their own when the entry is low and fast. A well-thrown stone can take a longer skim across the lake. As the golden ring closes on the splash, tap: PERFECT keeps more speed and builds a combo, GOOD adds a smaller boost.",
      "Each UTC day has its own wind, plus buoys, lily pads, a duck, and sunbeam currents. Three stones share that lake. Practice deals a new one and never overwrites the daily score.",
      "After each throw a summary card shows skips, distance, points, and PERFECT taps. Tap anywhere to continue.",
    ],
    dailyRules: [
      "The lake, the wind, and the seven targets are seeded from the UTC date. Everyone skips the same water until 00:00 UTC.",
      "A daily run is three stones. Your score is the sum of the three throws.",
      "Skips, timing, distance, and targets all score. A PERFECT tap builds a combo up to ×4. An untouched skip still scores, then the combo returns to ×1.",
      "You can replay the same daily lake. This device remembers your best finished run.",
      "Ranks run from Shore Pebble up to Myth of the Lake at 8,600 points.",
    ],
    controls: [
      { label: "Drag anywhere", detail: "Pull back from where your thumb lands, then release. Dragging back to the touch cancels the throw." },
      { label: "Tap", detail: "Tap the splash as the golden ring closes. Space or Enter does the same." },
      { label: "Arrow keys", detail: "Up and down set the angle. Left and right set the power." },
      { label: "Escape", detail: "Cancel the pull. A right-click cancels it too." },
    ],
    faq: [
      {
        question: "Is SKIM free to play?",
        answer:
          "Yes. SKIM is free in the browser with no download and no account. It is part of the PLAYDROP Launch Collection, so it stays unlocked.",
      },
      {
        question: "How does the daily lake work?",
        answer:
          "Each UTC day builds one lake from a fixed seed: the same wind, buoys, lily pads, duck, and sunbeams for everyone until the next UTC midnight. You get three stones per run and can retry that lake.",
      },
      {
        question: "What makes a stone skip?",
        answer:
          "A shallow, fast entry skips. The arc turns mint when the first hop is flat, lemon when it will still skip, and pink when it will plunk. Tap as the stone meets the water to keep more speed. Later skips get harder as the stone slows.",
      },
      {
        question: "What is the postcard?",
        answer:
          "At the end of a run you can download a 1080×1350 PNG postcard with your rank and skip trail, and copy a spoiler-free emoji line to share.",
      },
      {
        question: "How do I get more skips in SKIM?",
        answer:
          "Throw with a shallow, fast entry so the arc is mint or lemon. Tap the splash as the golden ring closes: PERFECT keeps more speed and builds a combo up to ×4, and GOOD adds a smaller boost. Later hops get harder as the stone slows. A longer skim comes from that low, fast entry plus timed taps.",
      },
    ],
  },
  {
    slug: "one-cut",
    title: "ONE CUT",
    tagline: "One swipe. Split the daily shape into two equal halves.",
    weekNumber: 2,
    releaseDate: "2026-12-25",
    genre: "Shape puzzle",
    accentColor: "#D95D39",
    theme: {
      paper: "#FFF1DC",
      shape: "#FF5A36",
      cut: "#7B5CFF",
      piece: "#2EC4B6",
      accent: "#FF5A36",
    },
    status: "launch-unlocked",
    playable: true,
    seoTitle: "ONE CUT — Daily shape-splitting browser puzzle",
    seoDescription:
      "ONE CUT is a free daily browser puzzle: split each shape into equal halves with one swipe. Five shapes, a UTC seed, and a spoiler-free score out of 500.",
    howToPlay: [
      "Each puzzle is one filled shape. Drag a straight cut across it.",
      "On release, the shape snaps into two pieces and drifts apart. The exact split appears, such as 49.8% / 50.2%.",
      "Closer to 50/50 scores more, up to 100 points. A daily run is five shapes, scored out of 500.",
      "Within half a percent is a RAZOR cut. Within two percent is CLEAN. A 99.0% or better split throws confetti.",
    ],
    dailyRules: [
      "Five shapes are chosen from the UTC date. Everyone gets the same five silhouettes, in the same rotations, until the next UTC midnight.",
      "You get one cut per shape. There is no second slice.",
      "The score for a cut is 100 minus twice the distance from 50%. A perfect half is 100 points.",
      "Labels: within 0.5% is RAZOR, within 2% is CLEAN, within 5% is CLOSE, within 10% is FAIR, otherwise ROUGH.",
      "Practice deals new shapes and does not change the daily set. Replay the daily set as many times as you like.",
    ],
    controls: [
      { label: "Drag", detail: "Draw a straight cut with a mouse or a finger." },
      { label: "Release", detail: "The cut lands, the pieces separate, and the percentage is final." },
      { label: "Next shape", detail: "Move on after you have seen the split. Daily runs have five shapes." },
    ],
    faq: [
      {
        question: "What is the goal of ONE CUT?",
        answer:
          "Split the shape into two pieces of equal area with a single straight cut. The ideal result is 50.0% and 50.0%. The closer you are, the higher the score, up to 100 points per shape and 500 for the daily five.",
      },
      {
        question: "How is the percentage calculated?",
        answer:
          "The cut is an infinite straight line. Each side is clipped with the Sutherland–Hodgman algorithm and measured with the shoelace formula. The two areas are shown as percentages of the original shape.",
      },
      {
        question: "What does RAZOR mean?",
        answer:
          "RAZOR means your cut landed within 0.5 percentage points of a perfect half. CLEAN is within 2 points. A split of 99.0% or better also bursts confetti.",
      },
      {
        question: "Does ONE CUT cost anything?",
        answer:
          "No. It is free in the browser, with no signup. ONE CUT is a Launch Collection game, so it stays playable after its featured week.",
      },
      {
        question: "Can I cut a shape twice in ONE CUT?",
        answer:
          "No. Each shape allows one straight cut. After you release, the split is final and the two percentages are shown.",
      },
    ],
  },
  {
    slug: "night-signal",
    title: "NIGHT SIGNAL",
    tagline: "Rotate the beams. Light every boat. Miss every reef.",
    weekNumber: 3,
    releaseDate: "2027-01-01",
    genre: "Beam puzzle",
    accentColor: "#F6C667",
    theme: {
      sky: "#0E1430",
      deep: "#0E1430",
      beam: "#FFD166",
      signal: "#5EEAD4",
      reef: "#FF6B6B",
      accent: "#FFD166",
    },
    status: "launch-unlocked",
    playable: true,
    updatedDate: "2026-12-21",
    seoTitle: "NIGHT SIGNAL — Daily lighthouse beam puzzle",
    seoDescription:
      "Rotate lighthouse beams to light every boat and miss every reef in NIGHT SIGNAL, a free daily harbour puzzle. Three UTC-seeded boards. Lowest moves wins.",
    howToPlay: [
      "Tap a lighthouse to turn its beam. Light every boat. Keep the beam off the reefs.",
      "An objective pill tracks how many boats are lit and reminds you to avoid reefs. Tap a lighthouse or a mirror to rotate it. Beams update live.",
      "If a beam touches a reef, the rock flashes, a foghorn sounds, and a reef warning banner says that heading does not clear the harbour.",
      "Turn Lighthouse, Turn Lamp, Flip Mirror, and Reset buttons sit under the chart for phone play. The daily night is three harbours: Calm Cove, Foggy Strait, and Storm Sound. Fewer moves against par is better.",
    ],
    dailyRules: [
      "The three harbours are fixed charts. Their starting headings are scrambled from the UTC date, and par is the fewest clockwise turns from that start.",
      "A lighthouse with a cross of headings turns 90°. A lamp that can face the diagonals turns 45°. A mirror buoy flips between two reflections.",
      "Boats are lit when any beam passes through them. Reefs block the beam and fail the board until you turn away.",
      "Reset restores the morning headings and clears that harbour's move count.",
      "Practice generates a new harbour and only publishes it when a solver has proved it can be cleared.",
    ],
    controls: [
      { label: "Tap or click", detail: "Rotate the lighthouse or mirror buoy under the pointer." },
      { label: "Turn / Flip", detail: "Turn Lighthouse, Turn Lamp, and Flip Mirror buttons rotate the same pieces if you are not using the chart." },
      { label: "Reset", detail: "Return the harbour to its starting headings and zero its moves." },
    ],
    faq: [
      {
        question: "How do you beat NIGHT SIGNAL?",
        answer:
          "Rotate lighthouses and mirrors until every boat is in a beam and no reef is. Mirrors bend a cardinal beam: a slash sends east light north, a backslash sends it south. Diagonal lamps fire along the chart's diagonals.",
      },
      {
        question: "What is par?",
        answer:
          "Par is the minimum number of clockwise taps from the day's starting headings to a cleared harbour. Matching par earns three stars and the Harbour Master rank when the whole night is on par.",
      },
      {
        question: "What happens if a beam hits a reef?",
        answer:
          "The reef flashes, a foghorn plays, and a warning banner appears. Boats may still be lit, but the harbour is not clear until every reef is out of every beam.",
      },
      {
        question: "Is the practice harbour always solvable?",
        answer:
          "Yes. Practice places boats on a beam path that already works, then scrambles the headings. A solver checks the chart before you see it.",
      },
      {
        question: "How do I turn the lighthouse on a phone?",
        answer:
          "Tap the lighthouse on the chart, or use the Turn Lighthouse button under the board. Diagonal lamps use Turn Lamp, mirror buoys use Flip Mirror, and Reset restores the starting headings.",
      },
    ],
  },
];

export const lockedDropExample: GameCardData = {
  slug: "future-drop",
  title: "FUTURE DROP",
  tagline: "After its week, a game stays listed and the canvas locks.",
  weekNumber: 4,
  releaseDate: "2027-01-08",
  genre: "Archive",
  accentColor: "#8C7A64",
  status: "archived-locked",
  playable: false,
};

export function isPlayable(game: { playable: boolean }): boolean {
  return ALL_GAMES_FREE || game.playable;
}

export function getGame(slug: string): GameEntry | undefined {
  return games.find((game) => game.slug === slug);
}

/** UTC calendar date as YYYY-MM-DD. */
export function utcTodayKey(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Latest game whose `releaseDate` is on or before `today` (UTC). */
export function getLatestReleasedGame(today = utcTodayKey()): GameEntry {
  const released = games.filter((game) => game.releaseDate <= today);
  if (released.length === 0) return games[0];
  return released.reduce((latest, game) => {
    if (game.releaseDate > latest.releaseDate) return game;
    if (game.releaseDate === latest.releaseDate && game.weekNumber > latest.weekNumber) return game;
    return latest;
  });
}

export function getFeaturedGame(today = utcTodayKey()): GameEntry {
  return getLatestReleasedGame(today);
}

/** Live Game of the Week, derived from release dates so featured status cannot stick on SKIM. */
export function effectiveStatus(
  game: Pick<GameCardData, "slug" | "status" | "releaseDate" | "playable">,
  today = utcTodayKey(),
): GameStatus {
  const featured = getLatestReleasedGame(today);
  if (game.slug === featured.slug && game.releaseDate <= today) return "featured";
  if (game.status === "featured") return game.playable ? "launch-unlocked" : "archived-locked";
  return game.status;
}

export function statusLabel(status: GameStatus): string {
  if (status === "featured") return "Game of the Week";
  if (status === "launch-unlocked") return "Launch Unlocked";
  return "Archived";
}

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace("#", "").trim();
  const full = raw.length === 3 ? raw.split("").map((channel) => channel + channel).join("") : raw;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value) || full.length !== 6) return [255, 77, 141];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (channel: number) =>
    Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`.toUpperCase();
}

function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r + amount, g + amount, b + amount);
}

export function fallbackTheme(accentColor: string): ResolvedTheme {
  return {
    sunset: accentColor,
    water: shade(accentColor, -36),
    deep: shade(accentColor, -78),
    accent: "#FFE066",
    paper: "#FFFDF6",
    shape: accentColor,
    cut: "#7B5CFF",
    piece: "#2EC4B6",
    sky: "#0E1430",
    beam: "#FFD166",
    signal: "#5EEAD4",
    reef: "#FF6B6B",
  };
}

export function resolveTheme(game: Pick<GameCardData, "accentColor" | "theme">): ResolvedTheme {
  const theme = fallbackTheme(game.accentColor);
  if (!game.theme) return theme;
  (Object.keys(game.theme) as (keyof GameTheme)[]).forEach((key) => {
    const value = game.theme?.[key];
    if (value) theme[key] = value;
  });
  return theme;
}

export function isDarkHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.42;
}

export function stageColor(game: Pick<GameCardData, "slug" | "accentColor" | "theme">): string {
  const theme = resolveTheme(game);
  if (game.slug === "night-signal") return theme.sky;
  if (game.slug === "one-cut") return theme.paper;
  if (game.slug === "skim") return theme.sunset;
  return theme.paper;
}

export function otherPlayableGames(slug: string): GameEntry[] {
  return games.filter((game) => game.slug !== slug && isPlayable(game));
}

export function nextPlayableGame(slug: string): GameEntry | undefined {
  const playable = games.filter((game) => isPlayable(game));
  if (playable.length === 0) return undefined;
  const index = playable.findIndex((game) => game.slug === slug);
  if (index === -1) return playable[0];
  return playable[(index + 1) % playable.length];
}
