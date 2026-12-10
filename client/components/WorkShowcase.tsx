import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useViewport } from "@/hooks/use-viewport";

type Side = "left" | "right";
export type Platform = "web" | "mobile";

const LEFT_SRC = "/left.webp";
const RIGHT_SRC = "/right.webp";

// The two cut-out images were composed for a ~1.81:1 frame: the web image covers the
// left 75% and the mobile image the right 78%. Keeping that frame at a fixed aspect
// ratio ("cover") stops the artwork from stretching on laptops and phones.
const STAGE_ASPECT = 1.81;
const LEFT_SHARE = 0.75;
const RIGHT_SHARE = 0.78;

// Mouse parallax: how far (px) each layer drifts at the screen edge. The phone layer
// moves more than the laptop layer, which reads as depth.
const DEPTH = { left: { x: 12, y: 7 }, right: { x: 22, y: 12 } };
const PARALLAX_SCALE = 1.04; // a little overscan so drifting never reveals an edge

const stageFor = (width: number, height: number) => {
  const w = Math.max(width, height * STAGE_ASPECT);
  const h = w / STAGE_ASPECT;
  return { w, h, left: (width - w) / 2, top: (height - h) / 2 };
};

/** Seam of the diagonal cut, in fractions of the web image's box (y from 0 to 1). */
interface Seam {
  xTop: number;
  xBottom: number;
}

/** Finds the diagonal edge of the web cut-out from its alpha channel. */
const findSeam = (ctx: CanvasRenderingContext2D): Seam | null => {
  const { width, height } = ctx.canvas;
  const edgeAt = (fy: number) => {
    const row = ctx.getImageData(0, Math.round(fy * (height - 1)), width, 1).data;
    for (let x = width - 1; x >= 0; x--) if (row[x * 4 + 3] >= 128) return x / width;
    return null;
  };
  const a = edgeAt(0.05);
  const b = edgeAt(0.95);
  if (a === null || b === null || a - b < 0.1) return null;
  const slope = (b - a) / 0.9;
  return { xTop: a - slope * 0.05, xBottom: b + slope * 0.05 };
};

interface WorkShowcaseProps {
  isActive: boolean;
  /** A side was chosen: images fly out while the deck opens */
  clicked: boolean;
  /** Returning from the deck: images fly back in */
  slidingIn: boolean;
  hasReturned: boolean;
  webTitles: string[];
  mobileTitles: string[];
  onSelect: (platform: Platform) => void;
}

