import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allowRequest, generateQuips, handleChat, handleQuips } from "./ai";

const geminiReturns = (payload: unknown, ok = true) =>
  vi.fn(async () => ({
    ok,
    status: ok ? 200 : 500,
    text: async () => "error",
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }),
  }));

describe("Pixel AI", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the key in a header, never in the URL", async () => {
    const fetchMock = geminiReturns({ quips: [] });
    vi.stubGlobal("fetch", fetchMock);
    await generateQuips(10);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("cleans and validates quips", async () => {
    vi.stubGlobal(
      "fetch",
      geminiReturns({
        quips: [
          { text: "  Debugging:   removing the needles from the haystack. ", emotion: "playful", section: "any" },
          { text: "Debugging:   removing the needles from the haystack.", emotion: "playful", section: "any" },
          { text: "Hi", emotion: "happy", section: "home" },
          { text: "x".repeat(300), emotion: "furious", section: "nowhere" },
        ],
      }),
    );
    const quips = await generateQuips(23);
    expect(quips).toHaveLength(2);
    expect(quips[0]).toEqual({
      text: "Debugging: removing the needles from the haystack.",
      emotion: "playful",
      section: "any",
    });
    expect(quips[1].text).toHaveLength(120);
    expect(quips[1].emotion).toBe("happy");
    expect(quips[1].section).toBe("any");
  });

  it("returns no quips when Gemini fails, and none without a key", async () => {
    vi.stubGlobal("fetch", geminiReturns({}, false));
    expect(await generateQuips()).toEqual([]);

    vi.stubEnv("GEMINI_API_KEY", "");
    const fetchMock = geminiReturns({ quips: [] });
    vi.stubGlobal("fetch", fetchMock);
    expect(await generateQuips()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers chat from Gemini, or from the local script when it is down", async () => {
    vi.stubGlobal("fetch", geminiReturns({ message: "Bip-bop! Hello!", emotion: "excited" }));
    expect(await handleChat("1.1.1.1", { message: "hi" })).toEqual({
      status: 200,
      body: { message: "Bip-bop! Hello!", emotion: "excited" },
    });

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    const fallback = await handleChat("1.1.1.2", { message: "how do I contact him?" });
    expect(fallback.status).toBe(200);
    expect((fallback.body as { message: string }).message).toContain("manushkadivyan@gmail.com");
  });

  it("rejects empty and oversized chat messages", async () => {
    expect((await handleChat("2.2.2.2", { message: "   " })).status).toBe(400);
    expect((await handleChat("2.2.2.3", { message: "a".repeat(501) })).status).toBe(400);
  });

  it("rate limits per key", () => {
    for (let i = 0; i < 3; i++) expect(allowRequest("t:ip", 3, 60_000)).toBe(true);
    expect(allowRequest("t:ip", 3, 60_000)).toBe(false);
    expect(allowRequest("t:other", 3, 60_000)).toBe(true);
  });

  it("caps quip batches per visitor", async () => {
    vi.stubGlobal("fetch", geminiReturns({ quips: [] }));
    const results = [];
    for (let i = 0; i < 5; i++) results.push((await handleQuips("3.3.3.3", { hour: 12 })).status);
    expect(results).toEqual([200, 200, 200, 200, 429]);
  });
});
