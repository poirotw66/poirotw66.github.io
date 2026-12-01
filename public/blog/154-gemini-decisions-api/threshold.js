const exercise = document.querySelector('[data-decisions-threshold]');
const controls = exercise.querySelector('[data-threshold-controls]');
const input = controls.querySelector('input');
const value = controls.querySelector('[data-threshold-value]');
const outcome = controls.querySelector('[data-threshold-outcome]');
const checks = Array.from(controls.querySelectorAll('[data-threshold-check]'), (label) => ({
  label,
  score: Number(label.dataset.thresholdCheck),
}));
const { review, route, pass, below } = exercise.dataset;

function renderThreshold() {
  const threshold = input.valueAsNumber;
  const formatted = threshold.toFixed(2);
  input.setAttribute('aria-valuetext', formatted);
  value.textContent = formatted;

  const result = checks.some(({ score }) => score < threshold) ? review : route;
  if (outcome.textContent !== result) outcome.textContent = result;

  for (const { label, score } of checks) {
    const status = score < threshold ? below : pass;
    if (label.textContent !== status) label.textContent = status;
  }
}

input.addEventListener('input', renderThreshold);
renderThreshold();
controls.hidden = false;
exercise.querySelector('[data-threshold-fallback]').hidden = true;
