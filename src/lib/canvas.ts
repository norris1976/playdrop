export function fitCanvas(
  canvas: HTMLCanvasElement,
): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/**
 * Canvas type. Display faces (Lilita One) only ship weight 400 — asking for
 * 700 makes the browser drop the face and the SKIM postcard falls back.
 * Body faces are Nunito 500/700/800/900, so 600 snaps to the loaded 700.
 */
export function uiFont(weight: number, size: number, serif = false): string {
  const body = getComputedStyle(document.body);
  const display =
    body.getPropertyValue("--font-display").trim() ||
    body.getPropertyValue("--font-fraunces").trim() ||
    '"Lilita One", system-ui, sans-serif';
  const sans =
    body.getPropertyValue("--font-body").trim() ||
    body.getPropertyValue("--font-grotesk").trim() ||
    "Nunito, sans-serif";
  if (serif) return `400 ${size}px ${display}`;
  const bodyWeight = weight >= 850 ? 900 : weight >= 750 ? 800 : weight >= 600 ? 700 : 500;
  return `${bodyWeight} ${size}px ${sans}`;
}

export function motionScale(): number {
  if (typeof window === "undefined") return 1;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 2.8 : 1;
}
