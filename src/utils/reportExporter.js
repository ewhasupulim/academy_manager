import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

const A4_PX_W = 794;
const A4_PX_H = 1123;

export const sanitizeFileName = (name) =>
  String(name || 'report')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '') || 'report';

const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

const dataUrlToBlob = (dataUrl) => {
  const [header, b64] = dataUrl.split(',');
  const mime = (header.match(/data:(.*?);/) || [])[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

const createIsolatedRenderFrame = async (coreStyles) => {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-14000px';
  iframe.style.top = '0';
  iframe.style.width = `${A4_PX_W}px`;
  iframe.style.height = `${A4_PX_H + 80}px`;
  iframe.style.border = 'none';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://cdn.jsdelivr.net/npm/font-kopubworld@1.0.3/dotum.min.css" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700;800&display=swap" rel="stylesheet" />
    <style>
      html, body {
        margin: 0; padding: 0; background: #F4F8FB; color: #1E293B;
        width: ${A4_PX_W}px;
      }
      ${coreStyles}
      .report-page.rc-page {
        width: ${A4_PX_W}px;
        height: ${A4_PX_H}px;
        min-height: ${A4_PX_H}px;
        padding: 0;
        background: #F4F8FB;
        display: flex;
        flex-direction: column;
        position: relative;
      }
      /* html2canvas CJK webfont baseline optical centering for .rc-* */
      .rc-hero-pill,
      .rc-kpi-chip,
      .rc-unit-pill,
      .rc-comment-tag {
        padding-top: 1px !important;
        padding-bottom: 5px !important;
        line-height: 1.1 !important;
      }
      .rc-g-cell {
        padding-top: 2px !important;
        padding-bottom: 6px !important;
      }
      .rc-q-box {
        padding-top: 4.5px !important;
        padding-bottom: 8.5px !important;
      }
      .rc-grade-badge {
        padding-bottom: 4px !important;
      }
      .rc-donut-center {
        padding-bottom: 4px !important;
      }
      .rc-avg-badge {
        padding-top: 0 !important;
        padding-bottom: 3.5px !important;
      }
    </style>
  </head><body><div id="render-root"></div></body></html>`);
  doc.close();

  // Wait for Google Fonts stylesheet + font faces to load
  await new Promise((resolve) => {
    const done = () => setTimeout(resolve, 180);
    if (iframe.contentWindow.document.readyState === 'complete') done();
    else iframe.onload = done;
  });

  if (doc.fonts && doc.fonts.ready) {
    try {
      await Promise.race([
        doc.fonts.ready,
        new Promise(r => setTimeout(r, 3500))
      ]);
    } catch (_) {}
  }

  return {
    iframe,
    doc,
    root: doc.getElementById('render-root'),
    cleanup: () => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
  };
};

const capturePagesAsJpeg = async (frameCtx, html) => {
  frameCtx.root.innerHTML = html;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  const pageEls = Array.from(frameCtx.root.querySelectorAll('.report-page'));
  const results = [];

  for (const el of pageEls) {
    const h = Math.max(A4_PX_H, el.scrollHeight);
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#F4F8FB',
      width: A4_PX_W,
      height: h,
      windowWidth: A4_PX_W,
      windowHeight: h,
      logging: false
    });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    results.push({ dataUrl, width: canvas.width, height: canvas.height });
  }

  return results;
};

const buildPdfBlob = (renderedPages) => {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });
  const pageW = 210;
  const pageH = 297;

  renderedPages.forEach((p, idx) => {
    if (idx > 0) pdf.addPage();
    const imgRatio = p.width / p.height;
    const pageRatio = pageW / pageH;
    let drawW = pageW;
    let drawH = pageH;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio < pageRatio) {
      drawH = pageH;
      drawW = pageH * imgRatio;
      offsetX = (pageW - drawW) / 2;
    } else {
      drawW = pageW;
      drawH = pageW / imgRatio;
      offsetY = 0;
    }
    pdf.addImage(p.dataUrl, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
  });

  return pdf.output('blob');
};

export async function exportSingleReportFile({ html, fileBaseName, format, coreStyles }) {
  const frameCtx = await createIsolatedRenderFrame(coreStyles);
  try {
    const pages = await capturePagesAsJpeg(frameCtx, html);
    const safeBase = sanitizeFileName(fileBaseName);

    if (format === 'jpg') {
      for (let i = 0; i < pages.length; i++) {
        const blob = dataUrlToBlob(pages[i].dataUrl);
        const fname = pages.length === 1 ? `${safeBase}.jpg` : `${safeBase}_${i + 1}p.jpg`;
        triggerBlobDownload(blob, fname);
        if (i + 1 < pages.length) {
          await new Promise(r => setTimeout(r, 260));
        }
      }
      return { count: pages.length };
    }

    const pdfBlob = buildPdfBlob(pages);
    triggerBlobDownload(pdfBlob, `${safeBase}.pdf`);
    return { count: 1 };
  } finally {
    frameCtx.cleanup();
  }
}

export async function exportBatchReportsZip({
  items,
  format,
  zipFileName,
  coreStyles,
  onProgress,
  cancelRef
}) {
  const frameCtx = await createIsolatedRenderFrame(coreStyles);
  const zip = new JSZip();
  const usedNames = new Set();

  const makeUniqueBase = (raw) => {
    const base = sanitizeFileName(raw);
    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }
    let idx = 2;
    while (usedNames.has(`${base}_${idx}`)) idx++;
    const unique = `${base}_${idx}`;
    usedNames.add(unique);
    return unique;
  };

  try {
    let completed = 0;
    for (let i = 0; i < items.length; i++) {
      if (cancelRef?.current) {
        return { cancelled: true, completed };
      }
      const item = items[i];
      if (onProgress) {
        onProgress({ current: i + 1, total: items.length, label: item.label || item.fileBaseName });
      }
      const pages = await capturePagesAsJpeg(frameCtx, item.html);
      const uniqueBase = makeUniqueBase(item.fileBaseName);

      if (format === 'jpg') {
        pages.forEach((p, pIdx) => {
          const b64 = p.dataUrl.split(',')[1];
          const fname = pages.length === 1 ? `${uniqueBase}.jpg` : `${uniqueBase}_${pIdx + 1}p.jpg`;
          zip.file(fname, b64, { base64: true });
        });
      } else {
        const pdfBlob = buildPdfBlob(pages);
        zip.file(`${uniqueBase}.pdf`, pdfBlob);
      }
      completed++;
    }

    if (cancelRef?.current) {
      return { cancelled: true, completed };
    }

    if (onProgress) {
      onProgress({ current: items.length, total: items.length, label: 'ZIP 파일 압축 중...' });
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(zipBlob, `${sanitizeFileName(zipFileName)}.zip`);
    return { cancelled: false, completed };
  } finally {
    frameCtx.cleanup();
  }
}
