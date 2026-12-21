/**
 * Sanitizes free-text inputs submitted by users or admins.
 * Strips HTML tags and control characters, collapses repeated whitespace,
 * and truncates to the allowed maximum length.
 */
export function sanitizeTextInput(
  value: string | null | undefined,
  maxLength: number,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const stripped = value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length === 0) {
    return null;
  }

  return stripped.slice(0, maxLength);
}
