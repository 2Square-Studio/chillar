/** The printable chart on the guide page. */
import { inr, short, MAX_STEP } from './logic.js';

const step = document.getElementById('step'), cells = [...document.querySelectorAll('#chart365 span')];
step.addEventListener('input', () => {
  const n = Math.min(MAX_STEP, Number(step.value.replace(/\D/g, '')) || 0);
  step.value = n || '';
  cells.forEach((c, i) => { c.textContent = short((i + 1) * (n || 1)); });
  document.getElementById('total').textContent = `Total: ${inr(66795 * (n || 1))}`;
});
document.getElementById('print').onclick = () => window.print();

/* Counts which chart was downloaded. Done here and not with Umami's HTML attributes, because those open the link instead of saving it. */
for (const a of document.querySelectorAll('.pdfs a')) {
  a.addEventListener('click', () => window.umami?.track?.(`chart-pdf-${a.href.match(/(\d+)-rupee\.pdf$/)[1]}`));
}
