const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Reads an event date such as "Oct 25, 2027" or "October 25 2027".
 *
 * Dates are typed in by organizers, and phones differ in which formats
 * Date.parse accepts, so the text is read here instead.
 */
export function parseEventDate(text: string): Date | null {
  const match = /^\s*([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\s*$/i.exec(text);
  const month = match ? MONTHS.indexOf(match[1].toLowerCase()) : -1;

  return match && month !== -1 ? new Date(Number(match[3]), month, Number(match[2])) : null;
}

/**
 * Tells whether an event is still to come. Events count until the end of their
 * day, and stay listed when their date cannot be read.
 */
export function isUpcomingDate(text: string, now = new Date()): boolean {
  const date = parseEventDate(text);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return !date || date >= today;
}
