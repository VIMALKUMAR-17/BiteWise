// All dates are handled as "YYYY-MM-DD" strings in the user's own time zone,
// so "today" is correct wherever the person is (the server never guesses).
const pad = (n) => String(n).padStart(2, "0");

export const toISODate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISODate = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const longDate = (s) => parseISODate(s).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
export const weekdayShort = (s) => parseISODate(s).toLocaleDateString("en-IN", { weekday: "short" });

export function relativeDay(s, today = toISODate()) {
  if (s === today) return "Today";
  const yesterday = new Date(parseISODate(today));
  yesterday.setDate(yesterday.getDate() - 1);
  if (s === toISODate(yesterday)) return "Yesterday";
  return parseISODate(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
