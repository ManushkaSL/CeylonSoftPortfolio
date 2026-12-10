import React, { useEffect, useRef, useState } from "react";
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

const stageFor = (width: number, height: number) => {
  const w = Math.max(width, height * STAGE_ASPECT);
  const h = w / STAGE_ASPECT;
  return { w, h, left: (width - w) / 2, top: (height - h) / 2 };
};

interface WorkShowcaseProps {
  isActive: boolean;
  /** A side was chosen: images fly out while the deck opens */
  clicked: boolean;
  /** Returning from the deck: images fly back in */
  slidingIn: boolean;
  hasReturned: boolean;
  webCount: number;
  mobileCount: number;
  onSelect: (platform: Platform) => void;
}

export const WorkShowcase: React.FC<WorkShowcaseProps> = ({
  isActive,
  clicked,
  slidingIn,
  hasReturned,
  webCount,
  mobileCount,
  onSelect,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const alphaMaps = useRef<{ left?: CanvasRenderingContext2D; right?: CanvasRenderingContext2D }>({});
  const [hovered, setHovered] = useState<Side | null>(null);
  const viewport = useViewport();
  const stage = stageFor(viewport.w, viewport.h);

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
        if (!cancelled) alphaMaps.current = { left, right };
      })
      .catch((err) => console.error("Failed to load showcase images:", err));

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (slidingIn || clicked || !isActive) setHovered(null);
  }, [slidingIn, clicked, isActive]);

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

  const imageLayer = (side: Side) => (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{ animation: entranceAnimation(side), zIndex: side === "left" ? 4 : 3 }}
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
    </div>
  );

  const labelsVisible = isActive && !clicked;

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHovered(null)}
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

      <PlatformLabel
        align="left"
        index="01"
        title="Web"
        count={webCount}
        visible={labelsVisible}
        state={hovered === "left" ? "active" : hovered ? "dimmed" : "idle"}
        onHover={() => !clicked && setHovered("left")}
        onSelect={() => select("left")}
      />
      <PlatformLabel
        align="right"
        index="02"
        title="Mobile"
        count={mobileCount}
        visible={labelsVisible}
        state={hovered === "right" ? "active" : hovered ? "dimmed" : "idle"}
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
  count: number;
  visible: boolean;
  state: "idle" | "active" | "dimmed";
  onHover: () => void;
  onSelect: () => void;
}

const PlatformLabel: React.FC<PlatformLabelProps> = ({ align, index, title, count, visible, state, onHover, onSelect }) => {
  const isLeft = align === "left";
  const active = state === "active";

  return (
    <div
      className={cn(
        "absolute z-10",
        isLeft
          ? "left-6 top-[19vh] sm:left-[clamp(6rem,8vw,9rem)] sm:top-[18vh]"
          : "right-6 bottom-[14vh] sm:right-[clamp(6rem,8vw,9rem)] sm:bottom-[6vh]",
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
        className={cn("group/label flex flex-col gap-3", isLeft ? "items-start text-left" : "items-end text-right")}
        style={{ opacity: state === "dimmed" ? 0.35 : 1, transition: "opacity 0.6s ease" }}
      >
        <span className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.3em] text-white/60">
          {!isLeft && (
            <span
              className={cn("block h-px bg-white/50 transition-all duration-700", active ? "w-14 bg-[#00EEFF]" : "w-8")}
            />
          )}
          {index}
          {isLeft && (
            <span
              className={cn("block h-px bg-white/50 transition-all duration-700", active ? "w-14 bg-[#00EEFF]" : "w-8")}
            />
          )}
        </span>

        <span
          className="block font-display leading-[0.92] text-white transition-[text-shadow] duration-700"
          style={{
            fontSize: "clamp(3.5rem, 7.4vw, 7.5rem)",
            textShadow: active
              ? "0 0 42px rgba(0, 238, 255, 0.55), 0 2px 24px rgba(2, 8, 23, 0.6)"
              : "0 2px 30px rgba(2, 8, 23, 0.75)",
          }}
        >
          {title}
        </span>

        <span
          className={cn(
            "inline-flex items-center gap-2 text-sm font-light transition-colors duration-500",
            active ? "text-white" : "text-slate-300",
          )}
        >
          {count} {count === 1 ? "project" : "projects"}
          <ArrowUpRight
            className={cn(
              "h-4 w-4 transition-transform duration-500",
              active && "-translate-y-0.5 translate-x-0.5 text-[#00EEFF]",
            )}
          />
        </span>
      </button>
    </div>
  );
};
