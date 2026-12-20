import { z } from "zod";
export const config = z
  .object({
    demo: z.enum(["true", "false"]).default("true"),
    api: z.url({ protocol: /^https?$/ }).optional(),
    name: z.string().trim().min(1).default("Aura Scholar"),
  })
  .refine(
    (v) => v.demo === "true" || !!v.api,
    "Set NEXT_PUBLIC_API_URL for live mode",
  );
export const env = config.parse({
  demo: process.env.NEXT_PUBLIC_DEMO_MODE,
  api: process.env.NEXT_PUBLIC_API_URL,
  name: process.env.NEXT_PUBLIC_APP_NAME,
});
