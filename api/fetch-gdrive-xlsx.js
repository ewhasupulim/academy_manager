export function extractGoogleDriveFileId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  const patterns = [
    /\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,80})/,
    /\/file\/d\/([a-zA-Z0-9_-]{15,80})/,
    /\/d\/([a-zA-Z0-9_-]{15,80})/,
    /[?&]id=([a-zA-Z0-9_-]{15,80})/,
    /^([a-zA-Z0-9_-]{15,80})$/
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m && m[1]) return m[1];
  }
  return '';
}

function isZipMagic(buf) {
  return buf && buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

export async function fetchGoogleDriveXlsxBuffer(rawUrlOrId) {
  const fileId = extractGoogleDriveFileId(rawUrlOrId);
  if (!fileId || !/^[a-zA-Z0-9_-]{15,80}$/.test(fileId)) {
    return {
      ok: false,
      status: 400,
      error: '올바른 구글 드라이브 / 구글 스프레드시트 URL이 아닙니다. 링크를 다시 확인해 주세요.'
    };
  }

  const candidates = [
    `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`,
    `https://drive.google.com/uc?export=download&id=${fileId}`,
    `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`
  ];

  let sawAuthWall = false;
  let lastStatus = 502;

  for (const targetUrl of candidates) {
    try {
      const resp = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AcademyManager/1.0)'
        }
      });
      lastStatus = resp.status;
      if (resp.url && resp.url.includes('accounts.google.com')) {
        sawAuthWall = true;
        continue;
      }
      if (!resp.ok) {
        if (resp.status === 401 || resp.status === 403) sawAuthWall = true;
        continue;
      }
      const arrBuf = await resp.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      if (isZipMagic(buf)) {
        return { ok: true, status: 200, buffer: buf, fileId };
      }
      const headText = buf.slice(0, 600).toString('utf8');
      if (/ServiceLogin|accounts\.google\.com|로그인|Sign in/i.test(headText)) {
        sawAuthWall = true;
      }
    } catch (_) {
      // try next candidate
    }
  }

  if (sawAuthWall || lastStatus === 401 || lastStatus === 403) {
    return {
      ok: false,
      status: 403,
      error: '구글 드라이브 파일이 비공개(제한됨) 상태입니다.\n구글 드라이브에서 [공유] → [일반 액세스: 링크가 있는 모든 사용자 (뷰어)]로 설정한 뒤 다시 시도해 주세요!'
    };
  }

  return {
    ok: false,
    status: 404,
    error: '구글 드라이브에서 엑셀(.xlsx) 파일을 내려받지 못했습니다. 스프레드시트 링크와 공유 설정(링크가 있는 모든 사용자 보기 가능)을 확인해 주세요.'
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawUrl = req.query?.url || req.query?.fileId || '';
  const result = await fetchGoogleDriveXlsxBuffer(rawUrl);

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(result.buffer);
}
