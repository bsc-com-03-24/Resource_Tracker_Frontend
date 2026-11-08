export function requestedDurationDaysError(value: string): string | undefined {
  const days = Number(value);
  return value.trim() && Number.isInteger(days) && days > 0
    ? undefined
    : "Enter a whole number of days greater than zero.";
}

export function parseRequestedDurationDays(value: string): number | undefined {
  return requestedDurationDaysError(value) ? undefined : Number(value);
}
