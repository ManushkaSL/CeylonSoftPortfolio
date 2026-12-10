/** Minimal shapes of Vercel's Node request/response helpers (avoids a @vercel/node dependency). */
export interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

export interface VercelLikeResponse {
  status(code: number): VercelLikeResponse;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
}

export const clientIp = (req: VercelLikeRequest) => {
  const forwarded = req.headers["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
  return first || req.socket?.remoteAddress || "unknown";
};

export const parseBody = (req: VercelLikeRequest): unknown => {
  if (typeof req.body !== "string") return req.body;
  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
};

export const rejectNonPost = (req: VercelLikeRequest, res: VercelLikeResponse) => {
  if (req.method === "POST") return false;
  res.setHeader("Allow", "POST");
  res.status(405).json({ error: "Method not allowed" });
  return true;
};
