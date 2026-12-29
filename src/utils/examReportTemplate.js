const CERULEAN = '#0095D9';
const CERULEAN_DARK = '#0077B6';
const CERULEAN_LIGHT_BAR = '#AEDBF2';
const CERULEAN_SOFT_BG = '#EFF8FE';
const CERULEAN_SOFT_BORDER = '#C7E6F8';
const AMBER = '#F09A1F';
const AMBER_TEXT = '#D9820B';
const RED = '#E14954';
const RED_TEXT = '#CF3A45';
const RED_BG = '#FFF4F5';
const RED_BORDER = '#F8CDD1';
const BG_CANVAS = '#F4F8FB';

const DEFAULT_ACADEMY_NAME = '이화수풀림수학보습학원';
const DEFAULT_ACADEMY_ADDRESS = '경기도 부천시 범박동 현대리치모아 6층 612호';

const UNIT_SHORT_MAP = {
  '세 자리 수·묶음·짝홀': '세 자리 수',
  '덧셈과 뺄셈(1)': '덧뺄셈(1)',
  '여러 가지 모양·시각': '모양·시각',
  '덧셈과 뺄셈(2)·100수': '덧뺄셈(2)',
  '자료와 그림그래프': '그림그래프',
  '분수의 덧셈과 뺄셈': '분수 덧뺄셈',
  '소수의 덧셈과 뺄셈': '소수 덧뺄셈',
  '수의 범위와 어림하기': '수의 범위',
  '비례식과 비례배분': '비례식·배분',
  '원의 둘레와 넓이': '원의 넓이',
  '원기둥, 원뿔, 구': '원기둥·원뿔'
};

const shortenUnitName = (name) => {
  const s = String(name || '').trim();
  if (UNIT_SHORT_MAP[s]) return UNIT_SHORT_MAP[s];
  return s.length > 6 ? s.slice(0, 6) : s;
};

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateDot = (dateStr) => {
  if (!dateStr) return '-';
  const clean = String(dateStr).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  return clean.replace(/-/g, '.');
};

const getGradeLetter = (gradeInfo, score) => {
  if (gradeInfo?.letter) return gradeInfo.letter;
  if (score >= 90) return 'S';
  if (score >= 75) return 'A';
  if (score >= 60) return 'B';
  return 'C';
};

const getGradeShortLabel = (gradeInfo, score) => {
  if (gradeInfo?.shortLabel) return gradeInfo.shortLabel;
  if (score >= 90) return '최우수 성취';
  if (score >= 75) return '우수 성취';
  if (score >= 60) return '보통 성취';
  return '기초 보완';
};

const DIFF_META = {
  '기본': { share: 30, bar: CERULEAN, text: CERULEAN_DARK },
  '실력': { share: 55, bar: AMBER, text: AMBER_TEXT },
  '심화': { share: 15, bar: RED, text: RED_TEXT }
};

const buildScoreDonutHtml = (score) => {
  const size = 84;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, Number(score) || 0));
  const dash = (pct / 100) * circ;

  return `
  <div class="rc-donut-wrap">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E2F0F9" stroke-width="${stroke}" />
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${CERULEAN}" stroke-width="${stroke}"
        stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" stroke-linecap="round"
        transform="rotate(-90 ${cx} ${cy})" />
    </svg>
    <div class="rc-donut-center">
      <div class="rc-donut-val">${pct.toFixed(1)}<span>점</span></div>
      <div class="rc-donut-sub">/ 100점</div>
    </div>
  </div>`;
};

const buildUnitBarChartHtml = (items, gradeAvg, isCompare) => {
  const avgClamped = Math.min(100, Math.max(0, Number(gradeAvg) || 0));
  const plotH = 122;
  const avgBottomPx = Math.round((avgClamped / 100) * plotH);
  const badgeBottomPx = Math.min(plotH - 14, avgBottomPx + 4);

  const ticks = [100, 75, 50, 25, 0];

  const colsHtml = items.map((u) => {
    const shortName = shortenUnitName(u.unitName);
    if (isCompare) {
      const h1 = Math.max(3, Math.round((u.origPct / 100) * plotH));
      const h2 = Math.max(3, Math.round((u.retakePct / 100) * plotH));
      const bar2Color = u.retakePct >= 70 ? CERULEAN : '#29A8E3';
      return `
      <div class="rc-bar-col">
        <div class="rc-bar-pair" style="height:${plotH}px;">
          <div class="rc-bar-stack">
            <div class="rc-bar-num-1">${u.origPct}</div>
            <div class="rc-bar-rect" style="width:14px;height:${h1}px;background:${CERULEAN_LIGHT_BAR};"></div>
          </div>
          <div class="rc-bar-stack">
            <div class="rc-bar-num-2">${u.retakePct}</div>
            <div class="rc-bar-rect" style="width:14px;height:${h2}px;background:${bar2Color};"></div>
          </div>
        </div>
        <div class="rc-bar-x-no">${escapeHtml(u.unitNo)}</div>
        <div class="rc-bar-x-name">${escapeHtml(shortName)}</div>
      </div>`;
    }
    const h = Math.max(3, Math.round((u.pct / 100) * plotH));
    const barColor = u.pct >= 70 ? CERULEAN : '#29A8E3';
    return `
    <div class="rc-bar-col">
      <div class="rc-bar-pair" style="height:${plotH}px;">
        <div class="rc-bar-stack">
          <div class="rc-bar-num-2">${u.pct}</div>
          <div class="rc-bar-rect" style="width:22px;height:${h}px;background:${barColor};"></div>
        </div>
      </div>
      <div class="rc-bar-x-no">${escapeHtml(u.unitNo)}</div>
      <div class="rc-bar-x-name">${escapeHtml(shortName)}</div>
    </div>`;
  }).join('');

  return `
  <div class="rc-chart-box">
    <div class="rc-chart-y" style="height:${plotH}px;">
      ${ticks.map((t) => `<span>${t}</span>`).join('')}
    </div>
    <div class="rc-chart-plot">
      <div class="rc-chart-grid" style="height:${plotH}px;">
        ${ticks.map((t) => `<div class="rc-grid-line ${t === 0 ? 'base' : ''}" style="bottom:${Math.round((t / 100) * plotH)}px;"></div>`).join('')}
        <div class="rc-avg-line" style="bottom:${avgBottomPx}px;"></div>
      </div>
      <div class="rc-bar-cols">${colsHtml}</div>
      <div class="rc-avg-badge" style="bottom:${badgeBottomPx + 30}px;">평균 ${Number(gradeAvg || 0).toFixed(1)}점</div>
    </div>
  </div>`;
};

