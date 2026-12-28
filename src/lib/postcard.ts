import { uiFont } from "@/lib/canvas";
import { SITE_URL } from "@/lib/site";

export const POSTCARD_WIDTH = 1080;
export const POSTCARD_HEIGHT = 1350;

const PAPER = "#FFF8EC";
const INK = "#141824";
const LEMON = "#FFD23F";
const MINT = "#3DDC97";
const DROP = "#FF4D8D";
const TANGERINE = "#FF8A3D";

export type PostcardSpec = {
  kicker: string;
  title: string;
  subtitle?: string;
  score: string;
  detail?: string;
  visual?: string[];
  streak: number;
  url?: string;
  filename: string;
  badge?: string;
};

export type PostcardShareResult = "shared" | "saved" | "copied" | "cancelled" | "failed";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  align: "left" | "right" = "left",
) {
  ctx.font = uiFont(800, 28);
  const padX = 28;
  const width = Math.ceil(ctx.measureText(text).width) + padX * 2;
  const height = 64;
  const left = align === "right" ? x - width : x;
  roundRect(ctx, left, y, width, height, 32);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + width / 2, y + height / 2 + 1);
  return width;
}

function wrapVisual(lines: string[]): string[] {
  return lines.flatMap((line) => {
    if (line.length <= 18) return [line];
    const chunks: string[] = [];
    const chars = [...line];
    for (let i = 0; i < chars.length; i += 12) chunks.push(chars.slice(i, i + 12).join(""));
    return chunks;
  });
}

export function canonicalPostcardHost(): string {
  return SITE_URL.replace(/^https?:\/\//, "");
}

export function drawPostcard(ctx: CanvasRenderingContext2D, spec: PostcardSpec) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.strokeRect(36, 36, POSTCARD_WIDTH - 72, POSTCARD_HEIGHT - 72);

  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = uiFont(800, 30);
  ctx.fillText("PLAYDROP", 88, 128);

  drawPill(ctx, spec.kicker, POSTCARD_WIDTH - 88, 84, LEMON, "right");

  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = uiFont(400, 108, true);
  ctx.fillText(spec.title, 88, 250);

  if (spec.subtitle) {
    ctx.font = uiFont(700, 30);
    ctx.fillText(spec.subtitle, 92, 304);
  }

  const panelY = spec.subtitle ? 348 : 312;
  roundRect(ctx, 88, panelY, 904, 280, 36);
  ctx.fillStyle = "#FFFDF6";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.font = uiFont(400, 92, true);
  ctx.fillText(spec.score, POSTCARD_WIDTH / 2, panelY + 128);
  if (spec.detail) {
    ctx.font = uiFont(700, 30);
    ctx.fillText(spec.detail, POSTCARD_WIDTH / 2, panelY + 196);
  }

  const visual = wrapVisual(spec.visual ?? []);
  let cursorY = panelY + 340;
  if (visual.length > 0) {
    const boxH = Math.min(280, 56 + visual.length * 72);
    roundRect(ctx, 88, cursorY, 904, boxH, 36);
    ctx.fillStyle = "#FFE7B0";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    visual.slice(0, 3).forEach((line, index) => {
      ctx.font = line.length > 16 ? uiFont(800, 36) : uiFont(400, 64, true);
      ctx.fillText(line, POSTCARD_WIDTH / 2, cursorY + 78 + index * 72);
    });
    cursorY += boxH + 36;
  }

  const streakText = spec.streak > 0 ? `🔥 ${spec.streak === 1 ? "1-day streak" : `${spec.streak}-day streak`}` : "Daily drop";
  drawPill(ctx, streakText, 88, Math.min(cursorY, 1088), TANGERINE, "left");
  drawPill(ctx, spec.badge ?? "Launch Collection", POSTCARD_WIDTH - 88, Math.min(cursorY, 1088), MINT, "right");

  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = uiFont(800, 28);
  ctx.fillText(spec.url ?? canonicalPostcardHost(), 88, 1248);

  ctx.fillStyle = DROP;
  ctx.beginPath();
  ctx.arc(980, 1236, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

export function renderPostcard(spec: PostcardSpec): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = POSTCARD_WIDTH;
  canvas.height = POSTCARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawPostcard(ctx, spec);
  return canvas;
}

export function postcardToBlob(spec: PostcardSpec): Promise<Blob | null> {
  const canvas = renderPostcard(spec);
  if (!canvas) return Promise.resolve(null);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export function downloadPostcardBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function copyPostcardBlob(blob: Blob): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") return false;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}

function canShareFiles(file: File): boolean {
  try {
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function sharePostcardImage(
  spec: PostcardSpec,
  shareText?: string,
  fallback: "save" | "none" = "save",
): Promise<PostcardShareResult> {
  const blob = await postcardToBlob(spec);
  if (!blob) return "failed";
  const file = new File([blob], spec.filename, { type: "image/png" });
  try {
    if (typeof navigator.share === "function" && canShareFiles(file)) {
      await navigator.share({
        files: [file],
        title: spec.title,
        text: shareText,
      });
      return "shared";
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
  }
  if (fallback === "none") return "failed";
  try {
    downloadPostcardBlob(blob, spec.filename);
    return "saved";
  } catch {
    /* Fall through to clipboard. */
  }
  if (await copyPostcardBlob(blob)) return "copied";
  return "failed";
}

export async function savePostcardImage(spec: PostcardSpec): Promise<PostcardShareResult> {
  const blob = await postcardToBlob(spec);
  if (!blob) return "failed";
  try {
    downloadPostcardBlob(blob, spec.filename);
    return "saved";
  } catch {
    if (await copyPostcardBlob(blob)) return "copied";
    return "failed";
  }
}
