// January 15, 2027 at midnight in Moscow.
const newYearEnd = Date.UTC(2027, 0, 14, 21);

if (Date.now() < newYearEnd) {
  const banner = document.querySelector('[data-new-year-banner]');
  if (banner) banner.hidden = false;
}
