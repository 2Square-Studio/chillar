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
