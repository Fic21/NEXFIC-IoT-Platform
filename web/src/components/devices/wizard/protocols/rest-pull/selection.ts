export function toggleSelectedDiscoveryField(
  current: string[],
  id: string
): string[] {
  return current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id];
}
