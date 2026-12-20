import "./style.css";
export const metadata = {
  description:
    "Plan your TG ECET study time by exam weight and browse engineering syllabus units.",
  title: "TG ECET · Aura Scholar",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
