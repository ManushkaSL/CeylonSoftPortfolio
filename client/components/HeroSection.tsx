import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface HeroSectionProps {
  isActive: boolean;
  onExploreClick: () => void;
}

const HEADING_LINES = [["WE", "BUILD", "DIGITAL"], ["EXPERIENCES"]];
const REFLECTED_LINE = HEADING_LINES[HEADING_LINES.length - 1].join(" ");
const SUBTITLE_TEXT = "Where Performance Meets Design.";

// Subtitle split into words of indexed characters, so lines only wrap between words
const SUBTITLE_WORDS = (() => {
  let idx = 0;
  return SUBTITLE_TEXT.split(" ").map((word) => word.split("").map((char) => ({ char, idx: idx++ })));
})();

const HEADING_STYLE: React.CSSProperties = {
  fontSize: "clamp(2.6rem, 6.6vw, 7.25rem)",
  lineHeight: 1.04,
  letterSpacing: "0.02em",
};
// Pulls the baseline down so the letters stand just above the horizon
// (mirrored by the reflection so the two stay symmetric)
const HORIZON_PULL = "-0.1em";

export const HeroSection: React.FC<HeroSectionProps> = ({ isActive, onExploreClick }) => {
  const subtitleRef = useRef<HTMLParagraphElement>(null);

  // Left & Right Conic and Linear elements for the signature dual fan spotlights
  const leftConicRef = useRef<HTMLDivElement>(null);
  const rightConicRef = useRef<HTMLDivElement>(null);
  const leftLinearRef = useRef<HTMLDivElement>(null);
  const rightLinearRef = useRef<HTMLDivElement>(null);

  // Center convergence atmospheric bloom
  const centerBloomRef = useRef<HTMLDivElement>(null);
  const atmGlowRef = useRef<HTMLDivElement>(null);

  // State for subtitle proximity illumination
  const [subtitleProximity, setSubtitleProximity] = useState<{ [key: number]: number }>({});

  // ── IGNITION SEQUENCE ──
  // Every time the hero becomes active: lights fade up while the fan focuses,
  // the horizon draws outward from the centre, then the words rise into place.
  const [lit, setLit] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [hasRevealed, setHasRevealed] = useState(false);

  useEffect(() => {
    // Hold the heading back until the display font is in, so the reveal never swaps fonts mid-motion
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setFontsReady(true);
      }
    };
    const fallback = window.setTimeout(finish, 1500);
    const fonts = document.fonts;
    if (fonts?.load) {
      Promise.all([fonts.load('1em "Italiana"'), fonts.load('1em "Geist Mono"')]).then(finish, finish);
    } else {
      finish();
    }
    return () => window.clearTimeout(fallback);
  }, []);

  useEffect(() => {
    if (!isActive) {
      setLit(false);
      return;
    }
    const id = window.setTimeout(() => setLit(true), 80);
    return () => window.clearTimeout(id);
  }, [isActive]);

  const revealing = lit && fontsReady;
  useEffect(() => {
    if (revealing) setHasRevealed(true);
  }, [revealing]);
  const revealClass = revealing ? "is-revealing" : hasRevealed ? "" : "is-waiting";

  // ── SIGNATURE DUAL SPOTLIGHT FAN ANIMATION ──
  // 1. On load: lights start spread wide (~250° / 180°+ wash) and smoothly focus down to fan beam (~165°) over 2.8s.
  // 2. The bottom baseline is locked permanently to a PERFECT straight horizontal line (from 270deg at 50% 50%).
  // 3. Mouse hovering does NOT change, tilt, or alter the bottom line of the light in any way.
  // 4. Color theme: Electric Cyan (#00EEFF), Vibrant Blue (#0077B6, #0096C7), Deep Navy Blue (#020817, #041028, #081E46).
  useEffect(() => {
    if (!isActive) return;

    const lc = leftConicRef.current;
    const rc = rightConicRef.current;
    const ll = leftLinearRef.current;
    const rl = rightLinearRef.current;
    const cb = centerBloomRef.current;
    const ag = atmGlowRef.current;

    if (!lc || !rc || !ll || !rl) return;

    const t0 = Date.now();
    const loadDur = 2800; // 2.8s entrance spread -> focus
    const startArc = 250; // Wide open spread (~180°+ wash across the screen)
    const endArc = 165;   // Focused fan beam
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 2.2);

    let animFrame: number;

    const tick = () => {
      const now = Date.now();
      const elapsed = now - t0;
      const loadProgress = Math.min(1, elapsed / loadDur);
      const easedProgress = easeOut(loadProgress);

      // Arc narrows from wide spread (250) to focused beam (165)
      // NOTE: Strictly driven by load progress. Mouse hover does NOT touch or distort the arc or bottom line!
      const arc = startArc + (endArc - startArc) * easedProgress;

      // Color stops calculation
      const c20 = (arc * 0.22).toFixed(1);
      const c55 = (arc * 0.55).toFixed(1);
      const c80 = (arc * 0.82).toFixed(1);
      const navyL = Math.round(18 + easedProgress * 6);

      // from 270deg at 50% 50%:
      // 270deg is 100% flat horizontal pointing directly along Y = 50%.
      // Left has scaleX(-1), so both meeting rays form a SINGLE, mathematically seamless, razor-sharp horizontal line!
      const conic = `conic-gradient(from 270deg at 50% 50%, #E0F7FF 0.2deg, #00EEFF ${c20}deg, #0077B6 ${c55}deg, hsl(218,80%,${navyL}%) ${c80}deg, #020817 ${arc.toFixed(
        1
      )}deg, #020817 360deg)`;

      const linearMask = `linear-gradient(180deg, #020817 0%, rgba(2,8,23,0.12) 40%, rgba(2,8,23,0.92) 100%)`;

      lc.style.background = conic;
      rc.style.background = conic;
      ll.style.background = linearMask;
      rl.style.background = linearMask;

      // Center Convergence Atmospheric Bloom
      if (cb) {
        const opacity = (0.28 * (0.7 + easedProgress * 0.3)).toFixed(3);
        cb.style.background = `radial-gradient(ellipse 85% 55% at 50% 44%, rgba(0, 238, 255, ${opacity}) 0%, rgba(0, 119, 182, 0.16) 40%, rgba(4, 18, 48, 0.6) 70%, transparent 85%)`;
      }

      // Soft atmospheric background haze
      if (ag) {
        ag.style.background = `radial-gradient(circle 520px at 50% 45%, rgba(0, 238, 255, 0.08) 0%, rgba(0, 119, 182, 0.05) 45%, transparent 75%)`;
      }

      if (loadProgress < 1) {
        animFrame = requestAnimationFrame(tick);
      }
    };

    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [isActive]);

  // ── Interactive Subtitle: Proximity Cyan Illumination ──
  const handleSubtitleMouseMove = (e: React.MouseEvent<HTMLParagraphElement>) => {
    const subtitle = subtitleRef.current;
    if (!subtitle) return;

    const newProximity: { [key: number]: number } = {};
    const charElements = subtitle.querySelectorAll<HTMLElement>("[data-sub-idx]");

    charElements.forEach((el) => {
      const idx = parseInt(el.getAttribute("data-sub-idx") || "0", 10);
      const charRect = el.getBoundingClientRect();
      const charCenterX = charRect.left + charRect.width / 2;
      const dist = Math.abs(e.clientX - charCenterX);

      if (dist < 90) {
        const factor = Math.cos((dist / 90) * (Math.PI / 2));
        newProximity[idx] = Math.max(0, factor);
      } else {
        newProximity[idx] = 0;
      }
    });

    setSubtitleProximity(newProximity);
  };

  const handleSubtitleMouseLeave = () => {
    setSubtitleProximity({});
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(ellipse 100% 85% at 50% 45%, #081E46 0%, #041028 50%, #020817 100%)",
      }}
    >
      {/* ── Lights: fade up on ignition while the fan focuses ── */}
      <div className={cn("hero-lights absolute inset-0 pointer-events-none", lit && "is-on")} aria-hidden="true">
        {/* Wide Symmetrical Dual Conic Fan Spotlights */}
        {/* Center 50% 50% with height 100% ensures the 270deg ray is strictly at Y = 50% */}
        <div
          ref={leftConicRef}
          className="absolute inset-y-0 left-0 w-1/2 z-[1]"
          style={{ transform: "scaleX(-1)", willChange: "background" }}
        />
        <div ref={rightConicRef} className="absolute inset-y-0 right-0 w-1/2 z-[1]" style={{ willChange: "background" }} />

        {/* Layered Vertical Linear Darkening Masks */}
        <div ref={leftLinearRef} className="absolute inset-y-0 left-0 w-1/2 z-[2]" />
        <div ref={rightLinearRef} className="absolute inset-y-0 right-0 w-1/2 z-[2]" />

        {/* Central Atmospheric Convergence Bloom Behind Heading */}
        <div
          ref={centerBloomRef}
          className="absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-screen max-w-[1400px] h-[340px] z-[2] blur-[55px]"
          style={{
            background:
              "radial-gradient(ellipse 85% 55% at 50% 44%, rgba(0, 238, 255, 0.25) 0%, rgba(0, 119, 182, 0.16) 40%, rgba(4, 18, 48, 0.6) 70%, transparent 85%)",
            mixBlendMode: "screen",
          }}
        />

        {/* Soft Atmospheric Ambient Glow */}
        <div
          ref={atmGlowRef}
          className="absolute inset-0 z-[2]"
          style={{
            background:
              "radial-gradient(circle 520px at 50% 45%, rgba(0, 238, 255, 0.08) 0%, rgba(0, 119, 182, 0.05) 45%, transparent 75%)",
          }}
        />
      </div>

      {/* ── PERFECT RAZOR-SHARP HORIZONTAL HORIZON LINE (draws outward from the centre) ── */}
      {/* Placed at top-1/2 -translate-y-1/2 (50% Y), precisely matching the 270deg spotlight baseline */}
      <div
        className={cn(
          "absolute top-1/2 -translate-y-1/2 inset-x-0 h-[1.5px] pointer-events-none z-[3] transition-transform duration-[1600ms] ease-[cubic-bezier(0.65,0,0.35,1)]",
          lit ? "scale-x-100" : "scale-x-0",
        )}
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 238, 255, 0.3) 15%, #00EEFF 50%, rgba(0, 238, 255, 0.3) 85%, transparent 100%)",
          boxShadow: "0 0 10px rgba(0, 238, 255, 0.5)",
        }}
        aria-hidden="true"
      />

      {/* ── Soft Atmospheric Ambient Floor Reflection (Blends into dark navy) ── */}
      <div
        className="absolute inset-x-0 bottom-0 h-44 pointer-events-none z-[2]"
        style={{
          background:
            "radial-gradient(ellipse 70% 30% at 50% 100%, rgba(0, 238, 255, 0.07) 0%, rgba(0, 119, 182, 0.04) 45%, transparent 80%)",
        }}
        aria-hidden="true"
      />

      {/* ── Main Heading: stands exactly on the horizon ── */}
      <div className="absolute inset-x-0 bottom-1/2 z-10 flex justify-center px-4">
        <h1
          data-cursor="heading"
          aria-label="We build digital experiences"
          className="hero-heading font-display text-center cursor-default"
          style={{ ...HEADING_STYLE, marginBottom: HORIZON_PULL }}
        >
          {HEADING_LINES.map((line, lineIdx) => (
            <span key={lineIdx} className="flex flex-wrap justify-center gap-x-[0.28em]">
              {line.map((word, wordIdx) => {
                const order = HEADING_LINES.slice(0, lineIdx).flat().length + wordIdx;
                return (
                  <span key={word} className="hero-word-mask" aria-hidden="true">
                    <span className={cn("hero-word", revealClass)} style={{ animationDelay: `${0.3 + order * 0.1}s` }}>
                      {word}
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
      </div>

      {/* ── Reflection of the last line on the glossy floor ── */}
      <div
        className={cn("hero-reflection absolute inset-x-0 top-1/2 z-[4] flex justify-center px-4 pointer-events-none", lit && "is-on")}
        aria-hidden="true"
      >
        <span
          className="font-display hero-word-reflect"
          style={{ ...HEADING_STYLE, marginTop: HORIZON_PULL, transform: "scaleY(-1)" }}
        >
          {REFLECTED_LINE}
        </span>
      </div>

      {/* ── Below the horizon: tagline + description ── */}
      <div
        className="absolute inset-x-0 z-10 flex flex-col items-center gap-5 px-6 text-center"
        style={{ top: "calc(50% + clamp(4rem, 11vh, 7.5rem))" }}
      >
        {/* Interactive Subtitle: Proximity Cyan Illumination */}
        <p
          ref={subtitleRef}
          onMouseMove={handleSubtitleMouseMove}
          onMouseLeave={handleSubtitleMouseLeave}
          data-cursor="crosshair"
          className={cn("hero-fade cursor-default py-2 font-mono uppercase", revealClass)}
          style={{
            fontSize: "clamp(0.66rem, 0.95vw, 0.92rem)",
            letterSpacing: "clamp(0.24em, 0.8vw, 0.42em)",
            paddingLeft: "clamp(0.24em, 0.8vw, 0.42em)",
            animationDelay: "0.95s",
          }}
        >
          {SUBTITLE_WORDS.map((chars, wordIdx) => (
            <React.Fragment key={wordIdx}>
              <span className="inline-block whitespace-nowrap">
                {chars.map(({ char, idx }) => {
                  const p = subtitleProximity[idx] || 0;
                  // Interpolate from muted ice-blue to a bright cyan-white highlight
                  const color = `rgba(${Math.round(196 - p * 46)}, ${Math.round(222 + p * 20)}, 255, ${(0.62 + p * 0.38).toFixed(2)})`;
                  const glow = p > 0.02 ? `0 0 ${Math.round(8 + p * 14)}px rgba(0, 238, 255, ${(p * 0.7).toFixed(2)})` : "none";
                  return (
                    <span
                      key={idx}
                      data-sub-idx={idx}
                      className="inline-block transition-[color,text-shadow] duration-300 ease-out"
                      style={{ color, textShadow: glow }}
                    >
                      {char}
                    </span>
                  );
                })}
              </span>
              {wordIdx < SUBTITLE_WORDS.length - 1 && " "}
            </React.Fragment>
          ))}
        </p>

        <p
          className={cn("hero-fade max-w-xs text-sm font-light leading-relaxed text-slate-400 sm:max-w-none sm:text-base", revealClass)}
          style={{ animationDelay: "1.15s" }}
        >
          Mobile applications &amp; web systems built for modern businesses.
        </p>
      </div>

      {/* ── Scroll cue: a drop of light running down a hairline ── */}
      <button
        type="button"
        onClick={onExploreClick}
        aria-label="Explore the work"
        className={cn(
          "hero-fade group absolute inset-x-0 bottom-6 z-20 mx-auto flex w-max flex-col items-center gap-3 sm:bottom-8",
          revealClass,
        )}
        style={{ animationDelay: "1.5s" }}
      >
        <span className="pl-[0.34em] font-mono text-[10px] uppercase tracking-[0.34em] text-slate-500 transition-colors duration-300 group-hover:text-white">
          Explore
        </span>
        <span className="relative block h-11 w-px overflow-hidden bg-white/10" aria-hidden="true">
          <span className="scroll-drip absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-[#00EEFF] to-transparent" />
        </span>
      </button>
    </div>
  );
};
