import { RequestHandler } from "express";
import { handleChat, handleQuips } from "../pixel/ai.js";

const clientIp = (req: Parameters<RequestHandler>[0]) => req.ip || req.socket.remoteAddress || "unknown";

export const handlePixelChat: RequestHandler = async (req, res) => {
  try {
    const result = await handleChat(clientIp(req), req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Pixel chat handler error:", error);
    res.status(500).json({
      message: "My logic units hit a tiny hiccup. Feel free to ask again in a moment!",
      emotion: "confused",
    });
  }
};

export const handlePixelQuips: RequestHandler = async (req, res) => {
  try {
    const result = await handleQuips(clientIp(req), req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Pixel quips handler error:", error);
    res.status(500).json({ quips: [] });
  }
};
