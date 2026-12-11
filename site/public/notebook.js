(() => {
  const snippets = document.querySelectorAll('.code_cell .input_area pre, .text_cell pre');
  if (!snippets.length) return;

  const status = document.createElement('div');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  document.querySelector('main').append(status);

  for (const pre of snippets) {
    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    const label = document.createElement('span');
    label.className = 'code-toolbar__label';
    label.textContent = 'Code';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Copy code';
    toolbar.append(label, button);
    (pre.closest('.highlight') ?? pre).before(toolbar);

    let reset;
    button.addEventListener('click', async () => {
      clearTimeout(reset);
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(pre.textContent);
        status.textContent = 'Code copied to clipboard.';
        button.textContent = 'Copied!';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Clipboard unavailable. The code is selected for manual copying.';
        button.textContent = 'Selected for copy';
      }
      reset = setTimeout(() => { button.textContent = 'Copy code'; }, 2200);
    });
  }
})();
