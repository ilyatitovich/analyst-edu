/** Build a Postgres-safe ephemeral schema name for writable practice. */
export function writeSchemaName(ownerKey: string, taskSlug: string): string {
  const ownerPart =
    ownerKey.replace(/[^a-z0-9]/gi, '').slice(0, 12).toLowerCase() || 'anon';
  const taskPart = taskSlug
    .replace(/[^a-z0-9_]/gi, '')
    .slice(0, 24)
    .toLowerCase();
  return `w_${ownerPart}_${taskPart}`.slice(0, 63);
}

export function quoteIdent(ident: string): string {
  return `"${ident.replaceAll('"', '""')}"`;
}
