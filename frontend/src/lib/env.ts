import { z } from "zod/mini";
export const config = z
  .object({
    demo: z._default(z.enum(["true", "false"]), "true"),
    api: z.optional(z.url({ protocol: /^https?$/ })),
    name: z._default(
      z.string().check(z.trim(), z.minLength(1)),
      "Aura Scholar",
    ),
  })
  .check(
    z.refine(
      (v) => v.demo === "true" || !!v.api,
      "Set NEXT_PUBLIC_API_URL for live mode",
    ),
  );
export const env = config.parse({
  demo: process.env.NEXT_PUBLIC_DEMO_MODE,
  api: process.env.NEXT_PUBLIC_API_URL,
  name: process.env.NEXT_PUBLIC_APP_NAME,
});
