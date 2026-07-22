// Explicit local PostCSS config so Next.js uses THIS (no Tailwind) and does not
// walk up the directory tree and pick up an unrelated project's tailwind config.
module.exports = {
  plugins: {
    autoprefixer: {},
  },
};
