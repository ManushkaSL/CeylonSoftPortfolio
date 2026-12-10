import React, { useCallback, useEffect, useRef, useState } from "react";
import { ProjectData } from "@/components/ProjectCard3D";
import { AboutSection } from "@/components/AboutSection";
import { VerticalDynamicIsland } from "@/components/VerticalDynamicIsland";
import { HeroSection } from "@/components/HeroSection";
import { CustomCursor } from "@/components/CustomCursor";
import { WorkShowcase, Platform } from "@/components/WorkShowcase";
import { ProjectDeck } from "@/components/ProjectDeck";
import { ContactSection } from "@/components/ContactSection";
import { SiteChrome } from "@/components/SiteChrome";

const WEB_PROJECTS: ProjectData[] = [
  {
    id: "web-1",
    title: "PulseSetter",
    desc: "Integrated healthcare & educational platform connecting patients, doctors, and students with online channeling and book marketplace.",
    category: "web",
    type: "Client Project",
    tags: ["React", "Razorpay", "REST APIs", "HealthTech"],
    mockup: "/images/web_pulsesetter.jpg",
  },
  {
    id: "web-2",
    title: "Matrix Digital Solutions",
    desc: "Modern corporate portfolio website designed to showcase company services, brand identity, interactive animations, and client work.",
    category: "web",
    type: "Client Project",
    tags: ["React", "TypeScript", "Vite", "Vercel"],
    mockup: "/images/web_matrix.jpg",
  },
  {
    id: "web-3",
    title: "LAW.LK",
    desc: "Legal information & regulatory journal platform with statute publishing, user authentication, and nested community discussions.",
    category: "web",
    type: "Client Project",
    tags: ["React", "TypeScript", "Firebase", "Firestore"],
    mockup: "/images/web_lawlk.jpg",
  },
  {
    id: "web-4",
    title: "TripShare",
    desc: "Shared tour booking platform connecting passengers and drivers with tour discovery, date filtering, and interactive map routing.",
    category: "web",
    type: "Personal Project",
    tags: ["React", "Firebase", "OpenStreetMap", "Full-Stack"],
    mockup: "/images/web_tripshare.jpg",
  },
  {
    id: "web-5",
    title: "SC Courier",
    desc: "Logistics courier management system coordinating customers, riders, and administrators with parcel tracking and automated reporting.",
    category: "web",
    type: "Academic Group Project",
    tags: ["React", "PostgreSQL", "REST APIs", "Map Tracking"],
    mockup: "/images/web_sccourier.jpg",
  },
];

const MOBILE_PROJECTS: ProjectData[] = [
  {
    id: "mob-1",
    title: "TripShare Mobile",
    desc: "Mobile application for travellers to discover shared tours, connect with drivers, and coordinate journeys with live in-app chat.",
    category: "mobile",
    type: "Personal Project",
    tags: ["Flutter", "Firebase", "OpenStreetMap", "Dart"],
    mockup: "/images/mobile_tripshare.jpg",
  },
  {
    id: "mob-2",
    title: "SC Courier Rider App",
    desc: "Delivery management mobile application for courier riders to manage assigned parcels, update statuses, and track live locations.",
    category: "mobile",
    type: "Academic Group Project",
    tags: ["Flutter", "PostgreSQL", "REST APIs", "Google Maps"],
    mockup: "/images/mobile_sccourier.jpg",
  },
];