const pickStrongAndWeakUnits = (units, pctKey) => {
  const strongHigh = units.filter((u) => u[pctKey] >= 75);
  const strongPicked = (strongHigh.length > 0
    ? [...strongHigh].sort((a, b) => b[pctKey] - a[pctKey]).slice(0, 3)
    : [...units].sort((a, b) => b[pctKey] - a[pctKey]).slice(0, 2)
  ).sort((a, b) => a.unitNo.localeCompare(b.unitNo));

  const weakLow = units.filter((u) => u[pctKey] < 70);
  const weakPicked = (weakLow.length > 0
    ? [...weakLow].sort((a, b) => a[pctKey] - b[pctKey]).slice(0, 3)
    : [...units].sort((a, b) => a[pctKey] - b[pctKey]).slice(0, 2)
  ).sort((a, b) => a.unitNo.localeCompare(b.unitNo));

  return { strongPicked, weakPicked };
};

const resolvePlanParagraph = (comments) => {
  if (comments?.planBody && String(comments.planBody).trim()) {
    return String(comments.planBody).trim();
  }
  const parts = [comments?.planIntro, comments?.planBullet3Body].filter((x) => x && String(x).trim());
  return parts.join(' ').trim();
};

const renderCommentCardHtml = (comments, tagText) => {
  const p1 = (comments?.overallComment || '').trim();
  const p2 = (comments?.unitComment || '').trim();
  const p3 = resolvePlanParagraph(comments);
  const cheer = (comments?.cheerComment || '').trim();

  return `
  <div class="rc-card rc-comment-card">
    <div class="rc-comment-head">
      <div class="rc-sec-title-wrap">
        <span class="rc-sec-num">05</span>
        <span class="rc-sec-title">종합 코멘트 및 다음 학기 학습 계획</span>
      </div>
      <span class="rc-comment-tag">${escapeHtml(tagText)}</span>
    </div>
    <div class="rc-comment-body">
      ${p1 ? `<p>${escapeHtml(p1)}</p>` : ''}
      ${p2 ? `<p>${escapeHtml(p2)}</p>` : ''}
      ${p3 ? `<p>${escapeHtml(p3)}</p>` : ''}
      ${cheer ? `<div class="rc-cheer-inline"><strong>담당교사 추가 코멘트</strong><span>${escapeHtml(cheer)}</span></div>` : ''}
    </div>
  </div>`;
};

const renderGradeTableHtml = (activeLetter) => `
  <div class="rc-grade-table">
    <div class="rc-g-cell ${activeLetter === 'S' ? 'active' : ''}"><b>S</b><span>90점 이상</span></div>
    <div class="rc-g-cell ${activeLetter === 'A' ? 'active' : ''}"><b>A</b><span>75~89.9점</span></div>
    <div class="rc-g-cell ${activeLetter === 'B' ? 'active' : ''}"><b>B</b><span>60~74.9점</span></div>
    <div class="rc-g-cell ${activeLetter === 'C' ? 'active' : ''}"><b>C</b><span>59.9점 이하</span></div>
  </div>`;

