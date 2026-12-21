"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { glassTier } from "../../lib/glass/capability";

const bezel =
  "data:image/svg+xml," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="80" preserveAspectRatio="none">
<defs><radialGradient id="rim"><stop offset=".72" stop-color="#808080"/><stop offset=".94" stop-color="#b06080"/><stop offset="1" stop-color="#509080"/></radialGradient></defs>
<rect width="100%" height="100%" fill="url(#rim)"/></svg>`);

export function SvgRefractionDefs() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      style={{ position: "absolute" }}
    >
      <defs>
        <filter
          id="aura-lens"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={bezel}
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="rim"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="rim"
            scale="8"
            xChannelSelector="R"
            yChannelSelector="G"
            result="lens"
          />
          <feOffset in="lens" dx=".6" result="shift" />
          <feColorMatrix
            in="shift"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="red"
          />
          <feColorMatrix
            in="lens"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="cyan"
          />
          <feBlend in="red" in2="cyan" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
}

type Variant = "regular" | "clear" | "tinted";
export function LiquidGlassSurface({
  children,
  variant,
}: {
  children: ReactNode;
  variant?: Variant;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let frame = 0;
    let x = 0,
      y = 0;
    function paint() {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--px", x - rect.left + "px");
      el.style.setProperty("--py", y - rect.top + "px");
      frame = 0;
    }
    function move(e: PointerEvent) {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function refresh() {
      el.dataset.tier = glassTier();
      el.removeEventListener("pointermove", move);
      if (el.dataset.tier === "lens")
        el.addEventListener("pointermove", move, { passive: true });
    }
    const queries = [
      "(prefers-reduced-motion: reduce)",
      "(prefers-reduced-transparency: reduce)",
      "(forced-colors: active)",
      "(prefers-contrast: more)",
      "(min-width: 900px)",
      "(pointer: fine)",
    ].map((q) => matchMedia(q));
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    queries.forEach((q) => q.addEventListener("change", refresh));
    refresh();
    return () => {
      observer.disconnect();
      queries.forEach((q) => q.removeEventListener("change", refresh));
      el.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <header ref={ref} className="glass" data-variant={variant}>
      {children}
    </header>
  );
}

export function GlassEffectContainer({ children }: { children: ReactNode }) {
  return <div className="control-group">{children}</div>;
}