// 0: Hero, 1: Work, 2: About, 3: Contact. The hash makes each section linkable (e.g. /#contact).
const SECTIONS = [
  { label: "Home", hash: "" },
  { label: "Work", hash: "work" },
  { label: "About", hash: "about" },
  { label: "Contact", hash: "contact" },
] as const;
const SECTION_LABELS = SECTIONS.map((s) => s.label);
const TOTAL_SECTIONS = SECTIONS.length;
const TRANSITION_MS = 900;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const sectionFromHash = () => {
  if (typeof window === "undefined") return 0;
  const hash = window.location.hash.replace(/^#/, "");
  const idx = SECTIONS.findIndex((s) => s.hash !== "" && s.hash === hash);
  return idx > 0 ? idx : 0;
};

const asElement = (target: EventTarget | null) => (target instanceof Element ? target : null);

/** Panels that scroll on their own (chat, project deck) keep the wheel/touch/keys. */
const inNativeScrollArea = (target: EventTarget | null) =>
  !!asElement(target)?.closest('[role="dialog"], [data-native-scroll]');

const isTypingTarget = (target: EventTarget | null) => {
  const el = asElement(target) as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
};

export default function Index() {
  const [currentSection, setCurrentSection] = useState(sectionFromHash);
  const sectionRef = useRef(currentSection);
  const lockedUntil = useRef(0);

  const [projectsType, setProjectsType] = useState<Platform | null>(null);
  const [isClosingProjects, setIsClosingProjects] = useState(false);
  const [section2Clicked, setSection2Clicked] = useState(false);
  const [section2SlidingIn, setSection2SlidingIn] = useState(false);
  const [hasReturnedFromProjects, setHasReturnedFromProjects] = useState(false);

  // While a platform is being opened or the deck is up, the page itself stays put
  const deckOpenRef = useRef(false);
  useEffect(() => {
    deckOpenRef.current = projectsType !== null || section2Clicked;
  }, [projectsType, section2Clicked]);

  const goTo = useCallback((next: number) => {
    const target = Math.min(TOTAL_SECTIONS - 1, Math.max(0, next));
    const now = performance.now();
    if (target === sectionRef.current || now < lockedUntil.current) return false;
    lockedUntil.current = now + TRANSITION_MS;
    sectionRef.current = target;
    setCurrentSection(target);
    return true;
  }, []);

  // ── Keep the URL hash in step with the section ──
  useEffect(() => {
    const { hash } = SECTIONS[currentSection];
    if (window.location.hash.replace(/^#/, "") === hash) return;
    const url = hash ? `#${hash}` : `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", url);
  }, [currentSection]);

  useEffect(() => {
    const onHashChange = () => goTo(sectionFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [goTo]);

  // ── Wheel, touch and keyboard navigation ──
  useEffect(() => {
    let lastWheelAt = 0;
    let gestureUsed = false;
    let touchStart: { x: number; y: number } | null = null;

    const onWheel = (e: WheelEvent) => {
      if (inNativeScrollArea(e.target)) return;
      e.preventDefault();
      if (deckOpenRef.current) return;

      // One gesture = one section: a trackpad's momentum tail can't skip ahead,
      // a pause starts a new gesture.
      const now = performance.now();
      if (now - lastWheelAt > 180) gestureUsed = false;
      lastWheelAt = now;
      if (gestureUsed) return;

      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * unit;
      if (Math.abs(dy) < 24 || Math.abs(dy) < Math.abs(e.deltaX * unit)) return;
      if (goTo(sectionRef.current + (dy > 0 ? 1 : -1))) gestureUsed = true;
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStart = inNativeScrollArea(e.target)
        ? null
        : { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!touchStart || deckOpenRef.current) return;
      const dy = touchStart.y - e.changedTouches[0].clientY;
      const dx = touchStart.x - e.changedTouches[0].clientX;
      touchStart = null;
      if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(dx)) return;
      goTo(sectionRef.current + (dy > 0 ? 1 : -1));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (deckOpenRef.current || isTypingTarget(e.target) || inNativeScrollArea(e.target)) return;

      const onControl = !!asElement(e.target)?.closest("button, a, [role='button']");
      let next: number;
      switch (e.key) {
        case "ArrowDown":
        case "PageDown":
          next = sectionRef.current + 1;
          break;
        case "ArrowUp":
        case "PageUp":
          next = sectionRef.current - 1;
          break;
        case " ":
          if (onControl) return; // let Space press the focused button
          next = sectionRef.current + (e.shiftKey ? -1 : 1);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = TOTAL_SECTIONS - 1;
          break;
        default:
          return;
      }
      e.preventDefault();
      goTo(next);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [goTo]);

  // ── Platform deck: split images fly out, deck opens; closing flies them back in ──
  const openProjects = useCallback(
    (platform: Platform) => {
      if (deckOpenRef.current) return;
      deckOpenRef.current = true;
      setSection2Clicked(true);
      window.setTimeout(() => setProjectsType(platform), 450);
    },
    [],
  );

  const closeProjectsModal = useCallback(() => {
    setIsClosingProjects(true);
    setSection2Clicked(false);
    setSection2SlidingIn(true);
    setHasReturnedFromProjects(true);
    window.setTimeout(() => {
      setProjectsType(null);
      setIsClosingProjects(false);
    }, 400);
    window.setTimeout(() => {
      setSection2SlidingIn(false);
    }, 900);
  }, []);

  const navigate = useCallback(
    (idx: number) => {
      if (projectsType) closeProjectsModal();
      goTo(idx);
    },
    [projectsType, closeProjectsModal, goTo],
  );

  const sectionStyle = (idx: number): React.CSSProperties => {
    const active = currentSection === idx;
    return {
      position: "absolute",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity: active ? 1 : 0,
      transform: active
        ? "translateY(0px) scale(1)"
        : `translateY(${currentSection > idx ? -70 : 70}px) scale(0.96)`,
      // A touch of depth-of-field while sections cross
      filter: active ? "none" : "blur(8px)",
      transition: `opacity 0.9s ${EASE}, transform 0.9s ${EASE}, filter 0.9s ${EASE}, visibility 0s linear ${active ? "0s" : "0.9s"}`,
      visibility: active ? "visible" : "hidden",
      pointerEvents: active ? "auto" : "none",
      zIndex: active ? 20 : 5,
    };
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#020817] font-sans text-slate-200">
      <CustomCursor />

      {/* Breathing navy backdrop */}
      <div className="absolute inset-0 z-0 bg-breathe-a" aria-hidden="true" />
      <div className="absolute inset-0 z-0 bg-breathe-b" aria-hidden="true" />

      {/* ── SECTION 1: HERO (PREMIUM CINEMATIC DUAL SPOTLIGHT HERO) ── */}
      <section aria-label="Home" style={sectionStyle(0)}>
        <HeroSection isActive={currentSection === 0} onExploreClick={() => goTo(1)} />
      </section>

      {/* ── SECTION 2: WEB VS MOBILE SPLIT SHOWCASE ── */}
      <section aria-label="Work" style={sectionStyle(1)}>
        <WorkShowcase
          isActive={currentSection === 1}
          clicked={section2Clicked}
          slidingIn={section2SlidingIn}
          hasReturned={hasReturnedFromProjects}
          webTitles={WEB_PROJECTS.map((p) => p.title)}
          mobileTitles={MOBILE_PROJECTS.map((p) => p.title)}
          onSelect={openProjects}
        />
      </section>

      {/* ── SECTION 3: ABOUT ME (FOUNDER SHOWCASE) ── */}
      <section aria-label="About" style={sectionStyle(2)}>
        <AboutSection isActive={currentSection === 2} onContactClick={() => goTo(3)} />
      </section>

      {/* ── SECTION 4: LET'S CREATE TOGETHER / CONTACT ── */}
      <section aria-label="Contact" style={sectionStyle(3)}>
        <ContactSection isActive={currentSection === 3} onViewWork={() => goTo(1)} onBackToTop={() => goTo(0)} />
      </section>

      <SiteChrome current={currentSection} labels={SECTION_LABELS} onNavigate={navigate} />

      {/* ── 3D PROJECTS DECK (Smooth Luxury Deck Deal + Sequential Laser Scanner) ── */}
      {projectsType && (
        <ProjectDeck
          type={projectsType}
          projects={projectsType === "web" ? WEB_PROJECTS : MOBILE_PROJECTS}
          isClosing={isClosingProjects}
          onClose={closeProjectsModal}
        />
      )}

      {/* Film grain over everything but Pixel and the cursor */}
      <div className="grain z-[105]" aria-hidden="true" />

      {/* ── LEFT-EDGE VERTICAL DYNAMIC ISLAND (Always on top across all sections & project deck) ── */}
      <VerticalDynamicIsland currentSection={currentSection} projectsType={projectsType} onNavigate={navigate} />
    </main>
  );
}
