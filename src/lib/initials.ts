const TITLES = /^(mr|mrs|ms|miss|mx|dr|prof|engr|barr|rev|sir)\.?$/i;

/** The name to greet someone by: "Dr. Amaka Obi" gives "Amaka". */
export const firstName = (name: string) => {
  const words = name.trim().split(/\s+/);
  return words.find((w) => !TITLES.test(w)) ?? words[0];
};

/** First and last initials for an avatar, without titles: "Dr. Amaka Obi" gives "AO". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const names = words.filter((w) => !TITLES.test(w));
  const used = names.length ? names : words;
  const first = (w = "") => ([...w].find((c) => /\p{L}|\p{N}/u.test(c)) ?? "").toUpperCase();
  return first(used[0]) + (used.length > 1 ? first(used[used.length - 1]) : "") || "?";
}
