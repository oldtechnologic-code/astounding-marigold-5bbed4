/** Historical option identifiers are accepted for request compatibility only. */
export function uniqueOptionIds(ids: string[]): string[] {
  return [...new Set(ids)];
}
