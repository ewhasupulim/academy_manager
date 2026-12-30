export const DEFAULT_SIBLING_GROUPS = [
  ['권주하', '권주호'],
  ['김지한', '김윤서'],
  ['서승운', '서승아'],
  ['김정민', '김정윤'],
  ['박새봄', '박세은'],
  ['서다연', '서진원'],
  ['이하준', '이하린'],
  ['조서현', '조수연'],
  ['김경아', '김서은'],
  ['오하람', '오하율'],
  ['정연우', '정현우'],
  ['김민정', '김민지'],
  ['박채솔', '박채송']
];

export const STYLE_LABELS = ['문체 A', '문체 B', '문체 C', '문체 D'];
export const STYLE_DESCRIPTIONS = [
  '표준 분석형',
  '따뜻한 성장형',
  '핵심 실천형',
  '세심한 격려형'
];

export const getDefaultCommonIntro = (examMeta) =>
  `이번 ${examMeta?.title || '2026학년도 하반기 성취도 평가'}는 정확한 수준 파악과 변별력 확보를 위해 심화 문제(15%)까지 포함되어 체감 난이도가 높게 출제되었습니다.`;

export const DEFAULT_COMMON_RETAKE_INTRO =
  '본 재시험은 1차 평가에서 단순 연산 실수나 문제 조건을 놓쳐(합·차 혼동 등) 아쉽게 틀린 문항을 스스로 바로잡을 기회를 주기 위해 진행되었습니다.';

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

const normalizeBaseName = (rawName) =>
  String(rawName || '')
    .replace(/\s*\(\s*(재|재시험|재응시)\s*\)\s*$/, '')
    .replace(/\(.*?\)/g, '')
    .trim();

export const getSiblingAssignment = (rawName, siblingGroups = DEFAULT_SIBLING_GROUPS) => {
  const clean = normalizeBaseName(rawName);
  if (!clean || !Array.isArray(siblingGroups)) {
    return { isSibling: false, styleIdx: 0, group: null, groupIndex: -1, memberIndex: -1 };
  }
  for (let gIdx = 0; gIdx < siblingGroups.length; gIdx++) {
    const grp = siblingGroups[gIdx];
    if (!Array.isArray(grp)) continue;
    const mIdx = grp.findIndex((m) => normalizeBaseName(m) === clean);
    if (mIdx !== -1) {
      return {
        isSibling: true,
        styleIdx: mIdx % STYLE_LABELS.length,
        group: grp,
        groupIndex: gIdx,
        memberIndex: mIdx
      };
    }
  }
  return { isSibling: false, styleIdx: 0, group: null, groupIndex: -1, memberIndex: -1 };
};

const getStyledCommonIntro = (styleIdx, examMeta) => {
  const defaultIntro = getDefaultCommonIntro(examMeta);
  const raw = examMeta?.commonIntro !== undefined ? String(examMeta.commonIntro).trim() : defaultIntro;
  if (!raw) return '';
  if (styleIdx === 0) return raw;
  // If director customized commonIntro to something different from default, keep their custom intro
  if (raw !== defaultIntro.trim()) return raw;

  const title = examMeta?.title || '2026학년도 하반기 성취도 평가';
  const variants = [
    raw,
    `${title}는 학생 개개인의 현재 실력을 객관적으로 진단하고자 심화 유형(15%)까지 폭넓게 담아 전반적인 난이도가 다소 높았던 시험입니다.`,
    `이번 하반기 평가는 기본 개념부터 상위권 변별용 심화 문항(15%)까지 고르게 구성되어 아이들이 체감하기에 결코 쉽지 않은 수준으로 진행되었습니다.`,
    `올 하반기 성취도 평가는 한 학기 학습 완성도를 꼼꼼히 점검하기 위해 난도 높은 심화 문항(15%)을 포함해 출제된 만큼, 체감 난이도가 꽤 높은 편이었습니다.`
  ];
  return variants[styleIdx % variants.length];
};

const getStyledRetakeIntro = (styleIdx, examMeta) => {
  const raw = examMeta?.commonRetakeIntro !== undefined
    ? String(examMeta.commonRetakeIntro).trim()
    : DEFAULT_COMMON_RETAKE_INTRO;
  if (!raw) return '';
  if (styleIdx === 0) return raw;
  if (raw !== DEFAULT_COMMON_RETAKE_INTRO.trim()) return raw;

  const variants = [
    raw,
    '재시험은 1차 시험에서 계산 과정의 작은 실수나 문제 조건 확인이 미흡해 놓친 문항들을 학생 스스로 점검하고 해결해 보도록 마련한 과정입니다.',
    '이번 재응시는 알고 있는 유형임에도 급하게 풀거나 조건을 빠뜨려 아깝게 감점된 부분을 스스로 짚어내고 바로잡는 데 목적을 두었습니다.',
    '재시험을 통해 1차에서 개념을 몰라서가 아니라 사소한 실수로 틀렸던 문항을 다시 살펴보며 본인의 진짜 실력을 확인하는 시간을 가졌습니다.'
  ];
  return variants[styleIdx % variants.length];
};