export const buildReportPageHtml = (record, analysis, comments, examMeta) => {
  const cleanName = (record.studentName || '').replace(/\(.*?\)/g, '').trim();
  const course = record.course || '';
  const dateDot = formatDateDot(record.examDate);
  const academyName = DEFAULT_ACADEMY_NAME;
  const academyAddr = examMeta?.academyAddress || DEFAULT_ACADEMY_ADDRESS;
  const reportTitle = `${examMeta?.shortTitle || '2026학년도 하반기 성취도평가'} 결과 보고서`;
  const durationMin = examMeta?.durationMin || 80;
  const totalQ = analysis.totalQ || examMeta?.totalQuestions || 60;
  const nextTermShort = String(examMeta?.nextTermTitle || '2027년 1학기').replace('년 ', ' ');

  const gLetter = getGradeLetter(analysis.gradeInfo, analysis.score);
  const gLabel = getGradeShortLabel(analysis.gradeInfo, analysis.score);
  const avgDiffStr = analysis.diffFromAvg > 0 ? `+${Number(analysis.diffFromAvg).toFixed(1)}점` : `${Number(analysis.diffFromAvg).toFixed(1)}점`;
  const targetSCount = Math.ceil(totalQ * 0.9);
  const qToS = Math.max(0, targetSCount - analysis.correctCount);
  const kpiChipText = gLetter === 'S'
    ? '최우수 S등급 달성'
    : qToS <= 12
    ? `S등급까지 ${qToS}문항`
    : `${analysis.gradeInfo.nextTarget.split('(')[0]} 목표`;

  const { strongPicked, weakPicked } = pickStrongAndWeakUnits(analysis.units, 'pct');

  return `
  <section class="report-page rc-page">
    <div class="rc-hero">
      <div>
        <div class="rc-hero-brand-row">
          <span class="rc-hero-pill">${escapeHtml(academyName)}</span>
          <span class="rc-hero-sub-brand">성취도 종합 분석 리포트</span>
        </div>
        <div class="rc-hero-title">${escapeHtml(reportTitle)}</div>
      </div>
      <div class="rc-hero-right">
        <div class="rc-hero-en">ACADEMIC ASSESSMENT REPORT</div>
        <div class="rc-hero-meta">정기 평가 · 총 ${totalQ}문항 (${durationMin}분)</div>
      </div>
    </div>

    <div class="rc-info-strip">
      <div class="rc-info-items">
        <div class="rc-info-item"><span class="rc-info-k">학생</span><span class="rc-info-v">${escapeHtml(cleanName)}</span></div>
        <div class="rc-info-item"><span class="rc-info-k">학년</span><span class="rc-info-v">${escapeHtml(course)}</span></div>
      </div>
      <div class="rc-info-date">응시일 ${escapeHtml(dateDot)}</div>
    </div>

    <div class="rc-body">
      <div class="rc-kpi-grid">
        <div class="rc-card rc-kpi-card">
          <div class="rc-kpi-score-wrap">
            ${buildScoreDonutHtml(analysis.score)}
            <div class="rc-kpi-right">
              <div class="rc-kpi-lbl">환산 점수</div>
              <div class="rc-kpi-main">${escapeHtml(analysis.gradeInfo.sub || gLabel)}</div>
              <div class="rc-kpi-sub">학년 평균 대비 <strong style="color:${CERULEAN_DARK};">${escapeHtml(avgDiffStr)}</strong></div>
              <span class="rc-kpi-chip">${escapeHtml(kpiChipText)}</span>
            </div>
          </div>
        </div>

        <div class="rc-card rc-kpi-card">
          <div class="rc-grade-top">
            <div>
              <div class="rc-kpi-lbl">종합 성취 등급</div>
              <div class="rc-kpi-main" style="margin-bottom:1px;">${escapeHtml(gLabel)} (${escapeHtml(analysis.gradeInfo.code)})</div>
              <div class="rc-grade-sub">전체 ${totalQ}문항 기준</div>
            </div>
            <div class="rc-grade-badge">${escapeHtml(gLetter)}</div>
          </div>
          ${renderGradeTableHtml(gLetter)}
        </div>

        <div class="rc-card rc-kpi-card">
          <div>
            <div class="rc-kpi-lbl">문항 정답 요약</div>
            <div class="rc-q-big">
              <span class="rc-q-num">${analysis.correctCount}</span>
              <span class="rc-q-den">/ ${totalQ}문항</span>
            </div>
            <div class="rc-q-meta">
              정답률 <strong class="up">${analysis.score.toFixed(1)}%</strong> · 오답 <strong class="warn">${analysis.wrongCount}문항</strong>
            </div>
          </div>
          <div class="rc-q-box">
            <span>다음 학습 방향</span>
            <b>${escapeHtml(comments.nextDirection || '정규진도 + 유형 보완')}</b>
          </div>
        </div>
      </div>

      <div class="rc-mid-grid">
        <div class="rc-card rc-sec-card">
          <div class="rc-sec-top">
            <div>
              <div class="rc-sec-title-wrap">
                <span class="rc-sec-num">01</span>
                <span class="rc-sec-title">1~${analysis.units.length}단원별 성취도 분석</span>
              </div>
              <div class="rc-sec-sub">단원별 출제 문항 기준 · 100점 환산 정답률</div>
            </div>
            <div class="rc-legend">
              <span class="rc-lg-item"><span class="rc-lg-dot" style="background:${CERULEAN};"></span>학생 정답률</span>
            </div>
          </div>
          <div style="margin-top:auto;">${buildUnitBarChartHtml(analysis.units, analysis.courseAvg, false)}</div>
        </div>

        <div class="rc-card rc-sec-card">
          <div style="margin-bottom:8px;">
            <div class="rc-sec-title-wrap">
              <span class="rc-sec-num">02</span>
              <span class="rc-sec-title">3단계 난이도별 정답률</span>
            </div>
            <div class="rc-sec-sub">기본 30% · 실력 55% · 심화 15%</div>
          </div>
          <div class="rc-diff-list">
            ${analysis.diffs.map((d) => {
              const m = DIFF_META[d.diff] || DIFF_META['기본'];
              return `
              <div>
                <div class="rc-diff-row-top">
                  <div><span class="rc-diff-name">${escapeHtml(d.diff)}</span><span class="rc-diff-share">(${m.share}% · ${d.total}문항)</span></div>
                  <div><span class="rc-diff-val" style="color:${m.text};">${d.pct.toFixed(1)}%</span><span class="rc-diff-delta">(${d.correct}/${d.total})</span></div>
                </div>
                <div class="rc-bar-track">
                  <div class="rc-bar-fill" style="width:${d.pct}%;background:${m.bar};"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
          <div class="rc-diff-insight">${escapeHtml(comments.diffInsight || '')}</div>
        </div>
      </div>

      <div class="rc-dual-grid">
        <div class="rc-insight-card good">
          <div class="rc-ins-head">
            <span class="rc-sec-num">03</span>
            <span class="rc-ins-title">강점 단원 분석</span>
          </div>
          <div class="rc-pill-row">
            ${strongPicked.map((u) => `<span class="rc-unit-pill good">${escapeHtml(u.unitNo)} ${escapeHtml(u.unitName)} (${u.pct}%)</span>`).join('')}
          </div>
          <div class="rc-ins-body">${escapeHtml(comments.strongUnitText || '')}</div>
        </div>

        <div class="rc-insight-card warn">
          <div class="rc-ins-head">
            <span class="rc-sec-num red">04</span>
            <span class="rc-ins-title">보완 필요 단원 분석</span>
          </div>
          <div class="rc-pill-row">
            ${weakPicked.map((u) => `<span class="rc-unit-pill warn">${escapeHtml(u.unitNo)} ${escapeHtml(u.unitName)} (${u.pct}%)</span>`).join('')}
          </div>
          <div class="rc-ins-body">${escapeHtml(comments.weakUnitText || '')}</div>
        </div>
      </div>

      ${renderCommentCardHtml(comments, `성취도 종합 분석 · ${nextTermShort} 학습 방향`)}
    </div>

    <div class="rc-footer">
      <div class="rc-footer-left">
        <span class="rc-footer-brand">${escapeHtml(academyName)}</span>
        <span class="rc-footer-sep">|</span>
        <span class="rc-footer-addr">${escapeHtml(academyAddr)}</span>
      </div>
      <div class="rc-footer-right">
        <span>발급일: <b>${escapeHtml(dateDot)}</b></span>
        <span>1 / 1</span>
      </div>
    </div>
  </section>`;
};

export const buildCompareReportPageHtml = (origRec, origAnalysis, retakeRec, retakeAnalysis, cmp, comments, examMeta) => {
  const rawName = origRec.studentName || retakeRec.studentName || '';
  const cleanName = rawName.replace(/\s*\(\s*(재|재시험|재응시)\s*\)\s*$/, '').replace(/\(.*?\)/g, '').trim();
  const course = retakeRec.course || origRec.course || '';
  const origDateDot = formatDateDot(origRec.examDate);
  const retakeDateDot = formatDateDot(retakeRec.examDate);
  const academyName = DEFAULT_ACADEMY_NAME;
  const academyAddr = examMeta?.academyAddress || DEFAULT_ACADEMY_ADDRESS;
  const reportTitle = `${examMeta?.shortTitle || '2026학년도 하반기 성취도평가'} 결과 보고서`;
  const durationMin = examMeta?.durationMin || 80;
  const totalQ = retakeAnalysis.totalQ || examMeta?.totalQuestions || 60;
  const nextTermShort = String(examMeta?.nextTermTitle || '2027년 1학기').replace('년 ', ' ');

  const gLetter = getGradeLetter(retakeAnalysis.gradeInfo, retakeAnalysis.score);
  const gLabel = getGradeShortLabel(retakeAnalysis.gradeInfo, retakeAnalysis.score);
  const avgDiffStr = retakeAnalysis.diffFromAvg > 0 ? `+${Number(retakeAnalysis.diffFromAvg).toFixed(1)}점` : `${Number(retakeAnalysis.diffFromAvg).toFixed(1)}점`;
  const deltaChipText = cmp.scoreDelta > 0
    ? `1차 대비 +${cmp.scoreDelta.toFixed(1)}점 상승`
    : cmp.scoreDelta < 0
    ? `1차 대비 ${cmp.scoreDelta.toFixed(1)}점 변화`
    : '1차 대비 동일 점수';
  const gradeFlowText = origAnalysis.gradeInfo.code !== retakeAnalysis.gradeInfo.code
    ? `1차 ${origAnalysis.gradeInfo.code} → ${retakeAnalysis.gradeInfo.code}${cmp.scoreDelta > 0 ? ' 상승' : ''}`
    : `1차 ${retakeAnalysis.gradeInfo.code} 유지`;

  const { strongPicked, weakPicked } = pickStrongAndWeakUnits(cmp.unitDiffs, 'retakePct');

  return `
  <section class="report-page rc-page">
    <div class="rc-hero">
      <div>
        <div class="rc-hero-brand-row">
          <span class="rc-hero-pill">${escapeHtml(academyName)}</span>
          <span class="rc-hero-sub-brand">1차 · 재시험 종합 비교 리포트</span>
        </div>
        <div class="rc-hero-title">${escapeHtml(reportTitle)}</div>
      </div>
      <div class="rc-hero-right">
        <div class="rc-hero-en">ACADEMIC ASSESSMENT REPORT</div>
        <div class="rc-hero-meta">정기 평가 · 총 ${totalQ}문항 (${durationMin}분)</div>
      </div>
    </div>

    <div class="rc-info-strip">
      <div class="rc-info-items">
        <div class="rc-info-item"><span class="rc-info-k">학생</span><span class="rc-info-v">${escapeHtml(cleanName)}</span></div>
        <div class="rc-info-item"><span class="rc-info-k">학년</span><span class="rc-info-v">${escapeHtml(course)}</span></div>
      </div>
      <div class="rc-info-date">1차 ${escapeHtml(origDateDot)} &nbsp;·&nbsp; 재시험 ${escapeHtml(retakeDateDot)}</div>
    </div>

    <div class="rc-body">
      <div class="rc-kpi-grid">
        <div class="rc-card rc-kpi-card">
          <div class="rc-kpi-score-wrap">
            ${buildScoreDonutHtml(retakeAnalysis.score)}
            <div class="rc-kpi-right">
              <div class="rc-kpi-lbl">재시험 최종 점수</div>
              <div class="rc-kpi-main">${origAnalysis.score.toFixed(1)} → ${retakeAnalysis.score.toFixed(1)}점</div>
              <div class="rc-kpi-sub">학년 평균 대비 <strong style="color:${CERULEAN_DARK};">${escapeHtml(avgDiffStr)}</strong></div>
              <span class="rc-kpi-chip">${escapeHtml(deltaChipText)}</span>
            </div>
          </div>
        </div>

        <div class="rc-card rc-kpi-card">
          <div class="rc-grade-top">
            <div>
              <div class="rc-kpi-lbl">종합 성취 등급</div>
              <div class="rc-kpi-main" style="margin-bottom:1px;">${escapeHtml(gLabel)} (${escapeHtml(retakeAnalysis.gradeInfo.code)})</div>
              <div class="rc-grade-sub">${escapeHtml(gradeFlowText)}</div>
            </div>
            <div class="rc-grade-badge">${escapeHtml(gLetter)}</div>
          </div>
          ${renderGradeTableHtml(gLetter)}
        </div>

        <div class="rc-card rc-kpi-card">
          <div>
            <div class="rc-kpi-lbl">문항 정답 요약</div>
            <div class="rc-q-big">
              <span class="rc-q-num">${retakeAnalysis.correctCount}</span>
              <span class="rc-q-den">/ ${totalQ}문항</span>
            </div>
            <div class="rc-q-meta">
              바로잡은 문항 <strong class="up">${cmp.fixedNums.length}문항</strong> · 최종 오답 <strong class="warn">${retakeAnalysis.wrongArr.length}문항</strong>
            </div>
          </div>
          <div class="rc-q-box">
            <span>다음 학습 방향</span>
            <b>${escapeHtml(comments.nextDirection || '정규진도 + 유형 보완')}</b>
          </div>
        </div>
      </div>

      <div class="rc-mid-grid">
        <div class="rc-card rc-sec-card">
          <div class="rc-sec-top">
            <div>
              <div class="rc-sec-title-wrap">
                <span class="rc-sec-num">01</span>
                <span class="rc-sec-title">1~${cmp.unitDiffs.length}단원별 성취도 비교</span>
              </div>
              <div class="rc-sec-sub">단원별 출제 문항 기준 · 100점 환산 정답률</div>
            </div>
            <div class="rc-legend">
              <span class="rc-lg-item"><span class="rc-lg-dot" style="background:${CERULEAN_LIGHT_BAR};"></span>1차</span>
              <span class="rc-lg-item"><span class="rc-lg-dot" style="background:${CERULEAN};"></span>재시험</span>
            </div>
          </div>
          <div style="margin-top:auto;">${buildUnitBarChartHtml(cmp.unitDiffs, retakeAnalysis.courseAvg, true)}</div>
        </div>

        <div class="rc-card rc-sec-card">
          <div style="margin-bottom:8px;">
            <div class="rc-sec-title-wrap">
              <span class="rc-sec-num">02</span>
              <span class="rc-sec-title">3단계 난이도별 정답률</span>
            </div>
            <div class="rc-sec-sub">기본 30% · 실력 55% · 심화 15% (1차 대비 변화)</div>
          </div>
          <div class="rc-diff-list">
            ${cmp.diffDiffs.map((d) => {
              const m = DIFF_META[d.diff] || DIFF_META['기본'];
              const sign = d.pctDelta > 0 ? `+${d.pctDelta.toFixed(1)}%p` : d.pctDelta < 0 ? `${d.pctDelta.toFixed(1)}%p` : '유지';
              return `
              <div>
                <div class="rc-diff-row-top">
                  <div><span class="rc-diff-name">${escapeHtml(d.diff)}</span><span class="rc-diff-share">(${m.share}% · ${d.total}문항)</span></div>
                  <div><span class="rc-diff-val" style="color:${m.text};">${d.retakePct.toFixed(1)}%</span><span class="rc-diff-delta">(${d.retakeCorrect}/${d.total} · ${sign})</span></div>
                </div>
                <div class="rc-bar-track">
                  <div class="rc-bar-fill" style="width:${d.retakePct}%;background:${m.bar};"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
          <div class="rc-diff-insight">${escapeHtml(comments.diffInsight || '')}</div>
        </div>
      </div>

      <div class="rc-dual-grid">
        <div class="rc-insight-card good">
          <div class="rc-ins-head">
            <span class="rc-sec-num">03</span>
            <span class="rc-ins-title">강점 단원 분석</span>
          </div>
          <div class="rc-pill-row">
            ${strongPicked.map((u) => `<span class="rc-unit-pill good">${escapeHtml(u.unitNo)} ${escapeHtml(u.unitName)} (${u.retakePct}%)</span>`).join('')}
          </div>
          <div class="rc-ins-body">${escapeHtml(comments.strongUnitText || '')}</div>
        </div>

        <div class="rc-insight-card warn">
          <div class="rc-ins-head">
            <span class="rc-sec-num red">04</span>
            <span class="rc-ins-title">보완 필요 단원 분석</span>
          </div>
          <div class="rc-pill-row">
            ${weakPicked.map((u) => `<span class="rc-unit-pill warn">${escapeHtml(u.unitNo)} ${escapeHtml(u.unitName)} (${u.retakePct}%)</span>`).join('')}
          </div>
          <div class="rc-ins-body">${escapeHtml(comments.weakUnitText || '')}</div>
        </div>
      </div>

      ${renderCommentCardHtml(comments, `1차·재시험 비교 · ${nextTermShort} 학습 방향`)}
    </div>

    <div class="rc-footer">
      <div class="rc-footer-left">
        <span class="rc-footer-brand">${escapeHtml(academyName)}</span>
        <span class="rc-footer-sep">|</span>
        <span class="rc-footer-addr">${escapeHtml(academyAddr)}</span>
      </div>
      <div class="rc-footer-right">
        <span>발급일: <b>${escapeHtml(retakeDateDot)}</b></span>
        <span>1 / 1</span>
      </div>
    </div>
  </section>`;
};

export const REPORT_CORE_STYLES = `
  .report-page.rc-page {
    box-sizing: border-box;
    width: 794px;
    height: 1123px;
    min-height: 1123px;
    background: ${BG_CANVAS};
    color: #000000;
    font-family: 'KoPubWorldDotum', 'KoPubWorld 돋움체', 'Nanum Gothic', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    padding: 0;
  }
  .rc-page *, .rc-page *::before, .rc-page *::after { box-sizing: border-box; }

  /* Top Flat Solid Cerulean Header */
  .rc-hero {
    background: ${CERULEAN};
    color: #ffffff;
    padding: 18px 26px 16px 26px;
    border-bottom: 3.5px solid #67C5F0;
    display: flex; justify-content: space-between; align-items: flex-end;
    flex-shrink: 0;
  }
  .rc-hero-brand-row {
    display: flex; align-items: center; gap: 8px; margin-bottom: 7px;
  }
  .rc-hero-pill {
    display: inline-flex; align-items: center; justify-content: center;
    background: #ffffff; color: ${CERULEAN_DARK};
    font-size: 8pt; font-weight: 800; letter-spacing: -0.2px;
    padding: 3px 9px; border-radius: 5px; line-height: 1.15;
  }
  .rc-hero-sub-brand {
    font-size: 8.4pt; font-weight: 600; color: #DCF3FF; line-height: 1.2;
  }
  .rc-hero-title {
    font-size: 18pt; font-weight: 800; letter-spacing: -0.6px; line-height: 1.18; color: #ffffff;
  }
  .rc-hero-right { text-align: right; }
  .rc-hero-en {
    font-size: 7.5pt; font-weight: 800; letter-spacing: 0.9px; color: #C5ECFF; margin-bottom: 3px; line-height: 1.2;
  }
  .rc-hero-meta {
    font-size: 8.5pt; font-weight: 600; color: #ffffff; line-height: 1.2;
  }

  /* Student Info Strip */
  .rc-info-strip {
    background: #ffffff;
    border-bottom: 1px solid #DFECF4;
    padding: 9px 26px;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 8.4pt; flex-shrink: 0;
  }
  .rc-info-items { display: flex; align-items: center; gap: 18px; }
  .rc-info-item { display: flex; align-items: center; gap: 6px; }
  .rc-info-k { color: #000000; font-weight: 500; font-size: 8pt; }
  .rc-info-v { color: #000000; font-weight: 800; }
  .rc-info-date { font-size: 8pt; color: #000000; font-weight: 600; }

  /* Body */
  .rc-body {
    flex: 1;
    padding: 14px 22px 12px 22px;
    display: flex; flex-direction: column; gap: 11px;
    min-height: 0;
  }

  .rc-card {
    background: #ffffff;
    border: 1px solid #DFECF4;
    border-radius: 14px;
    box-shadow: 0 1px 3px rgba(0, 100, 160, 0.03);
  }

  /* Row 1: 3 KPI Cards */
  .rc-kpi-grid {
    display: grid; grid-template-columns: 1fr 1.04fr 1fr; gap: 12px; flex-shrink: 0;
  }
  .rc-kpi-card {
    padding: 13px 15px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .rc-kpi-score-wrap {
    display: flex; align-items: center; gap: 12px; height: 100%;
  }
  .rc-kpi-right { min-width: 0; }
  .rc-donut-wrap {
    position: relative; width: 84px; height: 84px; flex-shrink: 0;
  }
  .rc-donut-center {
    position: absolute; inset: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; line-height: 1.1;
  }
  .rc-donut-val {
    font-size: 13pt; font-weight: 800; color: #000000; letter-spacing: -0.4px;
  }
  .rc-donut-val span { font-size: 7.5pt; font-weight: 700; margin-left: 1px; }
  .rc-donut-sub { font-size: 6.8pt; font-weight: 600; color: #000000; margin-top: 2px; }

  .rc-kpi-lbl { font-size: 7.8pt; color: #000000; font-weight: 600; margin-bottom: 3px; line-height: 1.2; }
  .rc-kpi-main { font-size: 10.2pt; font-weight: 800; color: #000000; letter-spacing: -0.4px; margin-bottom: 3px; white-space: nowrap; line-height: 1.2; }
  .rc-kpi-sub { font-size: 7.8pt; color: #000000; font-weight: 600; margin-bottom: 7px; line-height: 1.2; white-space: nowrap; }
  .rc-kpi-chip {
    display: inline-flex; align-items: center; justify-content: center; white-space: nowrap;
    background: ${CERULEAN_SOFT_BG}; color: ${CERULEAN_DARK};
    border: 1px solid ${CERULEAN_SOFT_BORDER};
    font-size: 7.2pt; font-weight: 800; line-height: 1.15;
    padding: 3px 8.5px; border-radius: 999px;
  }

  /* Card 2: Grade */
  .rc-grade-top {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 9px;
  }
  .rc-grade-sub { font-size: 7.3pt; color: ${CERULEAN_DARK}; font-weight: 700; line-height: 1.2; }
  .rc-grade-badge {
    width: 44px; height: 44px; border-radius: 11px;
    background: ${CERULEAN}; color: #ffffff;
    font-size: 19pt; font-weight: 900; line-height: 1;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 0 3px #D1EEFC;
    flex-shrink: 0;
  }
  .rc-grade-table {
    display: grid; grid-template-columns: 1fr 1fr; gap: 5px;
  }
  .rc-g-cell {
    display: flex; justify-content: space-between; align-items: center;
    padding: 4px 7px; border-radius: 6px;
    background: #F4F7FA; color: #000000;
    font-size: 7.2pt; font-weight: 600; line-height: 1.15;
  }
  .rc-g-cell b { font-weight: 800; color: #000000; }
  .rc-g-cell.active { background: ${CERULEAN}; color: #ffffff; font-weight: 700; }
  .rc-g-cell.active b { color: #ffffff; }

  /* Card 3: Question summary */
  .rc-q-big {
    display: flex; align-items: baseline; gap: 4px; margin: 2px 0 5px 0;
  }
  .rc-q-num { font-size: 19.5pt; font-weight: 900; color: #000000; line-height: 1.05; letter-spacing: -0.6px; }
  .rc-q-den { font-size: 9.2pt; font-weight: 700; color: #000000; }
  .rc-q-meta { font-size: 7.4pt; color: #000000; font-weight: 600; margin-bottom: 9px; letter-spacing: -0.3px; white-space: nowrap; line-height: 1.2; }
  .rc-q-meta strong.up { color: ${CERULEAN_DARK}; }
  .rc-q-meta strong.warn { color: ${RED_TEXT}; }
  .rc-q-box {
    background: #F4F8FB; border: 1px solid #E1ECF4; border-radius: 8px;
    padding: 6.5px 9px; font-size: 7.4pt; color: #000000; font-weight: 600; line-height: 1.2;
    display: flex; justify-content: space-between; align-items: center; gap: 6px;
  }
  .rc-q-box b { color: #000000; font-weight: 800; white-space: nowrap; }

  /* Numbered Section Title */
  .rc-sec-num {
    font-size: 10.6pt; font-weight: 900; color: ${CERULEAN}; letter-spacing: -0.2px; line-height: 1.2;
  }
  .rc-sec-num.red { color: ${RED}; }

  /* Row 2: Analytics Grid */
  .rc-mid-grid {
    display: grid; grid-template-columns: 1.24fr 1fr; gap: 12px; flex-shrink: 0;
  }
  .rc-sec-card { padding: 13px 16px 12px 16px; display: flex; flex-direction: column; }
  .rc-sec-top {
    display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 10px;
  }
  .rc-sec-title-wrap { display: flex; align-items: baseline; gap: 6px; }
  .rc-sec-title { font-size: 10.1pt; font-weight: 800; color: #000000; letter-spacing: -0.3px; line-height: 1.2; }
  .rc-sec-sub { font-size: 7.3pt; color: #000000; font-weight: 500; margin-top: 2px; padding-left: 22px; line-height: 1.2; }

  .rc-legend {
    display: flex; align-items: center; gap: 8px; font-size: 7.3pt; color: #000000; font-weight: 600; padding-top: 2px;
  }
  .rc-lg-item { display: inline-flex; align-items: center; gap: 4px; }
  .rc-lg-dot { width: 8px; height: 8px; border-radius: 2px; display: inline-block; flex-shrink: 0; }

  /* Pure HTML/CSS Bar Chart (100% html2canvas-safe) */
  .rc-chart-box {
    display: flex; align-items: flex-start; gap: 6px; padding-top: 16px;
  }
  .rc-chart-y {
    width: 22px; display: flex; flex-direction: column; justify-content: space-between;
    text-align: right; font-size: 7.2pt; font-weight: 600; color: #000000; line-height: 1;
    flex-shrink: 0;
  }
  .rc-chart-plot {
    flex: 1; position: relative;
  }
  .rc-chart-grid {
    position: absolute; left: 0; right: 0; top: 0; pointer-events: none;
  }
  .rc-grid-line {
    position: absolute; left: 0; right: 0; height: 1px; background: #EDF2F7;
  }
  .rc-grid-line.base { background: #CBD5E1; }
  .rc-avg-line {
    position: absolute; left: 0; right: 0; height: 0;
    border-top: 1.3px dashed #4FB3E8; z-index: 1;
  }
  .rc-avg-badge {
    position: absolute; right: 2px; z-index: 3;
    background: #F0F9FF; border: 1px solid #A7DBF6; border-radius: 4px;
    padding: 1.5px 6px; font-size: 6.8pt; font-weight: 700; color: ${CERULEAN_DARK};
    line-height: 1.15; white-space: nowrap;
  }
  .rc-bar-cols {
    position: relative; z-index: 2;
    display: flex; justify-content: space-around; align-items: flex-end;
  }
  .rc-bar-col {
    flex: 1; display: flex; flex-direction: column; align-items: center;
  }
  .rc-bar-pair {
    display: flex; align-items: flex-end; justify-content: center; gap: 3px;
  }
  .rc-bar-stack {
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
  }
  .rc-bar-num-1 {
    font-size: 6.8pt; font-weight: 700; color: #000000; line-height: 1; margin-bottom: 3px;
  }
  .rc-bar-num-2 {
    font-size: 7.2pt; font-weight: 800; color: ${CERULEAN_DARK}; line-height: 1; margin-bottom: 3px;
  }
  .rc-bar-rect {
    border-radius: 3.5px 3.5px 1px 1px;
  }
  .rc-bar-x-no {
    margin-top: 6px; font-size: 7.6pt; font-weight: 800; color: #000000; line-height: 1.15;
  }
  .rc-bar-x-name {
    margin-top: 1px; font-size: 6.5pt; font-weight: 500; color: #000000; line-height: 1.15; white-space: nowrap;
  }

  /* 3-Tier Difficulty Bars */
  .rc-diff-list { display: flex; flex-direction: column; gap: 11px; margin-top: 4px; }
  .rc-diff-row-top {
    display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4.5px;
  }
  .rc-diff-name { font-size: 8.5pt; font-weight: 800; color: #000000; }
  .rc-diff-share { font-size: 7.3pt; font-weight: 500; color: #000000; margin-left: 4px; }
  .rc-diff-val { font-size: 8.7pt; font-weight: 800; }
  .rc-diff-delta { font-size: 7.2pt; font-weight: 700; color: #000000; margin-left: 4px; }
  .rc-bar-track {
    width: 100%; height: 10px; background: #EDF2F7; border-radius: 999px; overflow: hidden;
  }
  .rc-bar-fill { height: 100%; border-radius: 999px; }
  .rc-diff-insight {
    margin-top: 12px;
    background: ${CERULEAN_SOFT_BG}; border: 1px solid ${CERULEAN_SOFT_BORDER}; border-radius: 9px;
    padding: 8px 11px; font-size: 7.5pt; font-weight: 500; line-height: 1.5; color: #000000; word-break: keep-all;
  }

  /* Row 3: Strength & Focus Cards */
  .rc-dual-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 12px; flex-shrink: 0;
  }
  .rc-insight-card { border-radius: 14px; padding: 12px 15px; }
  .rc-insight-card.good { background: ${CERULEAN_SOFT_BG}; border: 1px solid ${CERULEAN_SOFT_BORDER}; }
  .rc-insight-card.warn { background: ${RED_BG}; border: 1px solid ${RED_BORDER}; }
  .rc-ins-head { display: flex; align-items: baseline; gap: 6px; margin-bottom: 7px; }
  .rc-ins-title { font-size: 9.7pt; font-weight: 800; letter-spacing: -0.2px; color: #000000; line-height: 1.2; }
  .rc-pill-row { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 7px; }
  .rc-unit-pill {
    display: inline-flex; align-items: center; justify-content: center;
    background: #ffffff; border-radius: 999px;
    padding: 3px 9px; font-size: 7.3pt; font-weight: 700; line-height: 1.15;
  }
  .rc-unit-pill.good { border: 1px solid #B5DDF5; color: ${CERULEAN_DARK}; }
  .rc-unit-pill.warn { border: 1px solid #F3B9BF; color: ${RED_TEXT}; }
  .rc-ins-body {
    font-size: 7.9pt; font-weight: 500; line-height: 1.54; color: #000000; word-break: keep-all;
  }

  /* Row 4: Comprehensive Comment & Plan */
  .rc-comment-card {
    flex: 1;
    padding: 14px 18px 13px 18px;
    display: flex; flex-direction: column;
    min-height: 0;
  }
  .rc-comment-head {
    display: flex; justify-content: space-between; align-items: center;
    padding-bottom: 9px; margin-bottom: 10px;
    border-bottom: 1px solid #E8F1F7; flex-shrink: 0;
  }
  .rc-comment-tag {
    display: inline-flex; align-items: center; justify-content: center;
    background: ${CERULEAN_SOFT_BG}; border: 1px solid ${CERULEAN_SOFT_BORDER}; border-radius: 999px;
    padding: 3.5px 10px; font-size: 7.3pt; font-weight: 700; color: ${CERULEAN_DARK}; line-height: 1.15;
  }
  .rc-comment-body {
    display: flex; flex-direction: column; gap: 9px;
    font-size: 8.3pt; font-weight: 500; line-height: 1.64; color: #000000; word-break: keep-all;
  }
  .rc-comment-body p { margin: 0; white-space: pre-wrap; color: #000000; }
  .rc-cheer-inline {
    margin-top: 2px;
    background: ${CERULEAN_SOFT_BG}; border-left: 3px solid ${CERULEAN};
    border-radius: 6px; padding: 7px 11px;
    font-size: 8pt; font-weight: 500; line-height: 1.5; color: #000000;
    display: flex; flex-direction: column; gap: 2px;
  }
  .rc-cheer-inline strong { font-size: 7.5pt; color: ${CERULEAN_DARK}; font-weight: 800; }

  /* Solid Cerulean Footer */
  .rc-footer {
    background: ${CERULEAN};
    color: #ffffff;
    padding: 10px 26px;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 7.8pt; flex-shrink: 0; line-height: 1.2;
  }
  .rc-footer-left { display: flex; align-items: center; gap: 8px; }
  .rc-footer-brand { font-weight: 800; color: #ffffff; }
  .rc-footer-sep { color: rgba(255,255,255,0.45); }
  .rc-footer-addr { color: #E2F4FF; }
  .rc-footer-right { display: flex; align-items: center; gap: 12px; color: #E2F4FF; }
  .rc-footer-right b { color: #ffffff; font-weight: 800; }
`;

export const REPORT_PRINT_PAGE_STYLES = `
  @page { size: A4 portrait; margin: 0; }
  html, body {
    margin: 0; padding: 0; background: ${BG_CANVAS}; color: #000000;
    font-family: 'KoPubWorldDotum', 'KoPubWorld 돋움체', 'Nanum Gothic', 'Malgun Gothic', sans-serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .report-page.rc-page {
    width: 210mm;
    height: 297mm;
    min-height: 297mm;
    page-break-after: always;
  }
  .report-page.rc-page:last-child { page-break-after: auto; }
  ${REPORT_CORE_STYLES}
`;
