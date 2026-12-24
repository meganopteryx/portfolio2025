/** "2027-01-05" → "January 5, 2027" */
export function formatDate(date: string): string {
  // Date-only strings are read as UTC, so format in UTC too or the day can shift
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
}
