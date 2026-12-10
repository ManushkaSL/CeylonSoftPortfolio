import { handleQuips } from "../../server/pixel/ai.js";
import { clientIp, parseBody, rejectNonPost, type VercelLikeRequest, type VercelLikeResponse } from "./_http.js";

/** POST /api/pixel/quips on Vercel: { hour } -> { quips: [{ text, emotion, section }] } */
export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (rejectNonPost(req, res)) return;
  try {
    const result = await handleQuips(clientIp(req), parseBody(req));
    res.setHeader("Cache-Control", "no-store");
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Pixel quips function error:", error);
    res.status(500).json({ quips: [] });
  }
}
