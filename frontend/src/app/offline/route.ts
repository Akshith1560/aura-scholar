import questions from "../../lib/practice.json";

export const dynamic = "force-static";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function GET() {
  const cards = questions
    .map(
      (q) => `<article>
 <small>${escapeHtml(q.section)} · 2025 · Q${escapeHtml(String(q.number))}</small>
 <h2>${escapeHtml(q.stem)}</h2>
 <ol type="A">${q.options.map((o) => "<li>" + escapeHtml(o) + "</li>").join("")}</ol>
 <details><summary>Check answer</summary><p>${escapeHtml(q.options[q.answer] ?? "")}</p><p>${escapeHtml(q.solution)}</p>${q.shortcut ? `<p><strong>Quick check:</strong> ${escapeHtml(q.shortcut)}</p>` : ""}</details>
 </article>`,
    )
    .join("");
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline practice · Aura Scholar</title>
 <style>body{background:#101322;color:#f6f6ff;font:17px/1.55 system-ui;max-width:670px;padding:24px;margin:auto;overflow-wrap:anywhere}
 article{background:#20253b;padding:20px;border-radius:24px;margin:20px 0}h2{font-size:1.15em}small,summary,a{color:#bbdcff}summary{cursor:pointer;padding:12px 0}</style>
 <main><a href="/">Reconnect to planner</a><h1>Offline practice</h1><p>Adapted study questions from all branches. This page keeps no scores or private data.</p>${cards}</main></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
