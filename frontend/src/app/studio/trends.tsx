"use client";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
type Point = { at: string; score: number; total: number };
export default function Trends({ results }: { results: Point[] }) {
  const points = results
    .slice()
    .reverse()
    .map((r, i) => ({
      attempt: i + 1,
      accuracy: Math.round((100 * r.score) / r.total),
    }));
  return (
    <figure>
      <figcaption>Accuracy by attempt · oldest first</figcaption>
      <ResponsiveContainer height={200} width="100%" minWidth={0}>
        <LineChart data={points} margin={{ right: 14, top: 18 }}>
          <CartesianGrid vertical={false} stroke="var(--edge)" />
          <XAxis dataKey="attempt" stroke="var(--secondary)" />
          <YAxis
            width={48}
            domain={[0, 100]}
            unit="%"
            stroke="var(--secondary)"
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              borderColor: "var(--edge)",
            }}
          />
          <Line
            dataKey="accuracy"
            unit="%"
            stroke="var(--tone-2)"
            strokeWidth={3}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
