const copyStatus = document.querySelector('.publisher-status');
document.querySelectorAll('.publisher-copy').forEach(control => {
  const urlField = control.querySelector('input');
  const copyButton = control.querySelector('button');
  copyButton.addEventListener('click', async () => {
    copyStatus.textContent = '';
    try {
      await navigator.clipboard.writeText(urlField.value);
      copyStatus.textContent = 'Link copied.';
    } catch {
      urlField.focus();
      urlField.select();
      copyStatus.textContent = 'The link is selected. Copy it using your browser or keyboard.';
    }
  });
  copyButton.hidden = false;
});

const printButton = document.getElementById('print-worksheet');
printButton.addEventListener('click', () => window.print());
printButton.hidden = false;
