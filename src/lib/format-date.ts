/** "2026-03-09" → "9 March 2026". Fixed locale and zone, so server and browser agree. */
export const formatDate = (day: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }) =>
	new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
