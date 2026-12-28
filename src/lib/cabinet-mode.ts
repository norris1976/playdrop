export type CabinetMode = "daily" | "practice";

type Listener = (mode: CabinetMode) => void;

let current: CabinetMode = "daily";
const listeners = new Set<Listener>();

export function publishCabinetMode(mode: CabinetMode) {
  current = mode;
  for (const listener of listeners) listener(mode);
}

export function readCabinetMode(): CabinetMode {
  return current;
}

export function subscribeCabinetMode(listener: Listener): () => void {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}
