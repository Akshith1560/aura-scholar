export const marks = [100, 50, 25, 25] as const;

export function allocate(minutes: number) {
  const total = marks.reduce<number>((sum, value) => sum + value, 0);
  return marks.map((value) => (minutes * value) / total);
}
