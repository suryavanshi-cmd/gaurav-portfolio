/* Tailwind is used only by /reels. Next code-splits CSS per route segment, so
   app/reels/reels.css (and its preflight reset) loads on those pages alone and
   never touches the hand-written CSS the rest of the portfolio is built on. */
const config = { plugins: { '@tailwindcss/postcss': {} } };
export default config;
