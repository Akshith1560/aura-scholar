import "./style.css";
export const metadata = { title: "TG ECET · Aura Scholar" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
