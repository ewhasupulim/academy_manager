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
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Noto+Serif+KR:wght@400;600;700;900&display=swap" rel="stylesheet" />
    <style>
      html, body {
        margin: 0; padding: 0; background: #ffffff; color: #0f172a;
        width: ${A4_PX_W}px;
      }
      ${coreStyles}
      .report-page {
        width: ${A4_PX_W}px;
        min-height: ${A4_PX_H}px;
        padding: 49px 53px 45px 53px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        position: relative;
      }
      /* html2canvas CJK webfont baseline optical centering */
      .rp-cmp-badge,
      .rp-cmp-pill,
      .rp-level-pill {
        padding-top: 0 !important;
        padding-bottom: 6px !important;
        line-height: 1 !important;
      }
      .rp-unit-table th {
        padding-top: 4px !important;
        padding-bottom: 10px !important;
      }
      .rp-unit-table td {
        padding-top: 4px !important;
        padding-bottom: 9px !important;
      }
      .rp-unit-table td.bar-cell {
        padding-top: 5px !important;
        padding-bottom: 5px !important;
      }
      .rp-cmp-wrong-box {
        padding-top: 5px !important;
        padding-bottom: 11px !important;
      }
      .rp-retake-notice {
        padding-top: 6px !important;
        padding-bottom: 10px !important;
      }
      .rp-comment-box {
        padding-top: 8px !important;
        padding-bottom: 12px !important;
      }
      .rp-plan-box, .rp-cheer-box {
        padding-top: 12px !important;
        padding-bottom: 17px !important;
      }
      .rp-cmp-card {
        padding-top: 7px !important;
        padding-bottom: 13px !important;
      }
      .rp-diff-card {
        padding-top: 7px !important;
        padding-bottom: 12px !important;
      }
      .rp-score-ring {
        padding-top: 0 !important;
        padding-bottom: 7px !important;
      }
      .rp-grade-bar-head {
        padding-top: 4px !important;
        padding-bottom: 10px !important;
      }
      .rp-grade-bar-cell {
        padding-top: 4px !important;
        padding-bottom: 9px !important;
      }
      .rp-dual-tag {
        position: relative;
        top: -2px;
      }
      .rp-legend .rp-sq {
        position: relative;
        top: 2px;
      }
      .rp-title-sep {
        position: relative;
        top: 2px;
      }
      .rp-title-sub {
        position: relative;
        top: 1px;
      }
      .rp-cmp-badge {
        position: relative;
        top: 1px;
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
      backgroundColor: '#ffffff',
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
        triggerBlobDownload(blob, `${safeBase}_${i + 1}p.jpg`);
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
          zip.file(`${uniqueBase}_${pIdx + 1}p.jpg`, b64, { base64: true });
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
