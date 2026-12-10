import { useEffect, useState } from "react";

export interface Viewport {
  w: number;
  h: number;
}

const read = (): Viewport =>
  typeof window === "undefined"
    ? { w: 1920, h: 1080 }
    : { w: window.innerWidth, h: window.innerHeight };

/** Window size, updated at most once per animation frame while resizing. */
export function useViewport(): Viewport {
  const [viewport, setViewport] = useState<Viewport>(read);

  useEffect(() => {
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setViewport(read()));
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return viewport;
}
