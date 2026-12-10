import React, { MouseEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface AboutSectionProps {
  isActive: boolean;
  onContactClick?: () => void;
}

const TECH_STACK = ["React", "TypeScript", "Flutter", "Node.js", "Firebase", "Supabase"];
const EASE = [0.16, 1, 0.3, 1] as const;
// When the section leaves, reset the portrait reveal only after the cross-fade has finished
const RESET_AFTER_FADE = { duration: 0, delay: 0.95 };

export const AboutSection: React.FC<AboutSectionProps> = ({ isActive, onContactClick }) => {
  // 3D Spring-Tilt Physics
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 22, stiffness: 180, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [12, -12]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-14, 14]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], ["0%", "100%"]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], ["0%", "100%"]);
  const glareOpacity = useTransform(smoothX, [-0.5, 0, 0.5], [0.28, 0.06, 0.28]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Staggered entrance for the story column
  const reveal = (order: number, className?: string) => ({
    className: cn("reveal-up", isActive && "is-in", className),
    style: { animationDelay: `${0.25 + order * 0.09}s` },
  });

  return (
    <div className="relative z-20 mx-auto grid w-full max-w-6xl items-center gap-8 px-6 sm:gap-12 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:pl-24">
      {/* ── Portrait card ── */}
      <div className="flex justify-center lg:justify-end">
        <div
          className="relative w-full max-w-[170px] select-none sm:max-w-[290px] lg:max-w-[350px] short:max-w-[270px]"
          style={{ perspective: 1200 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Backlight halo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-10 rounded-[3rem] opacity-40 blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 50% 42%, rgba(0,238,255,0.28) 0%, rgba(3,43,105,0.3) 45%, transparent 72%)",
            }}
          />

          {/* 3D Tilting Card Container */}
          <motion.div
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="group relative overflow-visible rounded-2xl border border-white/[0.08] bg-[#040A18] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95)] transition-colors duration-500 hover:border-cyan-300/30"
          >
            {/* Dynamic 3D Specular Sheen (Tracks mouse cursor) */}
            <motion.div
              className="pointer-events-none absolute inset-0 z-30 rounded-2xl"
              style={{
                background: "radial-gradient(circle 350px at 50% 50%, rgba(255,255,255,0.2), transparent 75%)",
                left: glareX,
                top: glareY,
                transform: "translate(-50%, -50%)",
                opacity: glareOpacity,
              }}
              aria-hidden="true"
            />

            {/* Portrait Frame with Laser Emergence Curtain */}
            <div
              style={{ transform: "translateZ(15px)" }}
              className="relative aspect-[4/5] w-full overflow-hidden rounded-t-2xl bg-[#020714] max-sm:rounded-b-2xl"
            >
              <motion.img
                src="/images/manushka-portrait.webp"
                alt="Manushka D. Dissanayake"
                width={749}
                height={936}
                draggable={false}
                initial={{ scale: 1.15, opacity: 0.4 }}
                animate={isActive ? { scale: 1, opacity: 1 } : { scale: 1.15, opacity: 0.4 }}
                transition={isActive ? { duration: 1.4, ease: EASE } : RESET_AFTER_FADE}
                className="h-full w-full select-none object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />

              {/* Laser Line Curtain Sweep */}
              <motion.div
                initial={{ y: "0%" }}
                animate={{ y: isActive ? "-100%" : "0%" }}
                transition={isActive ? { duration: 1.2, delay: 0.2, ease: EASE } : RESET_AFTER_FADE}
                className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end bg-[#020714]"
                aria-hidden="true"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-transparent via-[#00EEFF] to-transparent shadow-[0_0_24px_#00EEFF,0_0_8px_#FFFFFF]" />
              </motion.div>

              {/* Vignette lighting overlay */}
              <div
                className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-[#040A18] via-transparent to-transparent opacity-90"
                aria-hidden="true"
              />
            </div>

            {/* Identity plaque (floating in 3D) */}
            <div style={{ transform: "translateZ(40px)" }} className="relative z-20 hidden px-5 pb-5 pt-4 sm:block">
              <div className="font-display text-xl leading-tight text-white">Manushka D. Dissanayake</div>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
                Full-stack dev · Creative tech
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Story ── */}
      <div className="max-w-xl text-left">
        <div {...reveal(0)}>
          <span className="eyebrow">About</span>
        </div>

        <h2 {...reveal(1, "mt-5 font-display text-[clamp(2rem,3.5vw,3.4rem)] leading-[1.06] text-white short:mt-4")}>
          Turning ideas into <span className="text-gradient">meaningful digital experiences.</span>
        </h2>

        <p {...reveal(2, "mt-6 text-[15px] leading-relaxed text-slate-300 sm:text-base short:mt-4")}>
          I'm a Computer Science undergraduate at the <span className="text-white">University of Jaffna</span> who
          loves building things from the ground up — from sleek, interactive web applications to mobile platforms
          and full-stack systems, across both frontend and backend.
        </p>

        <p {...reveal(3, "mt-4 hidden text-[15px] leading-relaxed text-slate-400 sm:block short:hidden")}>
          Beyond code, I explore new technologies and creative ideas — especially game development and interactive
          experiences. I believe the best things are built through curiosity, experimentation, and a willingness to
          keep learning.
        </p>

        <blockquote
          {...reveal(
            4,
            "mt-7 hidden border-l border-cyan-300/40 pl-5 font-display text-2xl leading-snug text-white/90 sm:block short:mt-5 short:text-xl",
          )}
        >
          “I'm here to build, break, learn, and create things that matter.”
        </blockquote>

        <div
          {...reveal(
            5,
            "mt-8 flex flex-wrap items-center justify-end gap-x-8 gap-y-5 border-t border-white/[0.07] pt-6 sm:justify-between short:mt-6 short:pt-5",
          )}
        >
          <ul className="hidden flex-wrap items-center gap-x-2.5 gap-y-1 font-mono sm:flex text-[10.5px] uppercase tracking-[0.16em] text-slate-400">
            {TECH_STACK.map((tech, idx) => (
              <li key={tech} className="flex items-center gap-2.5">
                {tech}
                {idx < TECH_STACK.length - 1 && <span className="text-cyan-400/40">·</span>}
              </li>
            ))}
          </ul>

          {onContactClick && (
            <button type="button" onClick={onContactClick} className="btn-primary group">
              Let's connect
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
