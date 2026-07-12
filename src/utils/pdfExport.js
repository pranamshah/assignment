// Vector PDF export via the browser's native print engine — crisp, selectable
// text, matches the live preview exactly, no server cost.

export const exportReportToPdf = async (previewElement, filenameBase) => {
  if (!previewElement) throw new Error('Preview element not found');

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }

  const clone = previewElement.cloneNode(true);
  clone.querySelectorAll('.no-export').forEach((el) => el.remove());
  Object.assign(clone.style, { gap: '0' });

  // Pull in the app's actual stylesheets (Tailwind utility classes etc.) —
  // the iframe starts with a blank document, so without this the clone
  // would render with none of its layout/typography rules applied.
  const styleTags = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((el) => el.outerHTML)
    .join('\n');

  const iframe = document.createElement('iframe');
  Object.assign(iframe.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
    visibility: 'hidden',
  });
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${filenameBase}</title>
${styleTags}
<style>
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #ffffff; }
  body { font-family: 'Times New Roman', Times, serif; }
  @page { size: A4; margin: 0; }
  .report-page { break-after: page; page-break-after: always; }
  .report-page:last-child { break-after: auto; page-break-after: auto; }
  table, tr, td, th { break-inside: avoid; page-break-inside: avoid; }
</style>
</head><body>${clone.outerHTML}</body></html>`);
  doc.close();

  await new Promise((resolve) => {
    const win = iframe.contentWindow;
    const ready = () => {
      const fontsReady = win.document.fonts?.ready || Promise.resolve();
      fontsReady.then(() => setTimeout(resolve, 200));
    };
    if (win.document.readyState === 'complete') ready();
    else win.addEventListener('load', ready);
  });

  iframe.contentWindow.focus();
  iframe.contentWindow.print();

  setTimeout(() => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }, 1500);
};
