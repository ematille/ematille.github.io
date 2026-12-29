'use strict';
function choices(selector, select) {
  const buttons = document.querySelectorAll(selector);
  for (const button of buttons) button.addEventListener('click', () => {
    select(button);
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
  });
}
choices('[data-edition]', button => {
  document.querySelector('#page').src = '/imprint-media/salt-ledger-' + button.dataset.edition + '.png';
});
document.querySelector('.switch').hidden = false;
const steps = document.querySelector('.steps');
const caption = document.createElement('p');
caption.className = 'caption';
caption.setAttribute('aria-live', 'polite');
caption.textContent = steps.querySelector('[aria-pressed=true] span').textContent;
steps.append(caption);
choices('[data-view]', button => {
  caption.textContent = button.querySelector('span').textContent;
  const title = button.querySelector('b').textContent;
  const link = document.querySelector('#shot');
  link.href = '/imprint-media/' + button.dataset.view + '.png';
  link.setAttribute('aria-label', 'Enlarge ' + title + ' preview');
  const screen = document.querySelector('#screen');
  screen.alt = title + ' workspace in Imprint';
  screen.src = link.href;
});
