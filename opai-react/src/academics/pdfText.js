/* Reads the text out of a PDF in the browser. pdf.js is loaded only when a PDF is dropped, so it never slows the page down. */
export async function pdfText(file) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(doc.numPages, 40); i++) {
    const page = await doc.getPage(i);
    const { items } = await page.getTextContent();
    /* rebuild lines from the text positions, so "Unit 1" stays on its own line */
    let line = ''; let y = null;
    for (const it of items) {
      const ny = Math.round(it.transform[5]);
      if (y !== null && Math.abs(ny - y) > 2) { out.push(line); line = ''; }
      line += it.str + (it.hasEOL ? '' : '');
      y = ny;
      if (it.hasEOL) { out.push(line); line = ''; y = null; }
    }
    if (line) out.push(line);
    out.push('');
  }
  return out.join('\n');
}
