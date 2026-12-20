import { writeJson, readJson } from "@/lib/storage";

export type DropSignup = { email: string; at: string };

/**
 * Friday-drop signup.
 * Addresses stay on this device until Beehiiv or Kit is connected.
 * Replace the body of `subscribeToDrop` with a POST to either provider.
 */
export function subscribeToDrop(email: string): { ok: true } | { ok: false; reason: string } {
  const trimmed = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { ok: false, reason: "That email doesn't look ready yet." };
  }
  const existing = readJson<DropSignup[]>("playdrop-newsletter") ?? [];
  const next = existing.filter((entry) => entry.email !== trimmed);
  next.push({ email: trimmed, at: new Date().toISOString() });
  writeJson("playdrop-newsletter", next);
  return { ok: true };
}
