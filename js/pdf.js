/** Counts which 100 day chart was downloaded. The name only, like the 365 day charts in chart.js. */
for (const a of document.querySelectorAll('.pdfs a')) {
  a.addEventListener('click', () => window.umami?.track?.(`chart100-pdf-${a.href.match(/(\d+)-rupee\.pdf$/)[1]}`));
}
