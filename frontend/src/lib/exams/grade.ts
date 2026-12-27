// Only compare the answer formats validated in the indexed source keys.
export function matches(key: string, input: string) {
  const value = input.trim().toUpperCase();
  const expected = key.slice(4);
  if (key.startsWith("NAT ")) {
    const [min, max] = expected.split(" to ").map(Number);
    return (
      /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value) &&
      Number(value) >= min &&
      Number(value) <= max
    );
  }
  if (key.startsWith("MCQ "))
    return /^[A-D]$/.test(value) && expected === value;
  if (!key.startsWith("MSQ ") || !/^[A-D](?:[,; ]*[A-D]){0,3}$/.test(value))
    return false;
  return (
    value.replace(/[,; ]/g, "").split("").sort().join(";") ===
    expected.split(";").sort().join(";")
  );
}