export const WorkShowcase: React.FC<WorkShowcaseProps> = ({
  isActive,
  clicked,
  slidingIn,
  hasReturned,
  webTitles,
  mobileTitles,
  onSelect,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const alphaMaps = useRef<{ left?: CanvasRenderingContext2D; right?: CanvasRenderingContext2D }>({});
  const depthLayers = useRef<Record<Side, HTMLDivElement | null>>({ left: null, right: null });
  const depthFrame = useRef<number | null>(null);
  const reducedMotion = useRef(false);
  const [hovered, setHovered] = useState<Side | null>(null);
  const [seam, setSeam] = useState<Seam | null>(null);
  const viewport = useViewport();
  const stage = stageFor(viewport.w, viewport.h);
  const gradientId = useId().replace(/:/g, "");

  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Offscreen alpha maps so hover follows the exact diagonal cut, not the bounding boxes
  useEffect(() => {
    let cancelled = false;
    const load = (src: string) =>
      new Promise<CanvasRenderingContext2D>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return reject(new Error("2D canvas unavailable"));
          ctx.drawImage(img, 0, 0);
          resolve(ctx);
        };
        img.onerror = reject;
        img.src = src;
      });

    Promise.all([load(LEFT_SRC), load(RIGHT_SRC)])
      .then(([left, right]) => {
        if (cancelled) return;
        alphaMaps.current = { left, right };
        setSeam(findSeam(left));
      })
      .catch((err) => console.error("Failed to load showcase images:", err));

    return () => {
      cancelled = true;
    };
  }, []);

  const setDepth = (nx: number, ny: number) => {
    (["left", "right"] as const).forEach((side) => {
      const el = depthLayers.current[side];
      if (!el) return;
      const dx = (-nx * DEPTH[side].x).toFixed(2);
      const dy = (-ny * DEPTH[side].y).toFixed(2);
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${PARALLAX_SCALE})`;
    });
  };

  useEffect(() => {
    if (slidingIn || clicked || !isActive) {
      setHovered(null);
      setDepth(0, 0);
    }
  }, [slidingIn, clicked, isActive]);

  useEffect(
    () => () => {
      if (depthFrame.current !== null) cancelAnimationFrame(depthFrame.current);
    },
    [],
  );

  const isOpaque = (ctx: CanvasRenderingContext2D | undefined, x: number, y: number) => {
    if (!ctx) return false;
    const { width, height } = ctx.canvas;
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    try {
      return ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data[3] >= 128;
    } catch {
      return false;
    }
  };

  const sideAt = (clientX: number, clientY: number): Side | null => {
    const root = rootRef.current;
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    const s = stageFor(rect.width, rect.height);
    const x = clientX - rect.left - s.left;
    const y = clientY - rect.top - s.top;
    const { left, right } = alphaMaps.current;

    // The web image sits on top, so it wins where both are opaque
    if (left && isOpaque(left, (x / (s.w * LEFT_SHARE)) * left.canvas.width, (y / s.h) * left.canvas.height)) {
      return "left";
    }
    if (
      right &&
      isOpaque(
        right,
        ((x - s.w * (1 - RIGHT_SHARE)) / (s.w * RIGHT_SHARE)) * right.canvas.width,
        (y / s.h) * right.canvas.height,
      )
    ) {
      return "right";
    }
    return null;
  };

  const select = (side: Side) => {
    if (clicked) return;
    onSelect(side === "left" ? "web" : "mobile");
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (clicked) return;
    setHovered(sideAt(e.clientX, e.clientY));

    if (reducedMotion.current || !isActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (depthFrame.current !== null) cancelAnimationFrame(depthFrame.current);
    depthFrame.current = requestAnimationFrame(() => {
      depthFrame.current = null;
      setDepth(nx, ny);
    });
  };

  const handleMouseLeave = () => {
    setHovered(null);
    setDepth(0, 0);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const side = sideAt(e.clientX, e.clientY) ?? hovered;
    if (side) select(side);
  };

  const entranceAnimation = (side: Side) => {
    if (clicked) {
      return `${side === "left" ? "slideOutLeft" : "slideOutRight"} 5s cubic-bezier(0.22,0.62,0.36,1) forwards`;
    }
    if (slidingIn) {
      return `${side === "left" ? "slideInLeft" : "slideInRight"} 0.9s cubic-bezier(0.22,1,0.36,1) both`;
    }
    if (isActive && !hasReturned) {
      return side === "left"
        ? "slideFromBottom 0.9s cubic-bezier(0.22,1,0.36,1) 0.1s both"
        : "slideFromTop 0.9s cubic-bezier(0.22,1,0.36,1) 0.25s both";
    }
    return "none";
  };

  // Hovered side lights up, the other side steps back into the dark
  const imageFilter = (side: Side) => {
    if (hovered === side) return "brightness(1.15) saturate(1.05) drop-shadow(0 0 30px rgba(0,200,225,0.35))";
    if (hovered) return "brightness(0.45) saturate(0.7)";
    return "brightness(0.92)";
  };

  const seamVisible = isActive && !clicked && !slidingIn;
  const seamLine = seam && {
    x1: seam.xTop * LEFT_SHARE * stage.w,
    y1: 0,
    x2: seam.xBottom * LEFT_SHARE * stage.w,
    y2: stage.h,
  };

  const imageLayer = (side: Side) => (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ animation: entranceAnimation(side), zIndex: side === "left" ? 4 : 3 }}
    >
      <div
        ref={(el) => {
          depthLayers.current[side] = el;
        }}
        className="absolute inset-0"
        style={{
          transform: `scale(${PARALLAX_SCALE})`,
          transition: "transform 1.4s cubic-bezier(0.22,1,0.36,1)",
          willChange: "transform",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url('${side === "left" ? LEFT_SRC : RIGHT_SRC}')`,
            backgroundSize: `${(side === "left" ? LEFT_SHARE : RIGHT_SHARE) * 100}% 100%`,
            backgroundPosition: side,
            backgroundRepeat: "no-repeat",
            filter: imageFilter(side),
            transform: hovered === side ? "scale(1.025)" : "scale(1)",
            transformOrigin: side === "left" ? "30% 60%" : "70% 40%",
            transition: "filter 0.6s cubic-bezier(0.22,1,0.36,1), transform 0.9s cubic-bezier(0.22,1,0.36,1)",
          }}
        />

        {/* The seam of light along the diagonal cut: draws in, then a spark travels down it */}
        {side === "left" && seamLine && (
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox={`0 0 ${stage.w} ${stage.h}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient
                id={gradientId}
                gradientUnits="userSpaceOnUse"
                x1={seamLine.x1}
                y1={seamLine.y1}
                x2={seamLine.x2}
                y2={seamLine.y2}
              >
                <stop offset="0" stopColor="#00EEFF" stopOpacity="0" />
                <stop offset="0.28" stopColor="#00EEFF" stopOpacity="0.75" />
                <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="0.74" stopColor="#FFB070" stopOpacity="0.7" />
                <stop offset="1" stopColor="#FFB070" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[
              { width: 10, opacity: hovered ? 0.4 : 0.22, blur: 7 },
              { width: 1.25, opacity: 0.9, blur: 0 },
            ].map((stroke) => (
              <line
                key={stroke.width}
                {...seamLine}
                pathLength={1}
                stroke={`url(#${gradientId})`}
                strokeWidth={stroke.width}
                strokeLinecap="round"
                style={{
                  opacity: stroke.opacity,
                  filter: stroke.blur ? `blur(${stroke.blur}px)` : undefined,
                  strokeDasharray: 1,
                  strokeDashoffset: seamVisible ? 0 : 1,
                  transition: seamVisible
                    ? "stroke-dashoffset 1.6s cubic-bezier(0.65,0,0.35,1) 0.9s, opacity 0.6s ease"
                    : "stroke-dashoffset 0.3s ease, opacity 0.6s ease",
                }}
              />
            ))}
            {seamVisible && (
              <line
                {...seamLine}
                pathLength={1}
                className="seam-pulse"
                stroke="#FFFFFF"
                strokeWidth={2.2}
                strokeLinecap="round"
                style={{ filter: "drop-shadow(0 0 6px #00EEFF) drop-shadow(0 0 14px rgba(0,238,255,0.6))" }}
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );

  const labelsVisible = isActive && !clicked;
  const stateOf = (side: Side) => (hovered === side ? "active" : hovered ? "dimmed" : "idle");

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{ cursor: hovered ? "pointer" : "default" }}
    >
      {/* Fixed-aspect stage holding the two cut-out images */}
      <div className="absolute" style={{ width: stage.w, height: stage.h, left: stage.left, top: stage.top }}>
        {imageLayer("left")}
        {imageLayer("right")}
      </div>

      {/* Cinematic vignette: lets the chrome and labels breathe over the artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6]"
        style={{
          background:
            "linear-gradient(180deg, rgba(2,8,23,0.78) 0%, rgba(2,8,23,0.18) 24%, rgba(2,8,23,0) 42%, rgba(2,8,23,0) 62%, rgba(2,8,23,0.25) 78%, rgba(2,8,23,0.85) 100%)",
        }}
      />

      {/* Section title */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[12vh] z-10 flex justify-center sm:top-[9vh]"
        style={{
          opacity: labelsVisible ? 1 : 0,
          transition: labelsVisible ? "opacity 1s ease 0.5s" : "opacity 0.3s ease",
        }}
      >
        <span className="eyebrow">Selected work</span>
      </div>

      <PlatformLabel
        align="left"
        index="01"
        title="Web"
        projects={webTitles}
        visible={labelsVisible}
        state={stateOf("left")}
        onHover={() => !clicked && setHovered("left")}
        onSelect={() => select("left")}
      />
      <PlatformLabel
        align="right"
        index="02"
        title="Mobile"
        projects={mobileTitles}
        visible={labelsVisible}
        state={stateOf("right")}
        onHover={() => !clicked && setHovered("right")}
        onSelect={() => select("right")}
      />
    </div>
  );
};

