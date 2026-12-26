import { Install } from "./install";
import "./style.css";
export const metadata = {
  description:
    "Plan your TG ECET study time by exam weight and browse engineering syllabus units.",
  title: "TG ECET · Aura Scholar",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
const restore = `try {
 const d = document.documentElement.dataset;
 d.theme = localStorage.getItem("aura-theme") || (matchMedia("(prefers-contrast: more)").matches ? "contrast" : "dark");
 d.glass = localStorage.getItem("aura-glass") || "regular";
} catch {}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restore }} />
      </head>
      <body>
        <Install />
        {children}
      </body>
    </html>
  );
}
