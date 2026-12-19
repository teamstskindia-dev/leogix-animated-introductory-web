/** Matches the original page: honours the user's reduced-motion setting. */
export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
