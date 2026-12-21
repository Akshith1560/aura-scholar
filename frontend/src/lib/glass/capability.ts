export type Tier = "solid" | "blur" | "lens";
export function glassTier() {
  const matches = (query: string) => matchMedia(query).matches;
  if (
    matches(
      "(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)",
    ) ||
    document.documentElement.dataset.theme === "contrast" ||
    !CSS.supports("backdrop-filter: blur(1px)")
  )
    return "solid";
  if (
    !matches(
      "(pointer: fine) and (hover: hover) and (min-width: 900px) and (prefers-reduced-motion: no-preference)",
    ) ||
    !CSS.supports("backdrop-filter: url(#lens)") ||
    !("chrome" in window) ||
    !("WebGL2RenderingContext" in window) ||
    navigator.hardwareConcurrency < 4
  )
    return "blur";
  return "lens";
}
