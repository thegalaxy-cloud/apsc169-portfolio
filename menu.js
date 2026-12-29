// The dropdown opens without this file. This closes it on Escape, or when you click or tab away.
for (const menu of document.querySelectorAll('.site-header details')) {
  const close = (event) => { if (!menu.contains(event.target)) menu.open = false; };
  document.addEventListener('click', close);
  document.addEventListener('focusin', close);
  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
}
