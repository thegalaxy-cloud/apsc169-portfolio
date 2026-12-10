const figures = document.querySelectorAll('a[data-figure]');

if (figures.length && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-dialog';
  dialog.setAttribute('aria-labelledby', 'image-dialog-title');
  dialog.setAttribute('aria-describedby', 'image-dialog-caption');
  dialog.innerHTML = `
    <div class="dialog-header">
      <p id="image-dialog-title">Image detail</p>
      <div class="dialog-actions">
        <form method="dialog"><button autofocus>Close</button></form>
        <button type="button" class="zoom-toggle" aria-controls="image-view">Zoom in</button>
        <a target="_blank" rel="noopener">Open original</a>
      </div>
    </div>
    <div class="dialog-image" id="image-view" role="region" aria-label="Image detail"><img alt=""></div>
    <p class="dialog-caption" id="image-dialog-caption"></p>`;
  document.body.append(dialog);

  const detail = dialog.querySelector('img');
  const viewport = dialog.querySelector('.dialog-image');
  const zoom = dialog.querySelector('.zoom-toggle');
  const fullSize = dialog.querySelector('.dialog-actions a');
  const title = dialog.querySelector('#image-dialog-title');
  const caption = dialog.querySelector('.dialog-caption');
  let opener;

  function setZoom(enlarged) {
    viewport.classList.toggle('is-zoomed', enlarged);
    viewport.tabIndex = enlarged ? 0 : -1;
    viewport.setAttribute('aria-label', enlarged ? 'Enlarged image. Use the arrow keys to scroll.' : 'Image detail');
    zoom.textContent = enlarged ? 'Fit image' : 'Zoom in';
    viewport.scrollTo(0, 0);
    if (enlarged) viewport.focus({preventScroll: true});
  }

  for (const figure of figures) {
    figure.setAttribute('aria-haspopup', 'dialog');
    const hint = document.createElement('span');
    hint.className = 'figure-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = 'Enlarge';
    figure.append(hint);
    figure.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const thumbnail = figure.querySelector('img');
      opener = figure;
      detail.src = figure.href;
      fullSize.href = figure.href;
      detail.alt = thumbnail.alt;
      detail.style.setProperty('--source-width', thumbnail.naturalWidth + 'px');
      title.textContent = figure.dataset.figure;
      caption.textContent = figure.closest('figure')?.querySelector('figcaption')?.textContent.trim() || thumbnail.alt;
      setZoom(false);
      dialog.showModal();
    });
  }

  zoom.addEventListener('click', () => setZoom(!viewport.classList.contains('is-zoomed')));
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));
}
