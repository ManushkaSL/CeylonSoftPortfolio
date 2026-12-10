import type { PixelEmotion } from "@/types/pixel";

/**
 * AI-written lines for Pixel's spontaneous speech bubbles.
 *
 * One small batch is fetched per visit (refilled at most a few times) and kept in
 * sessionStorage, so Pixel never waits on the network to speak. When the AI is
 * unavailable the queue stays empty and Pixel uses its scripted lines instead.
 */

export type QuipSection = "any" | "home" | "work" | "about" | "contact";

export interface PixelQuip {
  text: string;
  emotion: PixelEmotion;
  section: QuipSection;
}

const QUEUE_KEY = "pixel_quips_v1";
const FETCH_COUNT_KEY = "pixel_quip_fetches_v1";
const MAX_FETCHES_PER_VISIT = 3;
const REFILL_BELOW = 3;

const SECTIONS: QuipSection[] = ["any", "home", "work", "about", "contact"];
const EMOTIONS: PixelEmotion[] = ["happy", "excited", "curious", "playful", "thinking", "neutral", "surprised"];

let inflight: Promise<void> | null = null;

const readQueue = (): PixelQuip[] => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeQueue = (queue: PixelQuip[]) => {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Storage full or blocked: Pixel falls back to scripted lines
  }
};

const isQuip = (value: unknown): value is PixelQuip => {
  const q = value as PixelQuip;
  return (
    typeof q?.text === "string" &&
    q.text.trim().length > 0 &&
    q.text.length <= 140 &&
    EMOTIONS.includes(q.emotion) &&
    SECTIONS.includes(q.section)
  );
};

/** Fetches a fresh batch in the background, unless the queue is stocked or the visit's budget is spent. */
export const prefetchQuips = (): Promise<void> => {
  if (inflight) return inflight;
  if (readQueue().length >= REFILL_BELOW) return Promise.resolve();

  let fetches = 0;
  try {
    fetches = Number(sessionStorage.getItem(FETCH_COUNT_KEY) || 0);
    if (fetches >= MAX_FETCHES_PER_VISIT) return Promise.resolve();
    sessionStorage.setItem(FETCH_COUNT_KEY, String(fetches + 1));
  } catch {
    return Promise.resolve();
  }

  inflight = fetch("/api/pixel/quips", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hour: new Date().getHours() }),
  })
    .then((res) => (res.ok && res.headers.get("content-type")?.includes("application/json") ? res.json() : null))
    .then((data) => {
      const fresh = Array.isArray(data?.quips) ? data.quips.filter(isQuip) : [];
      if (fresh.length) writeQueue([...readQueue(), ...fresh]);
    })
    .catch(() => undefined)
    .finally(() => {
      inflight = null;
    });

  return inflight;
};

/** Next AI line that suits the visitor's current section (or any section), if there is one. */
export const takeQuip = (section: QuipSection): PixelQuip | null => {
  const queue = readQueue();
  let index = queue.findIndex((q) => q.section === section);
  if (index < 0) index = queue.findIndex((q) => q.section === "any");
  if (index < 0) return null;

  const [quip] = queue.splice(index, 1);
  writeQueue(queue);
  if (queue.length < REFILL_BELOW) void prefetchQuips();
  return quip;
};