export const generateStyledSingleComments = (record, analysis, examMeta, styleIdxInput = 0) => {
  const styleIdx = ((Number(styleIdxInput) || 0) % 4 + 4) % 4;
  const name = normalizeBaseName(record.studentName) || '학생';
  const course = record.course || '';
  const {
    correctCount, wrongCount, totalQ, score, gradeInfo,
    units, diffs, weakestUnit, secondWeakUnit, strongestUnits, courseAvg, diffFromAvg
  } = analysis;

  const basicD = diffs.find(d => d.diff === '기본') || { pct: 0 };
  const midD = diffs.find(d => d.diff === '실력') || { pct: 0 };
  const highD = diffs.find(d => d.diff === '심화') || { pct: 0 };

  const strongPool = strongestUnits.length > 0
    ? strongestUnits.slice(0, 3)
    : [...units].sort((a, b) => b.pct - a.pct).slice(0, 2);
  const strongNames = strongPool.map(u => u.unitName).slice(0, 2).join('·');

  const weakPool = units.filter(u => u.pct < 70).sort((a, b) => a.pct - b.pct);
  const weakTargets = weakPool.length > 0 ? weakPool.slice(0, 2) : [weakestUnit];
  const weakNames = weakTargets.map(u => `${u.unitNo} ${u.unitName}`).join('과 ');
  const weakShortNos = weakTargets.map(u => u.unitNo).join('·');

  const nextDirection = score >= 90
    ? '정규진도 + 심화 확장'
    : score >= 75
    ? `정규진도 + ${shortenUnitName(weakestUnit.unitName)} 보완`
    : score >= 60
    ? `유형 복습 + ${shortenUnitName(weakestUnit.unitName)} 집중`
    : '기초 개념 + 연산 정확도';

  // 02 Difficulty Insight (4 distinct styles)
  let diffInsight = '';
  if (basicD.pct >= 80 && midD.pct >= 70) {
    const arr = [
      `기본(${basicD.pct.toFixed(1)}%)·실력(${midD.pct.toFixed(1)}%) 구간이 탄탄하게 자리 잡았으며, 심화(${highD.pct.toFixed(1)}%) 문항 연습을 더해 상위권 도약을 준비할 단계입니다.`,
      `기본(${basicD.pct.toFixed(1)}%)과 실력(${midD.pct.toFixed(1)}%) 문항에서 안정적인 해결력을 보여주었고, 심화(${highD.pct.toFixed(1)}%) 유형까지 확장하면 한층 높은 성취가 기대됩니다.`,
      `기초·응용 구간(기본 ${basicD.pct.toFixed(1)}%, 실력 ${midD.pct.toFixed(1)}%) 완성도가 높습니다. 심화(${highD.pct.toFixed(1)}%) 사고력 문항 훈련을 병행하기 좋은 시점입니다.`,
      `기본(${basicD.pct.toFixed(1)}%)·실력(${midD.pct.toFixed(1)}%) 단계가 고르게 받쳐주고 있어, 심화(${highD.pct.toFixed(1)}%) 복합 문제에 대한 자신감을 키우는 데 집중하겠습니다.`
    ];
    diffInsight = arr[styleIdx];
  } else if (basicD.pct >= 75) {
    const arr = [
      `기본(${basicD.pct.toFixed(1)}%) 개념 기반이 안정적이며, 실력(${midD.pct.toFixed(1)}%) 유형의 조건 정리 연습을 강화하면 점수가 빠르게 올라갑니다.`,
      `기본 문항(${basicD.pct.toFixed(1)}%)을 차분히 해결해 기초 체력이 확인되었고, 실력(${midD.pct.toFixed(1)}%) 단계 대표 유형을 반복 다지면 성적이 뚜렷하게 향상됩니다.`,
      `기본(${basicD.pct.toFixed(1)}%) 이해도는 탄탄한 편입니다. 실력(${midD.pct.toFixed(1)}%) 구간에서 조건을 빠뜨리지 않는 연습을 집중 보완하겠습니다.`,
      `기본(${basicD.pct.toFixed(1)}%) 정답률이 안정적인 만큼, 실력(${midD.pct.toFixed(1)}%) 응용 문제 풀이 과정을 구조화하면 상위권 진입이 충분히 가능합니다.`
    ];
    diffInsight = arr[styleIdx];
  } else {
    const arr = [
      `기본(${basicD.pct.toFixed(1)}%)·실력(${midD.pct.toFixed(1)}%) 핵심 개념을 차근차근 복습하며 풀이 정확도를 먼저 높이는 것이 가장 효과적입니다.`,
      `기본(${basicD.pct.toFixed(1)}%)과 실력(${midD.pct.toFixed(1)}%) 단원의 원리부터 다시 차분히 다져두면 실수가 크게 줄고 자신감이 빠르게 회복됩니다.`,
      `어려운 문항보다 기본(${basicD.pct.toFixed(1)}%)·실력(${midD.pct.toFixed(1)}%) 핵심 유형의 정확도를 끌어올리는 데 우선순위를 두고 지도하겠습니다.`,
      `기본(${basicD.pct.toFixed(1)}%) 개념과 대표 실력(${midD.pct.toFixed(1)}%) 문항을 단계별로 다듬어 기초 기반을 탄탄하게 세우는 것이 가장 중요합니다.`
    ];
    diffInsight = arr[styleIdx];
  }

  // 03 Strong Unit Text (4 distinct styles)
  let strongUnitText = '';
  if (strongPool[0] && strongPool[0].pct >= 70) {
    const arr = [
      `${strongNames} 영역의 핵심 개념과 기본 연산을 정확히 이해하고 적용하는 힘이 안정적으로 형성되어 있습니다.`,
      `${strongNames} 단원에서 원리 파악과 문제 적용력이 돋보이며, 배운 내용을 실전에서 차분하게 잘 끌어내고 있습니다.`,
      `${strongNames} 파트의 대표 유형 해결력이 탄탄해 해당 영역에서는 기복 없이 꾸준한 정답률을 유지하고 있습니다.`,
      `${strongNames} 영역은 기본기가 잘 잡혀 있어 다양한 변형 문제에도 당황하지 않고 안정적으로 풀이해 내는 강점이 있습니다.`
    ];
    strongUnitText = arr[styleIdx];
  } else {
    const arr = [
      `끝까지 문제를 포기하지 않고 풀어낸 집중력이 돋보이며, ${strongNames} 영역부터 자신감을 키우며 확장할 수 있습니다.`,
      `어려운 시험에서도 마지막까지 성실히 임한 태도가 인상적이며, ${strongNames} 단원을 중심으로 차근차근 강점을 넓혀갈 수 있습니다.`,
      `${strongNames} 파트에서 긍정적인 가능성을 보였으며, 기본 원리를 복습해 나가면 풀이 안정성이 빠르게 높아질 것입니다.`,
      `긴 시간 집중력을 유지하며 문제를 해결하려 노력한 점이 좋았고, ${strongNames} 영역부터 성취감을 쌓아가는 방향으로 이끌겠습니다.`
    ];
    strongUnitText = arr[styleIdx];
  }

  // 04 Weak Unit Text (4 distinct styles)
  let weakUnitText = '';
  if (weakPool.length > 0) {
    const arr = [
      `${weakNames}에서 문제의 세부 조건을 끝까지 연결해 푸는 응용·복합 유형의 집중 보완이 필요합니다.`,
      `${weakNames} 단원은 여러 조건을 함께 고려해야 하는 문항에서 오답이 나타났으므로 핵심 유형 복습을 집중 진행하겠습니다.`,
      `${weakNames} 영역에서 조건 해석과 단계별 식 세우기 연습을 보강하면 전체 점수를 안정적으로 끌어올릴 수 있습니다.`,
      `${weakNames} 파트의 핵심 성질과 대표 변형 문제를 다시 한 번 꼼꼼히 정리해 취약 고리를 확실히 메워두겠습니다.`
    ];
    weakUnitText = arr[styleIdx];
  } else {
    const arr = [
      `전 단원이 고르게 우수하며, ${weakestUnit.unitNo} ${weakestUnit.unitName}(${weakestUnit.pct}%)의 고난도 변형 문항만 다듬으면 만점에 가까워집니다.`,
      `모든 단원에서 탄탄한 실력을 보여주었고, ${weakestUnit.unitNo} ${weakestUnit.unitName}(${weakestUnit.pct}%)의 심화 조건 문항만 한 번 더 점검하면 더욱 완성도가 높아집니다.`,
      `뚜렷한 취약 단원 없이 고른 성취도를 기록했으며, ${weakestUnit.unitNo} ${weakestUnit.unitName}(${weakestUnit.pct}%) 고난도 유형 위주로 확장 학습을 이어가겠습니다.`,
      `전 영역이 안정권에 잘 안착해 있으며, ${weakestUnit.unitNo} ${weakestUnit.unitName}(${weakestUnit.pct}%)의 까다로운 응용 문항을 다듬어 최상위 실력을 굳히겠습니다.`
    ];
    weakUnitText = arr[styleIdx];
  }

  // 05 Paragraph 1: Overall Comment
  const commonIntro = getStyledCommonIntro(styleIdx, examMeta);
  const diffStr = diffFromAvg >= 0 ? `+${Number(diffFromAvg).toFixed(1)}점` : `${Number(diffFromAvg).toFixed(1)}점`;
  const p1StudentArr = [
    `${name} 학생은 총 ${totalQ}문항 중 ${correctCount}문항을 해결하며 ${score.toFixed(1)}점(${gradeInfo.code})을 기록했고, ${course} 학년 평균(${courseAvg}점) ${diffFromAvg >= 0 ? `을 ${diffStr} 웃도는 안정적인 실력을 보여주었습니다.` : `대비 ${diffStr}으로, 핵심 취약 단원만 정리하면 빠르게 평균 이상으로 도약할 수 있습니다.`}`,
    `그 가운데 ${name} 학생은 ${totalQ}문항 중 ${correctCount}문항을 맞혀 ${score.toFixed(1)}점(${gradeInfo.code})을 얻었으며, ${course} 학년 평균(${courseAvg}점) ${diffFromAvg >= 0 ? `보다 ${diffStr} 높은 우수한 성취를 확인했습니다.` : `과는 ${diffStr} 차이로, 취약 유형을 집중 정리하면 충분히 평균을 넘어설 수 있습니다.`}`,
    `${name} 학생은 이번 평가에서 ${score.toFixed(1)}점(${correctCount}/${totalQ}문항, ${gradeInfo.code})으로 마무리했습니다. ${course} 학년 평균(${courseAvg}점) ${diffFromAvg >= 0 ? `대비 ${diffStr} 상회하는 탄탄한 결과가 돋보입니다.` : `대비 ${diffStr} 구간이나, 기본 개념을 점검하면 빠르게 반등할 잠재력이 큽니다.`}`,
    `그럼에도 ${name} 학생은 끝까지 차분히 집중해 ${correctCount}문항(${score.toFixed(1)}점, ${gradeInfo.code})을 정확히 풀어냈습니다. ${course} 학년 평균(${courseAvg}점) ${diffFromAvg >= 0 ? `을 ${diffStr} 앞서며 한 학기 동안 다져온 실력을 잘 보여주었습니다.` : `대비 ${diffStr}이지만, 이번 평가를 통해 보완할 지점이 명확히 드러난 점이 큰 수확입니다.`}`
  ];
  const overallComment = [commonIntro, p1StudentArr[styleIdx]].filter(Boolean).join(' ');

  // 05 Paragraph 2: Wrong Answer Habit (NO question numbers in parentheses!)
  let unitComment = '';
  if (wrongCount > 0) {
    const arr = [
      `오답 ${wrongCount}문항을 살펴보면 개념 전체의 부족보다는 ${weakNames}의 세부 조건을 놓치거나 풀이 마지막 단계에서 발생한 실수가 중심입니다. 앞으로 문제를 풀 때 구하는 값(합/차·단위·조건)에 밑줄을 긋고, 답안 작성 직전 1회 검산하는 습관을 꾸준히 훈련하겠습니다.`,
      `아쉽게 놓친 오답 ${wrongCount}문항은 ${weakNames}에서 핵심 조건을 끝까지 확인하지 못하거나 계산 마무리 과정에서 급하게 답을 적은 경우가 많았습니다. 수업 시간에 조건 표시하기와 식 검토하기 루틴을 익혀 불필요한 감점을 줄여 나가겠습니다.`,
      `이번 오답 ${wrongCount}문항을 분석해 보면 ${weakNames}의 복합 조건을 단계별로 나눠 정리하는 연습이 더 필요합니다. 문제를 읽으며 핵심 키워드에 표시하고, 풀이를 마친 뒤 단위와 조건을 한 번 더 점검하는 습관을 정착시키겠습니다.`,
      `틀린 ${wrongCount}문항은 대부분 ${weakNames}에서 여러 조건을 동시에 적용해야 하는 유형이거나 마지막 계산 확인이 아쉬웠던 문제들입니다. 풀이 과정을 또박또박 적고 답안을 쓰기 전 검산하는 훈련을 통해 정확도를 한 단계 끌어올리겠습니다.`
    ];
    unitComment = arr[styleIdx];
  } else {
    const arr = [
      `전 문항을 실수 없이 완벽하게 해결하며 초등 교과 핵심 개념과 응용력이 매우 탄탄하게 완성되어 있음을 보여주었습니다.`,
      `단 하나의 실수도 없이 60문항을 모두 정확히 풀어내며 깊이 있는 이해도와 흔들리지 않는 집중력을 입증했습니다.`,
      `전 문항 정답이라는 훌륭한 결과를 통해 기본 연산부터 고난도 사고력까지 고르게 완성되어 있음을 확인했습니다.`,
      `모든 문항을 차분하고 완벽하게 마무리해 탄탄한 수학적 사고력과 꼼꼼한 풀이 습관이 잘 자리 잡았음을 보여주었습니다.`
    ];
    unitComment = arr[styleIdx];
  }

  // 05 Paragraph 3: Next Term Plan
  const commonClosing = String(examMeta?.commonClosing || '').trim();
  const nextTerm = examMeta?.nextTermTitle || '2027년 1학기';
  const basePlanArr = [
    `다가오는 ${nextTerm} 정규 진도 과정에서는 핵심 개념과 유형서를 균형 있게 병행하면서 ${weakShortNos} 취약 유형의 유사 변형 문제를 함께 다질 예정입니다. 한 학기 동안 성실히 따라와 준 ${name} 학생을 칭찬하며, 다음 평가에서는 ${gradeInfo.nextTarget}에 안정적으로 도전할 수 있도록 세심하게 지도하겠습니다.`,
    `새롭게 시작하는 ${nextTerm}에는 정규 진도를 탄탄히 밟아 나가되 ${weakShortNos} 관련 대표 유형을 주기적으로 복습해 빈틈을 없애겠습니다. 그동안 열심히 노력해 온 ${name} 학생이 다음 시험에서도 자신감을 가지고 ${gradeInfo.nextTarget}을 향해 한 걸음 더 성장하도록 곁에서 꼼꼼히 이끌겠습니다.`,
    `${nextTerm} 학습에서는 새 학기 개념 정립과 함께 ${weakShortNos} 중심의 유형 보강을 병행하여 단원별 편차를 줄이는 데 초점을 맞추겠습니다. 한 학기 동안 꾸준히 노력한 ${name} 학생에게 박수를 보내며, 다음 평가에서 ${gradeInfo.nextTarget}을 달성할 수 있도록 체계적으로 관리하겠습니다.`,
    `이어지는 ${nextTerm} 과정에서는 정규 교과 진도와 응용 문제 풀이를 조화롭게 진행하면서 ${weakShortNos} 핵심 원리를 다시 한 번 확실히 다져주겠습니다. 성실하게 한 학기를 완주한 ${name} 학생이 다음 단계에서도 즐겁게 실력을 키우며 ${gradeInfo.nextTarget}에 도달하도록 정성껏 지도하겠습니다.`
  ];
  const basePlanBody = record.nextPlan?.trim() ? record.nextPlan.trim() : basePlanArr[styleIdx];
  const planBody = [basePlanBody, commonClosing].filter(Boolean).join(' ');

  const cheerComment = (record.teacherMemo || '').trim();

  return {
    styleIdx,
    nextDirection,
    diffInsight,
    strongUnitText,
    weakUnitText,
    overallComment,
    unitComment,
    planBody,
    cheerComment
  };
};

