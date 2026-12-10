import { handleChat } from "../../server/pixel/ai.js";
import { clientIp, parseBody, rejectNonPost, type VercelLikeRequest, type VercelLikeResponse } from "./_http.js";

/** POST /api/pixel/chat on Vercel: { message } -> { message, emotion } */
export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (rejectNonPost(req, res)) return;
  try {
    const result = await handleChat(clientIp(req), parseBody(req));
    res.setHeader("Cache-Control", "no-store");
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Pixel chat function error:", error);
    res.status(500).json({
      message: "My logic units hit a tiny hiccup. Feel free to ask again in a moment!",
      emotion: "confused",
    });
  }
}
