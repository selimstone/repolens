/** Validates Git refs using the restrictions enforced by git-check-ref-format. */
export function isValidGitRef(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 255) return false;
  if (value === "@" || value.startsWith("/") || value.endsWith("/") || value.includes("//") || value.includes("..") || value.includes("@{")) return false;

  const forbidden = ["~", "^", ":", "?", "*", "[", "\\"];
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f || forbidden.includes(character)) return false;
  }

  return value.split("/").every((part) =>
    part.length > 0 &&
    !part.startsWith(".") &&
    !part.endsWith(".") &&
    !part.toLowerCase().endsWith(".lock")
  );
}