export const generateStyledCompareComments = (origRec, origAnalysis, retakeRec, retakeAnalysis, cmp, examMeta, styleIdxInput = 0) => {
  const styleIdx = ((Number(styleIdxInput) || 0) % 4 + 4) % 4;
  const name = normalizeBaseName(origRec.studentName || retakeRec.studentName) || '학생';
  const course = retakeRec.course || origRec.course || '';

  const bD = cmp.diffDiffs.find(d => d.diff === '기본') || { retakePct: 0, origPct: 0, pctDelta: 0 };
  const mD = cmp.diffDiffs.find(d => d.diff === '실력') || { retakePct: 0, origPct: 0, pctDelta: 0 };
  const hD = cmp.diffDiffs.find(d => d.diff === '심화') || { retakePct: 0, origPct: 0, pctDelta: 0 };
  const hDeltaTxt = hD.pctDelta > 0 ? `(+${hD.pctDelta.toFixed(1)}%p)` : hD.pctDelta < 0 ? `(${hD.pctDelta.toFixed(1)}%p)` : '';

  const jumped = [...cmp.unitDiffs].filter(u => u.pctDelta >= 15).sort((a, b) => b.pctDelta - a.pctDelta)[0];
  const strongPool = cmp.unitDiffs.filter(u => u.retakePct >= 75).sort((a, b) => b.retakePct - a.retakePct).slice(0, 3);
  const strongNames = (strongPool.length > 0 ? strongPool : [...cmp.unitDiffs].sort((a, b) => b.retakePct - a.retakePct).slice(0, 2))
    .slice(0, 2).map(u => u.unitName).join('과 ');

  const stillWeak = cmp.unitDiffs.filter(u => u.retakePct < 70).sort((a, b) => a.retakePct - b.retakePct);
  const weakTargets = stillWeak.length > 0 ? stillWeak.slice(0, 2) : [retakeAnalysis.weakestUnit];
  const weakNames = weakTargets.map(u => `${u.unitNo} ${u.unitName}`).join('과 ');
  const weakShortNos = weakTargets.map(u => u.unitNo).join('·');

  const nextDirection = retakeAnalysis.score >= 90
    ? '정규진도 + 심화 확장'
    : retakeAnalysis.score >= 75
    ? `정규진도 + ${shortenUnitName(retakeAnalysis.weakestUnit.unitName)} 보완`
    : `유형 복습 + ${shortenUnitName(retakeAnalysis.weakestUnit.unitName)} 집중`;

  // 02 Difficulty Insight (4 distinct styles)
  let diffInsight = '';
  if (hD.pctDelta > 0) {
    const arr = [
      `기본(${bD.retakePct.toFixed(1)}%)·실력(${mD.retakePct.toFixed(1)}%) 구간이 안정적이며, 심화 문항도 1차 ${hD.origPct.toFixed(1)}% → ${hD.retakePct.toFixed(1)}%${hDeltaTxt}로 크게 성장했습니다.`,
      `재시험에서 기본(${bD.retakePct.toFixed(1)}%)과 실력(${mD.retakePct.toFixed(1)}%) 정답률이 탄탄하게 올라왔고, 심화(${hD.retakePct.toFixed(1)}%, ${hDeltaTxt}) 해결력도 눈에 띄게 향상되었습니다.`,
      `기본(${bD.retakePct.toFixed(1)}%)·실력(${mD.retakePct.toFixed(1)}%)의 안정감이 높아졌을 뿐 아니라, 심화 문항 역시 ${hD.origPct.toFixed(1)}%에서 ${hD.retakePct.toFixed(1)}%${hDeltaTxt}로 의미 있는 도약을 보였습니다.`,
      `전 난이도에 걸쳐 정답률이 고르게 개선되었으며, 특히 심화 구간이 ${hD.origPct.toFixed(1)}% → ${hD.retakePct.toFixed(1)}%${hDeltaTxt}로 상승한 점이 매우 고무적입니다.`
    ];
    diffInsight = arr[styleIdx];
  } else {
    const arr = [
      `기본(${bD.retakePct.toFixed(1)}%)·실력(${mD.retakePct.toFixed(1)}%) 구간의 풀이 안정성이 높아졌으며, 심화(${hD.retakePct.toFixed(1)}%) 유형을 중심으로 보완해 나갈 예정입니다.`,
      `재시험을 통해 기본(${bD.retakePct.toFixed(1)}%)과 실력(${mD.retakePct.toFixed(1)}%) 단계의 실수가 줄어들었고, 앞으로 심화(${hD.retakePct.toFixed(1)}%) 문항 연습에 무게를 두겠습니다.`,
      `기본(${bD.retakePct.toFixed(1)}%)·실력(${mD.retakePct.toFixed(1)}%)의 기초 체력이 확인되었으므로, 고난도 심화(${hD.retakePct.toFixed(1)}%) 조건 해석 훈련을 집중 보강하겠습니다.`,
      `기본(${bD.retakePct.toFixed(1)}%)과 실력(${mD.retakePct.toFixed(1)}%)에서 차분한 풀이력을 보여주었으며, 심화(${hD.retakePct.toFixed(1)}%) 응용 문항을 단계적으로 넓혀가겠습니다.`
    ];
    diffInsight = arr[styleIdx];
  }

  // 03 Strong Unit Text (4 distinct styles)
  let strongUnitText = '';
  if (jumped) {
    const arr = [
      `${strongNames}의 기본 개념을 정확히 이해하고 적용하며, ${jumped.unitNo} ${jumped.unitName}도 1차 ${jumped.origPct}% → 재시험 ${jumped.retakePct}%(+${jumped.pctDelta}%p)로 큰 폭의 향상을 보였습니다.`,
      `${strongNames} 영역의 이해도가 탄탄하게 자리 잡았고, 특히 ${jumped.unitNo} ${jumped.unitName}에서 ${jumped.origPct}% → ${jumped.retakePct}%(+${jumped.pctDelta}%p)로 훌륭한 반등을 이끌어냈습니다.`,
      `${strongNames} 단원에서 안정적인 강점을 발휘했으며, ${jumped.unitNo} ${jumped.unitName} 역시 재시험에서 ${jumped.retakePct}%(+${jumped.pctDelta}%p)로 크게 올라서며 실력을 회복했습니다.`,
      `${strongNames} 파트의 핵심 원리를 잘 적용하고 있으며, ${jumped.unitNo} ${jumped.unitName}이 1차 대비 +${jumped.pctDelta}%p(재시험 ${jumped.retakePct}%) 상승한 점이 매우 돋보입니다.`
    ];
    strongUnitText = arr[styleIdx];
  } else {
    const arr = [
      `${strongNames} 영역의 핵심 개념과 대표 유형 해결력이 안정적으로 자리 잡았으며, 재시험에서 1차 오답 중 ${cmp.fixedNums.length}문항을 스스로 해결했습니다.`,
      `${strongNames} 단원에서 꾸준한 정답률을 유지했고, 재시험 과정을 통해 1차에서 놓쳤던 ${cmp.fixedNums.length}문항을 본인의 힘으로 정확히 바로잡았습니다.`,
      `${strongNames} 파트의 기초가 튼튼해 흔들림이 적으며, 1차 오답 가운데 ${cmp.fixedNums.length}문항을 다시 풀어내며 실제 이해도를 확실히 증명했습니다.`,
      `${strongNames} 영역의 응용력이 잘 형성되어 있고, 재시험에서 ${cmp.fixedNums.length}문항을 스스로 고쳐내며 풀이 정확도가 한층 높아졌습니다.`
    ];
    strongUnitText = arr[styleIdx];
  }

  // 04 Weak Unit Text (4 distinct styles)
  let weakUnitText = '';
  if (stillWeak.length > 0) {
    const arr = [
      `${weakNames}에서 세부 조건을 복합적으로 연결해 푸는 응용·심화 유형의 집중 연습이 필요합니다.`,
      `${weakNames} 단원은 두 차례 시험 모두 오답이 남아 있어 핵심 성질과 대표 변형 문제를 다시 정리해 두겠습니다.`,
      `${weakNames} 영역에서 여러 조건을 함께 고려해야 하는 문항의 풀이 절차를 반복 훈련할 필요가 있습니다.`,
      `${weakNames} 파트는 개념을 문제에 연결하는 단계에서 보완이 필요하므로 유사 유형 집중 복습으로 다져주겠습니다.`
    ];
    weakUnitText = arr[styleIdx];
  } else {
    const arr = [
      `재시험 기준 전 단원이 70% 이상의 안정권에 도달했으며, ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName} 고난도 유형만 다듬으면 더욱 탄탄해집니다.`,
      `모든 단원이 재시험에서 70% 이상을 기록해 취약 단원이 해소되었고, ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName} 심화 문항 위주로 확장하겠습니다.`,
      `전 영역이 고르게 안정권에 안착한 만큼, ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName}의 변형 응용 문제만 보강하면 완벽에 가까워집니다.`,
      `재시험 결과 전 단원에서 탄탄한 성취를 확인했으며, ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName} 고난도 문제로 사고력을 한 단계 더 끌어올리겠습니다.`
    ];
    weakUnitText = arr[styleIdx];
  }

  // 05 Paragraph 1: Common Intro + Retake Intro + Score Comparison
  const commonIntro = getStyledCommonIntro(styleIdx, examMeta);
  const commonRetakeIntro = getStyledRetakeIntro(styleIdx, examMeta);

  const deltaNumStr = cmp.scoreDelta > 0
    ? `+${cmp.scoreDelta.toFixed(1)}점`
    : `${cmp.scoreDelta.toFixed(1)}점`;
  const avgDiffNumStr = retakeAnalysis.diffFromAvg >= 0
    ? `+${Number(retakeAnalysis.diffFromAvg).toFixed(1)}점`
    : `${Number(retakeAnalysis.diffFromAvg).toFixed(1)}점`;

  const p1StudentArr = [
    `${name} 학생은 이번 평가에서 1차 ${origAnalysis.score.toFixed(1)}점(${origAnalysis.gradeInfo.code})에서 재시험 ${retakeAnalysis.score.toFixed(1)}점(${retakeAnalysis.gradeInfo.code})으로 ${cmp.scoreDelta > 0 ? `${deltaNumStr} 크게 상승` : cmp.scoreDelta < 0 ? `${deltaNumStr} 변화` : '동일 점수를 유지'}하며 1차 오답 중 ${cmp.fixedNums.length}문항을 스스로 해결했고, ${course} 학년 평균(${retakeAnalysis.courseAvg}점)을 ${retakeAnalysis.diffFromAvg >= 0 ? `${avgDiffNumStr} 웃도는 안정적인 실력을` : `${avgDiffNumStr}으로 보완 포인트를 명확히 확인한 결과를`} 보여주었습니다.`,
    `${name} 학생은 1차 ${origAnalysis.score.toFixed(1)}점(${origAnalysis.gradeInfo.code})에서 재시험 ${retakeAnalysis.score.toFixed(1)}점(${retakeAnalysis.gradeInfo.code})으로 ${cmp.scoreDelta > 0 ? `${deltaNumStr}의 뚜렷한 성장` : cmp.scoreDelta < 0 ? `${deltaNumStr} 변동` : '안정적인 점수 유지'}을 기록했습니다. 1차 오답 가운데 ${cmp.fixedNums.length}문항을 스스로 고쳐내며 ${course} 학년 평균(${retakeAnalysis.courseAvg}점) 대비 ${avgDiffNumStr}의 의미 있는 결과를 만들어냈습니다.`,
    `비교 결과를 보면 ${name} 학생은 1차 ${origAnalysis.score.toFixed(1)}점(${origAnalysis.gradeInfo.code})에서 재시험 ${retakeAnalysis.score.toFixed(1)}점(${retakeAnalysis.gradeInfo.code})으로 ${cmp.scoreDelta > 0 ? `${deltaNumStr} 도약` : cmp.scoreDelta < 0 ? `${deltaNumStr} 변화` : '점수를 유지'}하며 ${cmp.fixedNums.length}문항을 본인의 힘으로 바로잡았습니다. 최종 성적은 ${course} 학년 평균(${retakeAnalysis.courseAvg}점) 대비 ${avgDiffNumStr} 수준입니다.`,
    `${name} 학생은 1차 평가(${origAnalysis.score.toFixed(1)}점, ${origAnalysis.gradeInfo.code}) 이후 차분히 재도전해 재시험 ${retakeAnalysis.score.toFixed(1)}점(${retakeAnalysis.gradeInfo.code}, ${cmp.scoreDelta > 0 ? `${deltaNumStr} 상승` : cmp.scoreDelta < 0 ? `${deltaNumStr}` : '유지'})을 얻었습니다. 1차 오답 중 ${cmp.fixedNums.length}문항을 스스로 해결하며 ${course} 학년 평균(${retakeAnalysis.courseAvg}점) 대비 ${avgDiffNumStr}의 저력을 확인했습니다.`
  ];
  const overallComment = [commonIntro, commonRetakeIntro, p1StudentArr[styleIdx]].filter(Boolean).join(' ');

  // 05 Paragraph 2: Final Wrong Analysis (NO question numbers in parentheses!)
  const finalWrongCount = retakeAnalysis.wrongArr.length;
  let unitComment = '';
  if (finalWrongCount > 0) {
    const arr = [
      `최종 오답 ${finalWrongCount}문항을 살펴보면 개념 전체의 부족보다는 ${weakNames}의 세부 조건을 끝까지 확인하지 못하거나 풀이 마지막 단계에서 발생한 실수가 중심입니다. 앞으로 문제를 풀 때 구하는 값(합/차·단위·조건)에 밑줄을 긋고, 답안 작성 직전 1회 검산하는 습관을 꾸준히 훈련하겠습니다.`,
      `남은 최종 오답 ${finalWrongCount}문항은 ${weakNames}에서 여러 조건을 동시에 챙겨야 하는 유형이나 계산 마무리 과정에서 발생한 실수가 주로 차지합니다. 수업 중 핵심 조건에 표시하고 풀이를 한 번 더 검토하는 습관을 길러 첫 시험부터 실수를 줄이겠습니다.`,
      `재시험 후 확인된 최종 오답 ${finalWrongCount}문항을 점검해 보면, ${weakNames}의 핵심 개념을 복합 문제에 적용하는 단계가 조금 더 다져져야 합니다. 문제에서 요구하는 조건과 단위를 먼저 체크한 뒤 식을 세우는 풀이 루틴을 집중 지도하겠습니다.`,
      `최종 오답 ${finalWrongCount}문항은 개념을 완전히 몰라서라기보다 ${weakNames}의 변형 조건을 놓치거나 급하게 답을 정리하며 생긴 감점이 많았습니다. 차분하게 조건을 읽고 답을 쓰기 전 마지막 1분 검산하는 습관을 익히면 실력이 훨씬 안정될 것입니다.`
    ];
    unitComment = arr[styleIdx];
  } else {
    const arr = [
      `최종 오답 없이 전 문항을 완벽하게 해결하며 원래 알고 있던 개념을 실수 없이 풀어내는 탄탄한 실력을 확인했습니다. 앞으로도 꼼꼼한 검산 습관을 유지하며 심화 사고력을 확장해 나가겠습니다.`,
      `재시험에서 최종 오답 0문항을 기록하며 1차 때 놓쳤던 모든 문항을 완벽하게 극복해 냈습니다. 이처럼 스스로 점검하고 해결하는 힘이 매우 훌륭하며, 다음 단계에서도 큰 강점이 될 것입니다.`,
      `최종 오답 없이 모든 문항을 정확히 풀어내어 개념 이해도와 문제 해결력이 모두 완성 단계에 있음을 증명했습니다. 차분한 검산 습관만 유지하면 첫 시험부터 최상위 성취가 가능합니다.`,
      `재시험에서 전 문항 정답을 달성하며 본인의 탄탄한 기본기를 유감없이 보여주었습니다. 스스로 실수를 잡아낸 경험을 바탕으로 더 높은 난도의 사고력 문제에도 자신 있게 도전하도록 이끌겠습니다.`
    ];
    unitComment = arr[styleIdx];
  }

  // 05 Paragraph 3: Next Term Plan
  const commonClosing = String(examMeta?.commonClosing || '').trim();
  const nextTerm = examMeta?.nextTermTitle || '2027년 1학기';
  const basePlanArr = [
    `다가오는 ${nextTerm} 정규 진도 과정에서는 새 학기 핵심 개념과 유형서를 균형 있게 병행하면서 ${weakShortNos} 유사 변형 문제를 함께 다질 예정입니다. 한 학기 동안 끝까지 포기하지 않고 재시험에서 멋진 도약을 보여준 ${name} 학생을 칭찬하며, 다음 평가에서는 첫 시험부터 안정적인 ${retakeAnalysis.gradeInfo.nextTarget}에 도전할 수 있도록 세심하게 지도하겠습니다.`,
    `새로 시작하는 ${nextTerm}에는 정규 진도를 차근차근 밟아가며 ${weakShortNos} 단원의 대표 응용 유형을 주기적으로 복습해 빈틈을 메우겠습니다. 끝까지 성실하게 재시험에 임해 좋은 변화를 만들어낸 ${name} 학생을 격려하며, 다음 시험에서는 첫 응시부터 ${retakeAnalysis.gradeInfo.nextTarget}에 안착할 수 있도록 꼼꼼히 챙기겠습니다.`,
    `${nextTerm} 수업에서는 새 학기 개념 완성과 함께 ${weakShortNos} 중심의 취약 유형 보강을 병행하여 단원별 편차를 줄여 나가겠습니다. 스스로 실수를 바로잡으며 성장한 ${name} 학생에게 아낌없는 응원을 보내며, 앞으로도 안정적인 ${retakeAnalysis.gradeInfo.nextTarget}을 향해 체계적으로 이끌겠습니다.`,
    `이어지는 ${nextTerm} 과정에서는 정규 교과 진도와 유형 연습을 조화롭게 진행하면서 ${weakShortNos}의 핵심 원리를 다시 한 번 확실히 다져주겠습니다. 한 학기 동안 묵묵히 따라와 재시험에서 값진 결과를 보여준 ${name} 학생이 다음 학기에도 자신감을 갖고 ${retakeAnalysis.gradeInfo.nextTarget}에 도달하도록 정성껏 지도하겠습니다.`
  ];
  const basePlanBody = (retakeRec.nextPlan || origRec.nextPlan || '').trim()
    ? (retakeRec.nextPlan || origRec.nextPlan).trim()
    : basePlanArr[styleIdx];
  const planBody = [basePlanBody, commonClosing].filter(Boolean).join(' ');

  const cheerComment = (retakeRec.teacherMemo || origRec.teacherMemo || '').trim();

  return {
    styleIdx,
    nextDirection,
    diffInsight,
    strongUnitText,
    weakUnitText,
    overallComment,
    unitComment,
    planBody,
    cheerComment
  };
};
