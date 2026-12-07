export function insertAtCursor(current: string, snippet: string): string {
  if (!current.trim()) return snippet;
  if (current.endsWith(' ') || current.endsWith('\n')) {
    return `${current}${snippet}`;
  }
  return `${current} ${snippet}`;
}
