# Visual foundation
Existing section colours correspond to engineering, maths, physics and chemistry in descending mark order. Preserve those associations when switching themes. Use 44px minimum targets and 16px controls.

## Theme foundation
The OKLCH variables live in frontend/src/app/tokens.css. Dark is the default, while enhanced contrast preferences select black and white. The header uses one backdrop filter. The content, form controls and native appearance dialog have solid fills. The 28px outer radius and 12px inset yield a 16px control radius. Reduced transparency and high contrast disable blur.

## Header effects
One header owns the backdrop. Desktop Chromium with fine input, WebGL2 support and four or more logical cores can opt into a radial SVG displacement map and a 0.6px red-channel offset. A pointer highlight follows one animation frame at a time. Other browsers use CSS blur when available. Solid mode takes priority over all variants.
