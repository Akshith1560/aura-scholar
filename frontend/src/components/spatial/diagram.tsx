"use client";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Box, RotateCcw } from "lucide-react";
const Scene = lazy(() => import("./scene").catch(() => ({ default: Failure })));
function Failure({ fallback }: { fallback: () => void }) {
  useEffect(() => {
    fallback();
  }, [fallback]);
  return <></>;
}
export function Diagram({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);
  const [notice, setNotice] = useState("");
  const [angle, rotate] = useState(0);
  useEffect(() => {
    const motion = matchMedia(
      "(prefers-reduced-motion: reduce), (prefers-contrast: more)",
    );
    const check = () => {
      if (
        motion.matches ||
        document.documentElement.dataset.theme === "contrast"
      )
        setActive(false);
    };
    motion.addEventListener("change", check);
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", check);
    };
  }, []);
  function unavailable() {
    setActive(false);
    setNotice("3D unavailable. Showing the flat chart.");
  }
  function toggle() {
    setNotice("");
    if (active) {
      setActive(false);
      return;
    }
    if (
      matchMedia("(prefers-reduced-motion: reduce), (prefers-contrast: more)")
        .matches ||
      document.documentElement.dataset.theme === "contrast"
    ) {
      setNotice("The flat chart respects your motion or contrast preferences.");
      return;
    }
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      unavailable();
      return;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    setActive(true);
  }
  return (
    <div className="diagram">
      <button type="button" aria-pressed={active} onClick={toggle}>
        <Box size={18} />
        {active ? "Use flat chart" : "Explore in 3D"}
      </button>
      {active ? (
        <>
          <div className="spatial">
            <Suspense fallback={<div role="status">Loading chart…</div>}>
              <Scene angle={angle} fallback={unavailable} />
            </Suspense>
          </div>
          <div className="rotation">
            <input
              type="range"
              min="-180"
              max="180"
              value={angle}
              onChange={(e) => rotate(+e.target.value)}
              aria-label="Rotate chart"
              aria-valuetext={angle + " degrees"}
            />
            <button aria-label="Reset rotation" onClick={() => rotate(0)}>
              <RotateCcw size={18} />
            </button>
          </div>
        </>
      ) : (
        children
      )}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
