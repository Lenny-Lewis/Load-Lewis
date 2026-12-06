// The festive season: 1 December to 6 January. Every Christmas touch on the site
// checks isFestive(), so it all switches on and off by date with nothing to remove.
//
// For testing outside the season, add ?festive=1 (or ?festive=0 to turn it off)
// to any URL. The choice lasts for the browser tab's session.

const OVERRIDE_KEY = "festive-override";

const readOverride = () => {
  if (typeof window === "undefined") return null;
  try {
    const param = new URLSearchParams(window.location.search).get("festive");
    if (param === "1" || param === "0") {
      window.sessionStorage.setItem(OVERRIDE_KEY, param);
      return param === "1";
    }
    const stored = window.sessionStorage.getItem(OVERRIDE_KEY);
    return stored === null ? null : stored === "1";
  } catch {
    return null;
  }
};

const inSeason = (date) => {
  const month = date.getMonth(); // 0 = January, 11 = December
  return month === 11 || (month === 0 && date.getDate() <= 6);
};

// Worked out once per page load, so every component agrees.
const FESTIVE = readOverride() ?? inSeason(new Date());

export const isFestive = () => FESTIVE;

// The January that festive "book a new-year start" wording refers to.
export const newYear = (date = new Date()) =>
  date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
