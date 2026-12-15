// Finds the friendly label for a saved value, for example
// labelFor(BPO_PROCESSES, "voice") gives "Voice process / Customer support".
export function labelFor(
  options: { value: string; label: string }[],
  value: string | null | undefined
): string {
  return options.find((option) => option.value === value)?.label ?? "";
}

// Shows a salary range the Indian way, for example "₹15,000 to ₹22,000 per month".
export function formatSalaryRange(min: number, max: number): string {
  const format = (amount: number) => amount.toLocaleString("en-IN");
  if (min === max) return `₹${format(min)} per month`;
  return `₹${format(min)} to ₹${format(max)} per month`;
}