const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The festival night of a set, "Wed 8 Jul": nights run from noon to noon, so 01:00 belongs to the night before. */
export function nightOf(startsAt: string): string {
  const [y, m, d] = startsAt.slice(0, 10).split('-').map(Number);
  const day = new Date(y, m - 1, d - (Number(startsAt.slice(11, 13)) < 12 ? 1 : 0));
  return `${DAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
}
