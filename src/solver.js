// Checks if 4 numbers can make 24 using +, -, *, / with whole number intermediates
export function canMake24(nums) {
  return solve(nums.map(n => n));
}

function solve(numbers) {
  if (numbers.length === 1) {
    return Math.abs(numbers[0] - 24) < 0.0001;
  }

  // Try every pair
  for (let i = 0; i < numbers.length; i++) {
    for (let j = 0; j < numbers.length; j++) {
      if (i === j) continue;

      const remaining = numbers.filter((_, idx) => idx !== i && idx !== j);
      const a = numbers[i];
      const b = numbers[j];

      const results = [a + b, a - b, a * b];
      if (b !== 0 && a % b === 0) results.push(a / b);

      for (const result of results) {
        if (solve([...remaining, result])) return true;
      }
    }
  }

  return false;
}
