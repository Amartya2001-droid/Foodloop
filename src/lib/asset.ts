/** Resolve a public asset against the app's base path; data: and http(s) URLs pass through. */
export function asset(path: string): string {
  if (/^(data:|blob:|https?:)/.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}
