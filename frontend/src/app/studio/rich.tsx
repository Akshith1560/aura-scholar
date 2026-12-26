"use client";
import { useEffect, useRef, useId } from "react";
import "katex/dist/katex.min.css";

function Formula({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let current = true;
    import("katex")
      .then(({ default: katex }) => {
        if (!current || !ref.current) return;
        katex.render(text.slice(2, -2), ref.current, {
          displayMode: text.startsWith("$$"),
          trust: false,
          strict: "error",
          throwOnError: true,
          maxExpand: 200,
          maxSize: 12,
        });
      })
      .catch(() => {
        if (current && ref.current) ref.current.textContent = text;
      });
    return () => {
      current = false;
    };
  }, [text]);
  return (
    <span className="math" ref={ref}>
      {text}
    </span>
  );
}

function Diagram({ source }: { source: string }) {
  const id = "flow" + useId().replace(/[^a-z0-9]/gi, "");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let current = true;
    // Only support plain, short node-to-node flows. Reject config, HTML, links and callbacks.
    const [header, ...edges] = source.trim().split(/\r?\n/);
    if (
      !/^flowchart (TD|LR)$/.test(header) ||
      !edges.length ||
      edges.length > 24 ||
      edges.some(
        (e) =>
          !/^\s*[A-Za-z]\w{0,15}(\[[\p{L}\p{N} ,.+-]{1,60}\])?\s*-->\s*[A-Za-z]\w{0,15}(\[[\p{L}\p{N} ,.+-]{1,60}\])?\s*$/u.test(
            e,
          ),
      )
    )
      return;
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        if (!current) return;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          htmlLabels: false,
          suppressErrorRendering: true,
        });
        const { svg } = await mermaid.render(id, source);
        if (!current || !ref.current) return;
        const image = new Image();
        image.alt = source;
        image.src =
          "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        ref.current.replaceChildren(image);
      })
      .catch(() => {
        /* The source remains readable if rendering fails. */
      });
    return () => {
      current = false;
    };
  }, [source, id]);
  return (
    <div className="diagram" ref={ref}>
      {source}
    </div>
  );
}

export default function Rich({ text }: { text: string }) {
  const parts = text.split(
    /(\$\$[\s\S]{1,1400}?\$\$|\\\([^\n]{1,600}?\\\)|```mermaid\s[\s\S]{1,2000}?```)/g,
  );
  return (
    <div className="explanation">
      {parts.map((part, i) => {
        if (i % 2 === 0 || i > 47) return part;
        if (part.startsWith("```"))
          return <Diagram key={i} source={part.slice(10, -3).trim()} />;
        return <Formula key={i} text={part} />;
      })}
    </div>
  );
}
