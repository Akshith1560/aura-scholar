export const methods = [
  "Squares ending in 5",
  "Products near 100",
  "Multiply by 11",
  "Difference of squares",
  "Multiply by 25",
  "Swap percentages",
] as const;
export function example(method: number, step: number) {
  const n = 1 + (step % 19);
  switch (method) {
    case 0: {
      const x = 10 * n + 5;
      return {
        prompt: x + "²",
        value: x * x,
        hint: "Multiply the digits before 5 by the next integer. Append 25.",
        work:
          n +
          " × " +
          (n + 1) +
          " = " +
          n * (n + 1) +
          ". Append 25 to get " +
          x * x +
          ". This works because (10a + 5)² = 100a(a + 1) + 25.",
      };
    }
    case 1: {
      const a = 1 + ((step * 7 + 2) % 19),
        b = 1 + ((step * 5 + 3) % 19);
      const x = 100 - a,
        y = 100 - b;
      return {
        prompt: x + " × " + y,
        value: x * y,
        hint: "Subtract either deficit from the other number. Multiply by 100, then add the product of both deficits.",
        work:
          "The gaps to 100 are " +
          a +
          " and " +
          b +
          ". So (" +
          x +
          " − " +
          b +
          ") × 100 + " +
          a +
          " × " +
          b +
          " = " +
          x * y +
          ". Addition handles any carry when the gap product exceeds 99.",
      };
    }
    case 2: {
      const x = 10 + ((step * 17 + 47) % 90);
      const a = Math.floor(x / 10),
        b = x % 10;
      return {
        prompt: x + " × 11",
        value: x * 11,
        hint: "For two digits, insert their sum between them. Carry a ten into the hundreds if needed.",
        work:
          a +
          " + " +
          b +
          " = " +
          (a + b) +
          ". Use " +
          (a + Math.floor((a + b) / 10)) +
          " hundreds, " +
          ((a + b) % 10) +
          " tens and " +
          b +
          " units. This is 10 × " +
          x +
          " + " +
          x +
          ".",
      };
    }
    case 3: {
      const x = 20 + 10 * (n % 8),
        d = 1 + ((step * 3 + 1) % 9);
      return {
        prompt: x - d + " × " + (x + d),
        value: x * x - d * d,
        hint: "Find the midpoint of the factors. Square the midpoint and subtract the squared gap from the midpoint.",
        work:
          "The midpoint is " +
          x +
          ". By (a − b)(a + b) = a² − b², the product is " +
          x * x +
          " − " +
          d * d +
          " = " +
          (x * x - d * d) +
          ".",
      };
    }
    case 4: {
      const x = 4 * (n + 8);
      return {
        prompt: x + " × 25",
        value: x * 25,
        hint: "Use 25 = 100 ÷ 4. Divide the other factor by four first if it divides evenly.",
        work:
          x + " ÷ 4 = " + x / 4 + ". Multiplying by 100 gives " + x * 25 + ".",
      };
    }
    default: {
      const x = 4 * n,
        y = [25, 50, 75][step % 3];
      return {
        prompt: x + "% of " + y,
        value: (x * y) / 100,
        hint: "Swap the numbers if the second percentage is easier. Both expressions equal the product divided by 100.",
        work:
          y +
          "% of " +
          x +
          " is " +
          y / 25 +
          " × (" +
          x +
          " ÷ 4) = " +
          (x * y) / 100 +
          ".",
      };
    }
  }
}