interface PlatformLabelProps {
  align: "left" | "right";
  index: string;
  title: string;
  projects: string[];
  visible: boolean;
  state: "idle" | "active" | "dimmed";
  onHover: () => void;
  onSelect: () => void;
}

const PlatformLabel: React.FC<PlatformLabelProps> = ({
  align,
  index,
  title,
  projects,
  visible,
  state,
  onHover,
  onSelect,
}) => {
  const isLeft = align === "left";
  const active = state === "active";
  const count = projects.length;

  const rule = (
    <span
      className={cn("block h-px bg-white/50 transition-all duration-700", active ? "w-14 bg-[#00EEFF]" : "w-8")}
    />
  );

  return (
    <div
      className={cn(
        "absolute z-10",
        isLeft
          ? "left-6 top-[19vh] sm:left-[clamp(6rem,8vw,9rem)] sm:top-[18vh]"
          : "right-6 bottom-[14vh] sm:right-[clamp(6rem,8vw,9rem)] sm:bottom-[4vh]",
      )}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(18px)",
        transition: visible
          ? "opacity 0.9s ease 0.75s, transform 1.1s cubic-bezier(0.22,1,0.36,1) 0.75s"
          : "opacity 0.3s ease, transform 0.3s ease",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <button
        type="button"
        onMouseEnter={onHover}
        onFocus={onHover}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        aria-label={`View ${count} ${title.toLowerCase()} projects`}
        className={cn("group/label flex flex-col gap-2.5", isLeft ? "items-start text-left" : "items-end text-right")}
        style={{ opacity: state === "dimmed" ? 0.35 : 1, transition: "opacity 0.6s ease" }}
      >
        <span className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.3em] text-white/60">
          {!isLeft && rule}
          {index}
          {isLeft && rule}
        </span>

        <span
          className="block font-display leading-[0.92] text-white transition-[text-shadow] duration-700"
          style={{
            fontSize: "clamp(3.25rem, 6.6vw, 6.75rem)",
            textShadow: active
              ? "0 0 42px rgba(0, 238, 255, 0.55), 0 2px 24px rgba(2, 8, 23, 0.6)"
              : "0 2px 30px rgba(2, 8, 23, 0.75)",
          }}
        >
          {title}
        </span>

        {/* Project names: a recruiter sees the actual work before clicking */}
        <span
          className={cn(
            "hidden max-w-[24rem] flex-wrap gap-x-4 gap-y-1 text-[13px] font-light leading-snug sm:flex short:hidden",
            isLeft ? "justify-start" : "justify-end",
          )}
          style={{ textShadow: "0 1px 12px rgba(2, 8, 23, 0.9)" }}
        >
          {projects.map((name, i) => (
            <span
              key={name}
              className="flex items-center gap-2 whitespace-nowrap transition-colors duration-500"
              style={{
                color: active ? "rgba(255,255,255,0.95)" : "rgba(203,213,225,0.7)",
                transitionDelay: active ? `${i * 70}ms` : "0ms",
              }}
            >
              <span className="h-1 w-1 rounded-full bg-[#00EEFF]/60" aria-hidden="true" />
              {name}
            </span>
          ))}
        </span>

        <span
          className={cn(
            "mt-1.5 inline-flex items-center gap-3 rounded-full border px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.22em] backdrop-blur-md transition-all duration-500",
            active
              ? "border-cyan-300/50 bg-cyan-300/[0.08] text-white shadow-[0_0_28px_-8px_rgba(0,238,255,0.7)]"
              : "border-white/15 bg-[#020817]/35 text-slate-200",
          )}
        >
          View projects
          <span className={cn("transition-colors duration-500", active ? "text-[#00EEFF]" : "text-white/45")}>
            {String(count).padStart(2, "0")}
          </span>
          <ArrowUpRight
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-500",
              active && "-translate-y-0.5 translate-x-0.5 text-[#00EEFF]",
            )}
          />
        </span>
      </button>
    </div>
  );
};
