export const DAY_MS = 86400000;
// Activity dates follow Kazakhstan local time.
export const DAY_OFFSET_MS = 5 * 3600000;
export const activityDay = time => Math.floor((time + DAY_OFFSET_MS) / DAY_MS);
