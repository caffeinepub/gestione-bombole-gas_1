/**
 * Format a gas quantity: values >= 1 kg shown as "X.XX kg",
 * values < 1 kg shown in grams, e.g. "300g".
 */
export function formatGas(kg: number): string {
  if (kg < 1) {
    const grams = Math.round(kg * 1000);
    return `${grams}g`;
  }
  return `${kg.toFixed(2)} kg`;
}
