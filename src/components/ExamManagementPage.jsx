import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch
} from 'firebase/firestore';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet, Upload, Download, Printer, Plus, Search, Trash2,
  Edit3, FileText, Sparkles, Check, X, Award, BarChart3, Lock, RefreshCw, Eye,
  Link2, ExternalLink, Image as ImageIcon
} from 'lucide-react';
import { DEFAULT_EXAM_BLUEPRINTS } from '../data/examBlueprints';
import { exportSingleReportFile, exportBatchReportsZip } from '../utils/reportExporter';

export const EXAMS_COLLECTION = 'academy_exams_v1';
export const EXAM_SCORES_COLLECTION = 'academy_exam_scores_v1';

const GDRIVE_TEMPLATE_FILE_ID = '1KL6CfU10XtZIHPWy84PVS-QF74KTUux1y4HCLbLmiOk';
const GDRIVE_TEMPLATE_COPY_URL = `https://docs.google.com/spreadsheets/d/${GDRIVE_TEMPLATE_FILE_ID}/copy`;
const GDRIVE_TEMPLATE_EDIT_URL = `https://docs.google.com/spreadsheets/d/${GDRIVE_TEMPLATE_FILE_ID}/edit`;

const DEFAULT_EXAM_ID = '2026_h2_60q';
const DEFAULT_EXAM_META = {
  id: DEFAULT_EXAM_ID,
  title: '2026학년도 하반기 성취도 평가',
  shortTitle: '2026학년도 하반기 성취도평가',
  nextTermTitle: '2027년 1학기',
  durationMin: 80,
  totalQuestions: 60,
  diffRatioLabel: '30:55:15',
  academyTitle: '이화수풀림수학',
  academyFullName: '이화수풀림수학학원',
  blueprints: DEFAULT_EXAM_BLUEPRINTS
};

const COURSE_LIST = ['초1-2', '초2-2', '초3-2', '초4-2', '초5-2', '초6-2'];
const DIFF_ORDER = ['기본', '실력', '심화'];

const normalizeDifficultyTier = (rawDiff) => {
  const s = String(rawDiff || '').trim();
  if (s.includes('심화')) return '심화';
  if (s.includes('실력')) return '실력';
  return '기본';
};
const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];

const SAMPLE_HONG_DOOJUN = {
  id: '__sample_hong__',
  examId: DEFAULT_EXAM_ID,
  studentName: '홍두준',
  course: '초4-2',
  className: '신규',
  teacher: '',
  examDate: '2026-12-23',
  wrongNumbers: [15, 17, 21, 24, 25, 28, 34, 39, 43, 44, 45, 46, 47, 52, 53, 54, 55, 56, 57],
  nextPlan: '',
  teacherMemo: '',
  isSamplePreview: true,
  customCourseAvg: 69.6
};

const SAMPLE_HONG_DOOJUN_RETAKE = {
  id: '__sample_hong_retake__',
  examId: DEFAULT_EXAM_ID,
  studentName: '홍두준(재)',
  course: '초4-2',
  className: '신규',
  teacher: '',
  examDate: '2026-12-28',
  wrongNumbers: [24, 39, 44, 45, 47, 53, 54, 55, 56, 57],
  nextPlan: '',
  teacherMemo: '',
  isSamplePreview: true,
  customCourseAvg: 69.6
};

const parseRetakeName = (rawName) => {
  const s = String(rawName || '').trim();
  const m = s.match(/^(.*?)\s*\(\s*(재|재시험|재응시)\s*\)\s*$/);
  if (m && m[1].trim()) {
    return { isRetake: true, baseName: m[1].trim() };
  }
  return { isRetake: false, baseName: s };
};

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatExamDateKo = (dateStr) => {
  if (!dateStr) return '-';
  const clean = String(dateStr).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return clean.replace(/-/g, '.');
  return `${clean.replace(/-/g, '.')} (${DAY_KO[d.getDay()]})`;
};

const parseWrongNumbersInput = (raw, maxQ = 60) => {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= maxQ))).sort((a, b) => a - b);
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  const nums = [];
  str.split(/[\s,;/]+/).forEach(tok => {
    const t = tok.trim();
    if (!t) return;
    const rangeMatch = t.match(/^(\d+)\s*[-~]\s*(\d+)$/);
    if (rangeMatch) {
      const s = parseInt(rangeMatch[1], 10);
      const e = parseInt(rangeMatch[2], 10);
      for (let i = Math.min(s, e); i <= Math.max(s, e); i++) {
        if (i >= 1 && i <= maxQ) nums.push(i);
      }
    } else {
      const n = parseInt(t, 10);
      if (n >= 1 && n <= maxQ) nums.push(n);
    }
  });
  return Array.from(new Set(nums)).sort((a, b) => a - b);
};

const formatCompactQuestionNumbers = (nums) => {
  if (!nums || nums.length === 0) return '없음';
  const sorted = [...nums].sort((a, b) => a - b);
  const parts = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    const runLen = j - i + 1;
    if (runLen >= 3) {
      parts.push(`${sorted[i]}~${sorted[j]}`);
    } else {
      for (let k = i; k <= j; k++) parts.push(String(sorted[k]));
    }
    i = j + 1;
  }
  return parts.join(', ');
};

const getGradeInfo = (score) => {
  if (score >= 90) return { code: 'S등급', sub: '최우수 구간', nextTarget: 'S등급 유지(95점 이상)', color: '#2563eb', ring: '#3b82f6', bg: '#eff6ff', rowBg: '#eff6ff', border: '#bfdbfe' };
  if (score >= 75) return { code: 'A등급', sub: '우수 구간', nextTarget: 'S등급(90점 이상)', color: '#2563eb', ring: '#3b82f6', bg: '#eff6ff', rowBg: '#eff6ff', border: '#bfdbfe' };
  if (score >= 60) return { code: 'B등급', sub: '보통 구간', nextTarget: 'A등급(75점 이상)', color: '#d98a16', ring: '#e89c1e', bg: '#fef9e7', rowBg: '#fef9e7', border: '#f5d796' };
  return { code: 'C등급', sub: '기초 보완', nextTarget: 'B등급(60점 이상)', color: '#d98a16', ring: '#e89c1e', bg: '#fef9e7', rowBg: '#fdf2f4', border: '#f3c2cb' };
};

const getUnitLevelInfo = (pct) => {
  if (pct >= 90) return { label: '최우수', color: '#2563eb', grad: '#2563eb', pillBg: '#eff6ff', pillText: '#2563eb', pillBorder: '#dbeafe', barCls: 'bg-blue-600' };
  if (pct >= 70) return { label: '안정적', color: '#3b82f6', grad: '#3b82f6', pillBg: '#eff6ff', pillText: '#2563eb', pillBorder: '#dbeafe', barCls: 'bg-blue-500' };
  if (pct >= 40) return { label: '주의', color: '#e89c1e', grad: '#e89c1e', pillBg: '#fef9e7', pillText: '#c67d10', pillBorder: '#faecc2', barCls: 'bg-amber-500' };
  return { label: '집중관리', color: '#c92a49', grad: '#c92a49', pillBg: '#fdf2f4', pillText: '#c92a49', pillBorder: '#f8d7de', barCls: 'bg-rose-600' };
};

const getDiffTheme = (diffName) => {
  const s = String(diffName || '');
  if (s.includes('심화')) {
    return { accent: '#c92a49', lbl: '#334155', pct: '#c92a49' };
  }
  if (s.includes('실력')) {
    return { accent: '#e89c1e', lbl: '#334155', pct: '#d98a16' };
  }
  return { accent: '#3b82f6', lbl: '#334155', pct: '#2563eb' };
};

const getFirstNameVocative = (fullName) => {
  const clean = String(fullName || '').replace(/\(.*?\)/g, '').trim();
  const given = clean.length >= 3 ? clean.slice(1) : clean;
  if (!given) return '학생';
  const lastCode = given.charCodeAt(given.length - 1);
  if (lastCode >= 0xac00 && lastCode <= 0xd7a3) {
    const hasBatchim = (lastCode - 0xac00) % 28 !== 0;
    return `${given}${hasBatchim ? '아' : '야'}`;
  }
  return given;
};

const analyzeStudentExam = (record, blueprints, courseAvgMap) => {
  const course = record.course || '초4-2';
  const bp = (blueprints && blueprints[course]) || DEFAULT_EXAM_BLUEPRINTS[course] || DEFAULT_EXAM_BLUEPRINTS['초4-2'];
  const totalQ = bp.length || 60;
  const wrongArr = parseWrongNumbersInput(record.wrongNumbers, totalQ);
  const wrongSet = new Set(wrongArr);
  const wrongCount = wrongArr.length;
  const correctCount = Math.max(0, totalQ - wrongCount);
  const score = Number(((correctCount / totalQ) * 100).toFixed(1));
  const gradeInfo = getGradeInfo(score);

  const unitMap = new Map();
  const diffMap = new Map();
  DIFF_ORDER.forEach(d => diffMap.set(d, { diff: d, total: 0, correct: 0, wrongNums: [] }));

  bp.forEach(([qNo, unitNo, unitName, diff]) => {
    const isCorrect = !wrongSet.has(qNo);
    if (!unitMap.has(unitNo)) {
      unitMap.set(unitNo, { unitNo, unitName, total: 0, correct: 0, wrongNums: [] });
    }
    const u = unitMap.get(unitNo);
    u.total += 1;
    if (isCorrect) u.correct += 1;
    else u.wrongNums.push(qNo);

    const tierDiff = normalizeDifficultyTier(diff);
    if (!diffMap.has(tierDiff)) {
      diffMap.set(tierDiff, { diff: tierDiff, total: 0, correct: 0, wrongNums: [] });
    }
    const dObj = diffMap.get(tierDiff);
    dObj.total += 1;
    if (isCorrect) dObj.correct += 1;
    else dObj.wrongNums.push(qNo);
  });

  const units = Array.from(unitMap.values()).map(u => {
    const pct = u.total > 0 ? Math.round((u.correct / u.total) * 100) : 0;
    return { ...u, pct, level: getUnitLevelInfo(pct) };
  });

  const diffs = Array.from(diffMap.values())
    .filter(d => d.total > 0)
    .map(d => ({
      ...d,
      pct: d.total > 0 ? Number(((d.correct / d.total) * 100).toFixed(1)) : 0
    }));

  const sortedByWeakUnit = [...units].sort((a, b) => a.pct - b.pct || b.wrongNums.length - a.wrongNums.length);
  const sortedByStrongUnit = [...units].sort((a, b) => b.pct - a.pct || b.correct - a.correct);
  const weakestUnit = sortedByWeakUnit[0] || { unitNo: '-', unitName: '-', pct: 0 };
  const secondWeakUnit = sortedByWeakUnit[1] || null;
  const strongestUnits = sortedByStrongUnit.filter(u => u.pct >= 80);

  const sortedByWeakDiff = [...diffs].sort((a, b) => a.pct - b.pct);
  const weakestDiff = sortedByWeakDiff[0] || { diff: '실력', pct: 0 };

  const courseAvg = record.customCourseAvg !== undefined
    ? record.customCourseAvg
    : (courseAvgMap && courseAvgMap[course] !== undefined ? courseAvgMap[course] : score);
  const diffFromAvg = Number((score - courseAvg).toFixed(1));
  const avgStatusLabel = diffFromAvg >= 5 ? '평균 상회' : diffFromAvg <= -5 ? '평균 보완' : '평균 근접';

  return {
    totalQ,
    wrongArr,
    wrongCount,
    correctCount,
    score,
    gradeInfo,
    units,
    diffs,
    weakestUnit,
    secondWeakUnit,
    strongestUnits,
    weakestDiff,
    courseAvg,
    diffFromAvg,
    avgStatusLabel
  };
};

const generateDefaultComments = (record, analysis, examMeta) => {
  const name = (record.studentName || '학생').replace(/\(.*?\)/g, '').trim();
  const voc = getFirstNameVocative(name);
  const { correctCount, totalQ, score, gradeInfo, units, weakestUnit, secondWeakUnit, strongestUnits, weakestDiff, wrongArr } = analysis;

  const topTwo = strongestUnits.slice(0, 2);
  const topHighlight = topTwo.length >= 2
    ? `특히 ${topTwo[0].unitNo}(${topTwo[0].unitName}, ${topTwo[0].pct}%)과 ${topTwo[1].unitNo}(${topTwo[1].unitName}, ${topTwo[1].pct}%)에서 뛰어난 정답률을 보여준 점이 매우 인상적이며`
    : topTwo.length === 1
    ? `특히 ${topTwo[0].unitNo}(${topTwo[0].unitName}, ${topTwo[0].pct}%)에서 탄탄한 이해도를 보여준 점이 매우 인상적이며`
    : `끝까지 문제를 포기하지 않고 풀어낸 태도가 돋보이며`;

  const overallComment = `이번 ${examMeta.title}는 학생들의 정확한 수준 파악과 변별력 확보를 위해 심화 문제(15%)까지 포함되어, 체감 난이도가 매우 높고 어렵게 느껴졌을 시험입니다. 그럼에도 ${name} 학생은 ${correctCount}/${totalQ}문항(${score}점, ${gradeInfo.code})을 기록하며 끝까지 집중력을 유지했습니다. ${topHighlight}, ${weakestUnit.unitNo}(${weakestUnit.unitName}) 핵심 유형만 차분히 다듬으면 ${gradeInfo.nextTarget} 진입이 충분히 가능합니다.`;

  const strongListTxt = strongestUnits.slice(0, 3).map(u => `${u.unitNo}(${u.pct}%)`).join(', ');
  const weakUnits = units.filter(u => u.pct < 40);
  const cautionUnits = units.filter(u => u.pct >= 40 && u.pct < 70);

  let unitComment = '';
  if (strongListTxt) {
    unitComment += `${strongListTxt}에서는 기본 개념과 대표 유형 해결력이 매우 안정적으로 나타났습니다. `;
  }
  if (weakUnits.length > 0) {
    const wTxt = weakUnits.slice(0, 2).map(u => `${u.unitNo} ${u.unitName}(${u.correct}/${u.total}, ${u.pct}%)`).join('과 ');
    unitComment += `반면 ${wTxt}에서는 문제의 조건을 정확히 분석하고 단계별로 확인하는 과정이 부족해 오답이 집중되었습니다. `;
  } else if (secondWeakUnit && weakestUnit.pct < 80) {
    unitComment += `반면 ${weakestUnit.unitNo} ${weakestUnit.unitName}(${weakestUnit.correct}/${weakestUnit.total}, ${weakestUnit.pct}%)에서 일부 조건 해석 실수가 확인되었습니다. `;
  } else {
    unitComment += `전 단원에 걸쳐 큰 약점 없이 고르게 높은 성취도를 유지하고 있습니다. `;
  }
  if (cautionUnits.length > 0) {
    const c = cautionUnits[0];
    unitComment += `${c.unitNo} ${c.unitName}(${c.pct}%) 역시 핵심 조건 체크를 병행하면 안정권으로 올라설 수 있습니다.`;
  }

  const weakLabel = weakUnits.length >= 2
    ? `${weakUnits[0].unitNo} ${weakUnits[0].unitName}과 ${weakUnits[1].unitNo} ${weakUnits[1].unitName}`
    : `${weakestUnit.unitNo} ${weakestUnit.unitName}`;

  const compactWrongs = formatCompactQuestionNumbers(wrongArr);
  const planIntro = `${name} 학생은 기본 개념과 대표 유형에서 좋은 감각을 보여주고 있으므로, 부담을 덜고 '${weakestUnit.unitName} 핵심 원리를 단계별로 확인하는 경험'을 쌓는 것이 가장 중요합니다.`;
  const planBullet1Title = `${weakestUnit.unitName}${secondWeakUnit && secondWeakUnit.pct < 50 ? `·${secondWeakUnit.unitName}` : ''} 핵심 개념 재정리`;
  const planBullet1Body = `${weakLabel}의 핵심 개념과 문제 조건을 직접 정리·비교하며 오답(${compactWrongs}${wrongArr.length > 0 ? '번' : ''})을 꼼꼼히 복습하겠습니다.`;
  const planBullet2Title = `응용 문항 조건 표시 습관`;
  const planBullet2Body = `${weakestDiff.diff} 구간(${weakestDiff.pct}%) 문항에서 구하는 값과 주어진 조건에 밑줄을 그어 풀이 순서를 구조화하는 훈련을 진행하겠습니다.`;
  const planBullet3Title = `${examMeta.nextTermTitle} 로드맵`;
  const planBullet3Body = record.nextPlan?.trim()
    ? record.nextPlan.trim()
    : `새 학기 정규 진도와 유형서를 병행하여 단원별 편차를 줄이고, ${gradeInfo.nextTarget}을 안정적으로 달성할 수 있도록 따뜻하고 세심하게 지도하겠습니다.`;

  const cheerComment = (record.teacherMemo || '').trim();

  const focusAreaSub = weakestUnit.unitName ? weakestUnit.unitName.slice(0, 8) : '핵심 개념';

  return {
    focusAreaTitle: `${weakestUnit.unitNo}·${weakestDiff.diff}`,
    focusAreaSub,
    overallComment,
    unitComment: unitComment.trim(),
    planIntro,
    planBullet1Title,
    planBullet1Body,
    planBullet2Title,
    planBullet2Body,
    planBullet3Title,
    planBullet3Body,
    cheerComment
  };
};

const analyzeRetakeComparison = (origRec, origAnalysis, retakeRec, retakeAnalysis) => {
  const origWrongSet = new Set(origAnalysis.wrongArr);
  const retakeWrongSet = new Set(retakeAnalysis.wrongArr);

  const fixedNums = origAnalysis.wrongArr.filter(q => !retakeWrongSet.has(q));
  const repeatedNums = origAnalysis.wrongArr.filter(q => retakeWrongSet.has(q));
  const newWrongNums = retakeAnalysis.wrongArr.filter(q => !origWrongSet.has(q));

  const scoreDelta = Number((retakeAnalysis.score - origAnalysis.score).toFixed(1));
  const correctDelta = retakeAnalysis.correctCount - origAnalysis.correctCount;
  const wrongDelta = retakeAnalysis.wrongCount - origAnalysis.wrongCount;

  const unitDiffs = retakeAnalysis.units.map((ru, idx) => {
    const ou = origAnalysis.units.find(u => u.unitNo === ru.unitNo) || origAnalysis.units[idx] || ru;
    return {
      unitNo: ru.unitNo,
      unitName: ru.unitName,
      total: ru.total,
      origCorrect: ou.correct,
      retakeCorrect: ru.correct,
      origPct: ou.pct,
      retakePct: ru.pct,
      pctDelta: ru.pct - ou.pct,
      level: ru.level
    };
  });

  const diffDiffs = retakeAnalysis.diffs.map((rd, idx) => {
    const od = origAnalysis.diffs.find(d => d.diff === rd.diff) || origAnalysis.diffs[idx] || rd;
    return {
      diff: rd.diff,
      total: rd.total,
      origCorrect: od.correct,
      retakeCorrect: rd.correct,
      origPct: od.pct,
      retakePct: rd.pct,
      pctDelta: Number((rd.pct - od.pct).toFixed(1))
    };
  });

  const mostImprovedUnit = [...unitDiffs].sort((a, b) => b.pctDelta - a.pctDelta)[0] || null;
  const gradeUp = origAnalysis.gradeInfo.code !== retakeAnalysis.gradeInfo.code && scoreDelta > 0;

  return {
    scoreDelta,
    correctDelta,
    wrongDelta,
    fixedNums,
    repeatedNums,
    newWrongNums,
    unitDiffs,
    diffDiffs,
    mostImprovedUnit,
    gradeUp
  };
};

const generateDefaultCompareComments = (origRec, origAnalysis, retakeRec, retakeAnalysis, cmp, examMeta) => {
  const { baseName } = parseRetakeName(origRec.studentName || retakeRec.studentName);
  const name = baseName.replace(/\(.*?\)/g, '').trim() || '학생';
  const voc = getFirstNameVocative(name);
  const deltaTxt = cmp.scoreDelta > 0 ? `+${cmp.scoreDelta.toFixed(1)}점 상승` : cmp.scoreDelta < 0 ? `${cmp.scoreDelta.toFixed(1)}점 변화` : '동일 점수 유지';
  const gradeFlow = origAnalysis.gradeInfo.code !== retakeAnalysis.gradeInfo.code
    ? `${origAnalysis.gradeInfo.code} → ${retakeAnalysis.gradeInfo.code}`
    : retakeAnalysis.gradeInfo.code;

  const retakeNotice = `본 재시험은 1차 평가에서 단순 연산 실수나 문제 조건을 놓쳐(예: 합을 구해야 하는데 차를 구하는 경우 등) 아쉽게 틀린 문항을 스스로 점검하고 바로잡을 기회를 주기 위해 진행되었습니다. 두 시험 결과를 함께 비교하여 학생의 실제 이해도와 보완이 필요한 핵심 영역을 정확히 안내드립니다.`;

  const overallComment = `${name} 학생은 1차 평가에서 ${origAnalysis.score.toFixed(1)}점(${origAnalysis.correctCount}/${origAnalysis.totalQ}, ${origAnalysis.gradeInfo.code})을 기록한 뒤, 재시험에서 ${retakeAnalysis.score.toFixed(1)}점(${retakeAnalysis.correctCount}/${retakeAnalysis.totalQ}, ${retakeAnalysis.gradeInfo.code})으로 ${deltaTxt}(${gradeFlow})했습니다. 특히 1차 오답 중 ${cmp.fixedNums.length}문항을 스스로 바로잡아 원래 알고 있던 개념을 실수 없이 풀어내는 힘을 확인했습니다.${cmp.repeatedNums.length > 0 ? ` 두 시험에서 공통으로 틀린 ${cmp.repeatedNums.length}문항(${retakeAnalysis.weakestUnit.unitNo} 중심)만 집중 보완하면 ${retakeAnalysis.gradeInfo.nextTarget}에 안정적으로 안착할 수 있습니다.` : ' 모든 취약 문항을 완벽하게 극복해 낸 점이 매우 훌륭합니다.'}`;

  const jumpedUnits = cmp.unitDiffs.filter(u => u.pctDelta >= 15).sort((a, b) => b.pctDelta - a.pctDelta);
  const stillWeakUnits = cmp.unitDiffs.filter(u => u.retakePct < 70).sort((a, b) => a.retakePct - b.retakePct);
  let unitComment = '';
  if (jumpedUnits.length > 0) {
    const jTxt = jumpedUnits.slice(0, 2).map(u => `${u.unitNo} ${u.unitName}(${u.origPct}%→${u.retakePct}%, +${u.pctDelta}%p)`).join('과 ');
    unitComment += `${jTxt}에서 성취도가 크게 향상되었습니다. 이는 1차 시험 당시 개념 부족이 아니라 계산 실수나 조건 확인 미흡으로 감점되었던 문항들을 재시험에서 정확히 잡아낸 결과입니다. `;
  } else {
    unitComment += `전 단원에 걸쳐 1차 대비 풀이의 안정성이 한층 높아졌으며, 1차 오답 중 ${cmp.fixedNums.length}문항을 성공적으로 해결했습니다. `;
  }
  if (stillWeakUnits.length > 0) {
    const wTxt = stillWeakUnits.slice(0, 2).map(u => `${u.unitNo} ${u.unitName}(재시험 ${u.retakePct}%)`).join(', ');
    unitComment += `반면 ${wTxt}에서는 두 차례 모두 오답이 반복되어 해당 단원의 핵심 원리와 대표 유형을 다시 정리할 필요가 있습니다.`;
  } else {
    unitComment += `재시험 기준 전 단원이 70% 이상의 안정권에 도달하여 다음 학기 진도를 탄탄하게 이어갈 준비가 잘 되어 있습니다.`;
  }

  const repeatedStr = formatCompactQuestionNumbers(cmp.repeatedNums);
  const planIntro = `1차와 재시험 비교를 통해 '${name} 학생이 실수만 줄여도 충분히 해결하는 영역'과 '개념 재정리가 꼭 필요한 영역'이 명확히 구분되었습니다. 다음 학기에는 아래 3단계 전략으로 지도하겠습니다.`;
  const planBullet1Title = cmp.repeatedNums.length > 0
    ? `공통 오답(${cmp.repeatedNums.length}문항) 집중 보완`
    : `${retakeAnalysis.weakestUnit.unitName} 고난도 유형 강화`;
  const planBullet1Body = cmp.repeatedNums.length > 0
    ? `1차와 재시험에서 반복된 공통 오답(${repeatedStr}번, ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName} 중심)을 유사 변형 문제와 함께 완전히 내 것으로 만들겠습니다.`
    : `공통 오답이 거의 없을 만큼 기초가 탄탄하므로 ${retakeAnalysis.weakestUnit.unitNo} ${retakeAnalysis.weakestUnit.unitName}의 응용·심화 문항으로 사고력을 확장하겠습니다.`;
  const planBullet2Title = `단순 연산·문제 조건 실수 제로 루틴`;
  const planBullet2Body = `재시험에서 바로잡은 ${cmp.fixedNums.length}문항처럼 아까운 실수를 줄이기 위해, 문제에서 '구하는 값(합/차·단위·조건)'에 동그라미 표시 후 답안 작성 직전 1회 검산하는 습관을 체화하겠습니다.`;
  const planBullet3Title = `${examMeta.nextTermTitle} 학습 로드맵`;
  const planBullet3Body = (retakeRec.nextPlan || origRec.nextPlan || '').trim()
    ? (retakeRec.nextPlan || origRec.nextPlan).trim()
    : `새 학기 정규 진도와 유형서를 병행하여 단원별 편차를 줄이고, ${retakeAnalysis.gradeInfo.nextTarget}을 첫 시험부터 안정적으로 달성할 수 있도록 세심하게 지도하겠습니다.`;

  const cheerComment = (retakeRec.teacherMemo || origRec.teacherMemo || '').trim();

  return {
    retakeNotice,
    focusAreaTitle: `${retakeAnalysis.weakestUnit.unitNo}·${retakeAnalysis.weakestDiff.diff}`,
    focusAreaSub: retakeAnalysis.weakestUnit.unitName ? retakeAnalysis.weakestUnit.unitName.slice(0, 8) : '핵심 개념',
    overallComment,
    unitComment: unitComment.trim(),
    planIntro,
    planBullet1Title,
    planBullet1Body,
    planBullet2Title,
    planBullet2Body,
    planBullet3Title,
    planBullet3Body,
    cheerComment
  };
};

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildReportPageHtml = (record, analysis, comments, examMeta) => {
  const cleanName = (record.studentName || '').replace(/\(.*?\)/g, '').trim();
  const classTag = record.className ? `${record.className} · 총 ${analysis.totalQ}문항` : `총 ${analysis.totalQ}문항`;
  const subHeader = `${record.course} / ${examMeta.title} (${classTag})`;
  const dateLabel = formatExamDateKo(record.examDate);
  const diffStr = analysis.diffFromAvg > 0 ? `+${analysis.diffFromAvg}점` : `${analysis.diffFromAvg}점`;
  const gradeRows = [
    { code: 'S등급', range: '90점 이상', wrong: '오답 6개 이하', activeBg: '#eff6ff', activeTxt: '#1d4ed8' },
    { code: 'A등급', range: '75~89.9점', wrong: '오답 7~15개', activeBg: '#eff6ff', activeTxt: '#1d4ed8' },
    { code: 'B등급', range: '60~74.9점', wrong: '오답 16~24개', activeBg: '#fef9e7', activeTxt: '#b45309' },
    { code: 'C등급', range: '59.9점 이하', wrong: '오답 25개 이상', activeBg: '#fdf2f4', activeTxt: '#c92a49' }
  ];

  const footerLeft = `${examMeta.academyFullName} | 본 보고서는 ${examMeta.shortTitle}(${examMeta.durationMin}분 · ${analysis.totalQ}문항 · 난이도 ${examMeta.diffRatioLabel}) 결과를 바탕으로 작성되었습니다.`;
  const gInfo = analysis.gradeInfo;
  const focusLabel = comments.focusAreaSub
    ? `${comments.focusAreaTitle} (${comments.focusAreaSub})`
    : comments.focusAreaTitle;

  return `
  <section class="report-page">
    <div class="rp-header">
      <div>
        <div class="rp-title"><span class="rp-title-name">${escapeHtml(cleanName)}</span><span class="rp-title-sep"></span><span class="rp-title-sub">종합분석</span></div>
        <div class="rp-sub">${escapeHtml(subHeader)}</div>
      </div>
      <div class="rp-header-right">
        <div class="rp-academy">${escapeHtml(examMeta.academyTitle)}</div>
        <div class="rp-meta">응시일 ${escapeHtml(dateLabel)}</div>
        <div class="rp-meta">${examMeta.durationMin}분 · 난이도 ${escapeHtml(examMeta.diffRatioLabel)}</div>
      </div>
    </div>

    <div class="rp-sec-title"><span class="rp-gt">&gt;</span> 점수 요약</div>
    <div class="rp-summary-card">
      <div class="rp-ring-col">
        <div class="rp-score-ring" style="border-color:${gInfo.ring};">
          <div class="rp-ring-num" style="color:${gInfo.color};">${analysis.score.toFixed(1)}</div>
          <div class="rp-ring-lbl">환산점수</div>
        </div>
      </div>
      <div class="rp-metrics-col">
        <div class="rp-metrics-row rp-metrics-top">
          <div class="rp-m-item">
            <div class="rp-m-lbl">문항 수</div>
            <div class="rp-m-val">${analysis.totalQ}문항</div>
          </div>
          <div class="rp-m-item">
            <div class="rp-m-lbl">정답 수</div>
            <div class="rp-m-val">${analysis.correctCount}문항</div>
          </div>
          <div class="rp-m-item">
            <div class="rp-m-lbl">오답 수</div>
            <div class="rp-m-val">${analysis.wrongCount}문항</div>
          </div>
          <div class="rp-m-item">
            <div class="rp-m-lbl">성취 등급</div>
            <div class="rp-m-val" style="color:${gInfo.color};">${escapeHtml(gInfo.code)}</div>
          </div>
        </div>
        <div class="rp-metrics-row rp-metrics-bottom">
          <div class="rp-m-item">
            <div class="rp-m-lbl">학년 평균 대비</div>
            <div class="rp-m-val">${escapeHtml(diffStr)}</div>
          </div>
          <div class="rp-m-item">
            <div class="rp-m-lbl">난이도 비율</div>
            <div class="rp-m-val">${escapeHtml(examMeta.diffRatioLabel)}</div>
          </div>
          <div class="rp-m-item rp-m-focus">
            <div class="rp-m-lbl">집중 성장 영역</div>
            <div class="rp-m-val rp-m-val-focus">${escapeHtml(focusLabel)}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="rp-grade-bar">
      <div class="rp-grade-bar-head">성취 등급 기준</div>
      ${gradeRows.map(gr => {
        const isAct = gr.code === gInfo.code;
        return `
        <div class="rp-grade-bar-cell" style="${isAct ? `background:${gr.activeBg};color:${gr.activeTxt};` : ''}">
          <div class="rp-grade-line1"><strong style="${isAct ? `color:${gr.activeTxt};` : ''}">${escapeHtml(gr.code)}</strong> ${escapeHtml(gr.range)}</div>
          <div class="rp-grade-line2">(${escapeHtml(gr.wrong)})</div>
        </div>
      `;
      }).join('')}
    </div>

    <div class="rp-comment-box">
      <div class="rp-comment-head">코멘트 (전체 총평)</div>
      <div class="rp-comment-body">${escapeHtml(comments.overallComment)}</div>
    </div>

    <div class="rp-sec-row">
      <div class="rp-sec-title" style="margin:0;"><span class="rp-gt">&gt;</span> 단원별 성취도 분석</div>
      <div class="rp-legend">
        <span><i class="rp-sq" style="background:#3b82f6"></i>안정적 (70%+)</span>
        <span><i class="rp-sq" style="background:#e89c1e"></i>주의 (40~69%)</span>
        <span><i class="rp-sq" style="background:#c92a49"></i>집중관리 (39% 이하)</span>
      </div>
    </div>

    <table class="rp-unit-table">
      <thead>
        <tr>
          <th style="width:9%">단원</th>
          <th style="width:27%">단원명</th>
          <th style="width:8%">출제</th>
          <th style="width:8%">득점</th>
          <th style="width:9%">정답률</th>
          <th style="width:27%">성취도 그래프</th>
          <th style="width:12%">수준</th>
        </tr>
      </thead>
      <tbody>
        ${analysis.units.map((u, idx) => `
          <tr style="${idx % 2 === 1 ? 'background:#f8fafc;' : ''}">
            <td class="c b">${escapeHtml(u.unitNo)}</td>
            <td class="l">${escapeHtml(u.unitName)}</td>
            <td class="c">${u.total}</td>
            <td class="c">${u.correct}</td>
            <td class="c b">${u.pct}%</td>
            <td class="bar-cell">
              <div class="rp-bar-track">
                <div class="rp-bar-fill" style="width:${u.pct}%;background:${u.level.grad};"></div>
              </div>
            </td>
            <td class="c">
              <span class="rp-level-pill" style="background:${u.level.pillBg};color:${u.level.pillText};">${escapeHtml(u.level.label)}</span>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="rp-comment-box">
      <div class="rp-comment-head">코멘트 (단원·역량별 분석)</div>
      <div class="rp-comment-body">${escapeHtml(comments.unitComment)}</div>
    </div>

    <div class="rp-sec-title"><span class="rp-gt">&gt;</span> 난이도별 정답률</div>
    <div class="rp-diff-grid">
      ${analysis.diffs.map(d => {
        const dt = getDiffTheme(d.diff);
        return `
        <div class="rp-diff-card" style="border-top:3.5px solid ${dt.accent};">
          <div class="rp-diff-lbl">${escapeHtml(d.diff)} (${d.total}문항)</div>
          <div class="rp-diff-pct" style="color:${dt.pct};">${d.pct.toFixed(1)}%</div>
          <div class="rp-diff-sub">${d.correct}문항 정답</div>
        </div>
      `;
      }).join('')}
    </div>
    <div class="rp-footnote">※ 문항 수는 전체 ${analysis.totalQ}문항 기준, %는 학생 정답률입니다.</div>

    <div class="rp-footer">
      <span>${escapeHtml(footerLeft)}</span>
      <span class="rp-page-num">1 / 2</span>
    </div>
  </section>

  <section class="report-page">
    <div class="rp-header">
      <div>
        <div class="rp-title"><span class="rp-title-name">${escapeHtml(cleanName)}</span><span class="rp-title-sep"></span><span class="rp-title-sub">종합분석</span></div>
        <div class="rp-sub">${escapeHtml(subHeader)}</div>
      </div>
      <div class="rp-header-right">
        <div class="rp-academy">${escapeHtml(examMeta.academyTitle)}</div>
        <div class="rp-meta">응시일 ${escapeHtml(dateLabel)}</div>
      </div>
    </div>

    <div class="rp-sec-title"><span class="rp-gt">&gt;</span> 취약유형 분석과 ${escapeHtml(examMeta.nextTermTitle)} 학습 대책</div>
    <div class="rp-plan-box">
      <p class="rp-plan-intro">${escapeHtml(comments.planIntro)}</p>
      <ul class="rp-plan-list">
        <li><strong>${escapeHtml(comments.planBullet1Title)}:</strong> ${escapeHtml(comments.planBullet1Body)}</li>
        <li><strong>${escapeHtml(comments.planBullet2Title)}:</strong> ${escapeHtml(comments.planBullet2Body)}</li>
        <li><strong>${escapeHtml(comments.planBullet3Title)}:</strong> ${escapeHtml(comments.planBullet3Body)}</li>
      </ul>
    </div>

    ${(comments.cheerComment || '').trim() ? `
    <div class="rp-cheer-box">
      <div class="rp-comment-head">담당교사 응원 코멘트</div>
      <div class="rp-comment-body">${escapeHtml(comments.cheerComment.trim())}</div>
    </div>` : ''}

    <div class="rp-footer">
      <span>${escapeHtml(footerLeft)}</span>
      <span class="rp-page-num">2 / 2</span>
    </div>
  </section>
  `;
};

const REPORT_CORE_STYLES = `
  .report-page {
    box-sizing: border-box;
    background: #ffffff; color: #0f172a;
    font-family: 'Noto Serif KR', 'Batang', serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
    display: flex; flex-direction: column;
    position: relative;
  }
  .report-page *, .report-page *::before, .report-page *::after { box-sizing: border-box; }
  .rp-header {
    display: flex; justify-content: space-between; align-items: flex-end;
    padding-bottom: 10px; margin-bottom: 12px;
    border-bottom: 2px solid #2b4570;
  }
  .rp-title { display: flex; align-items: center; line-height: 1.1; }
  .rp-title-name { font-family: 'Noto Serif KR', serif; font-size: 19pt; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; line-height: 1.1; }
  .rp-title-sep { display: inline-block; width: 1.5px; height: 17px; background: #cbd5e1; margin: 0 10px; flex-shrink: 0; }
  .rp-title-sub { font-family: 'Noto Sans KR', sans-serif; font-size: 12.5pt; font-weight: 700; color: #334155; line-height: 1.1; }
  .rp-sub { font-family: 'Noto Sans KR', sans-serif; font-size: 8.4pt; color: #64748b; margin-top: 6px; font-weight: 500; line-height: 1.3; }
  .rp-header-right { text-align: right; }
  .rp-academy { font-family: 'Noto Serif KR', serif; font-size: 11pt; font-weight: 900; color: #1b2f52; line-height: 1.2; }
  .rp-meta { font-family: 'Noto Sans KR', sans-serif; font-size: 7.9pt; color: #64748b; margin-top: 2px; line-height: 1.25; }

  .rp-sec-title {
    font-family: 'Noto Serif KR', serif; font-size: 10.6pt; font-weight: 700; color: #1e293b;
    margin: 10px 0 7px 0; display: flex; align-items: center; gap: 5px; line-height: 1.2;
  }
  .rp-gt { color: #3b82f6; font-family: 'Noto Sans KR', sans-serif; font-weight: 800; line-height: 1; }
  .rp-sec-row { display: flex; justify-content: space-between; align-items: center; margin: 11px 0 6px 0; gap: 8px; }
  .rp-legend { font-family: 'Noto Sans KR', sans-serif; font-size: 7.5pt; color: #64748b; display: flex; gap: 11px; align-items: center; }
  .rp-legend span { display: inline-flex; align-items: center; gap: 4px; line-height: 1.1; }
  .rp-sq { display: inline-block; width: 7px; height: 7px; border-radius: 2px; flex-shrink: 0; }

  /* 점수 요약 (좌측 원형 링 + 우측 깔끔한 메트릭) */
  .rp-summary-card {
    display: grid; grid-template-columns: 124px 1fr; align-items: center;
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;
    padding: 12px 16px; margin-bottom: 8px; gap: 14px;
  }
  .rp-ring-col { display: flex; justify-content: center; align-items: center; }
  .rp-score-ring {
    width: 86px; height: 86px; border-radius: 50%;
    border: 5px solid #3b82f6; background: #ffffff;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding-bottom: 3px;
  }
  .rp-ring-num { font-family: 'Noto Sans KR', sans-serif; font-size: 16.5pt; font-weight: 800; line-height: 1.05; letter-spacing: -0.5px; }
  .rp-ring-lbl { font-family: 'Noto Sans KR', sans-serif; font-size: 7pt; color: #64748b; font-weight: 600; margin-top: 3px; line-height: 1; }

  .rp-metrics-col { display: flex; flex-direction: column; gap: 9px; }
  .rp-metrics-row { display: grid; text-align: center; align-items: center; }
  .rp-metrics-top { grid-template-columns: repeat(4, 1fr); padding-bottom: 9px; border-bottom: 1px solid #f1f5f9; }
  .rp-metrics-bottom { grid-template-columns: 1fr 1fr 2fr; }
  .rp-m-item { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0 4px; }
  .rp-m-lbl { font-family: 'Noto Sans KR', sans-serif; font-size: 7.3pt; color: #94a3b8; font-weight: 500; margin-bottom: 3px; line-height: 1.1; }
  .rp-m-val { font-family: 'Noto Sans KR', sans-serif; font-size: 11.2pt; font-weight: 800; color: #1e293b; line-height: 1.2; white-space: nowrap; }
  .rp-m-val-focus { color: #c92a49; font-size: 10.4pt; white-space: normal; word-break: keep-all; }

  /* 가로형 성취 등급 기준 스트립 */
  .rp-grade-bar {
    display: grid; grid-template-columns: 94px repeat(4, 1fr);
    border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;
    margin-bottom: 10px; font-family: 'Noto Sans KR', sans-serif; color: #475569;
  }
  .rp-grade-bar-head {
    background: #eef2f7; color: #1e3357; font-size: 7.6pt; font-weight: 700;
    display: flex; align-items: center; justify-content: center; padding: 7px 6px;
    border-right: 1px solid #e2e8f0; line-height: 1.2;
  }
  .rp-grade-bar-cell {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 6px 5px; text-align: center; background: #ffffff;
    border-right: 1px solid #f1f5f9; gap: 2px;
  }
  .rp-grade-bar-cell:last-child { border-right: none; }
  .rp-grade-line1 { font-size: 7.3pt; line-height: 1.2; white-space: nowrap; }
  .rp-grade-line1 strong { color: #1e293b; font-weight: 800; }
  .rp-grade-line2 { font-size: 6.8pt; color: #64748b; line-height: 1.15; white-space: nowrap; }

  /* 절제된 뉴트럴 코멘트 박스 */
  .rp-comment-box {
    background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 7px;
    padding: 10px 14px; margin-bottom: 10px;
  }
  .rp-comment-head { font-family: 'Noto Sans KR', sans-serif; font-size: 8.5pt; font-weight: 700; color: #1e293b; margin-bottom: 4px; line-height: 1.25; }
  .rp-comment-body { font-family: 'Noto Serif KR', serif; font-size: 8.8pt; line-height: 1.66; color: #334155; word-break: keep-all; white-space: pre-wrap; }

  /* 단원별 성취도 표 */
  .rp-unit-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: 'Noto Sans KR', sans-serif; font-size: 8.3pt; }
  .rp-unit-table th {
    background: #1f365c; color: #ffffff; font-weight: 700;
    padding: 6px 6px 8px 6px; text-align: center; vertical-align: middle; border: none; line-height: 1.2;
  }
  .rp-unit-table td {
    padding: 6.5px 8px; border-bottom: 1px solid #edf2f7; color: #334155;
    vertical-align: middle; line-height: 1.25;
  }
  .rp-unit-table td.c { text-align: center; }
  .rp-unit-table td.l { text-align: left; }
  .rp-unit-table td.b { font-weight: 700; color: #1e293b; }
  .rp-unit-table td.bar-cell { padding: 6.5px 10px; vertical-align: middle; }
  .rp-bar-track { width: 100%; height: 7.5px; background: #e8edf3; border-radius: 999px; overflow: hidden; }
  .rp-bar-fill { height: 100%; border-radius: 999px; }
  .rp-level-pill {
    display: inline-flex; align-items: center; justify-content: center;
    height: 20px; padding: 0 9px 1.5px 9px; border-radius: 4px;
    font-size: 7.3pt; font-weight: 700; line-height: 1; white-space: nowrap;
  }

  /* 난이도별 정답률 (깔끔한 흰색 카드 + 상단 컬러 라인 + 컬러 숫자 · 기본/실력/심화 3단계) */
  .rp-diff-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 11px; margin-bottom: 7px; }
  .rp-diff-card {
    background: #ffffff; border: 1px solid #e2e8f0; border-top: 3.5px solid #3b82f6;
    border-radius: 6px; padding: 11px 8px; text-align: center;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
  }
  .rp-diff-lbl { font-family: 'Noto Sans KR', sans-serif; font-size: 8.3pt; font-weight: 700; color: #334155; line-height: 1.2; }
  .rp-diff-pct { font-family: 'Noto Sans KR', sans-serif; font-size: 14.8pt; font-weight: 800; color: #1e293b; margin: 5px 0 4px 0; line-height: 1.1; }
  .rp-diff-sub { font-family: 'Noto Sans KR', sans-serif; font-size: 7.5pt; color: #64748b; line-height: 1.2; }
  .rp-footnote { font-family: 'Noto Sans KR', sans-serif; font-size: 7.3pt; color: #94a3b8; text-align: right; margin-top: 1px; }

  /* 2페이지 학습 대책 & 응원 코멘트 (절제된 뉴트럴 톤) */
  .rp-plan-box {
    background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 7px;
    padding: 15px 18px; margin-bottom: 14px;
  }
  .rp-plan-intro { font-family: 'Noto Serif KR', serif; font-size: 9.1pt; line-height: 1.72; color: #334155; margin: 0 0 11px 0; word-break: keep-all; }
  .rp-plan-list { margin: 0; padding-left: 16px; font-family: 'Noto Serif KR', serif; font-size: 9pt; line-height: 1.74; color: #334155; }
  .rp-plan-list li { margin-bottom: 8px; word-break: keep-all; }
  .rp-plan-list li strong { font-weight: 700; color: #0f172a; }

  .rp-cheer-box {
    background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #2b4570;
    border-radius: 6px; padding: 14px 16px; margin-bottom: 16px;
  }

  .rp-footer {
    margin-top: auto; padding-top: 7px; border-top: 1px solid #e2e8f0;
    display: flex; justify-content: space-between; align-items: center;
    font-family: 'Noto Sans KR', sans-serif; font-size: 7.4pt; color: #94a3b8; line-height: 1.2;
  }
  .rp-page-num { font-weight: 700; color: #475569; }

  /* ===== 1차 · 재시험 비교 보고서 전용 스타일 (절제된 컬러감) ===== */
  .rp-cmp-badge {
    display: inline-flex; align-items: center; justify-content: center;
    height: 22px; margin-left: 9px; padding: 0 9px 1.5px 9px; border-radius: 4px;
    background: #eef2f7; color: #1f365c; border: 1px solid #cbd5e1;
    font-family: 'Noto Sans KR', sans-serif; font-size: 7.8pt; font-weight: 700; line-height: 1; letter-spacing: 0;
  }
  .rp-retake-notice {
    background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #2b4570;
    border-radius: 6px; padding: 8px 12px; margin-bottom: 10px;
    font-family: 'Noto Sans KR', sans-serif; font-size: 7.9pt; line-height: 1.56; color: #475569; word-break: keep-all;
  }
  .rp-retake-notice strong { color: #1e3357; }
  .rp-cmp-hero {
    display: grid; grid-template-columns: 1fr 0.92fr 1.08fr; gap: 9px; margin-bottom: 8px; align-items: stretch;
  }
  .rp-cmp-card {
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;
    padding: 10px 11px; text-align: center;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
  }
  .rp-cmp-card-delta { background: #f8fafc; }
  .rp-cmp-lbl { font-family: 'Noto Sans KR', sans-serif; font-size: 7.5pt; font-weight: 600; color: #64748b; line-height: 1.2; }
  .rp-cmp-score { font-family: 'Noto Sans KR', sans-serif; font-size: 17.5pt; font-weight: 800; line-height: 1.1; margin: 4px 0 3px 0; }
  .rp-cmp-sub { font-family: 'Noto Sans KR', sans-serif; font-size: 7.3pt; color: #64748b; line-height: 1.25; }
  .rp-cmp-pill {
    display: inline-flex; align-items: center; justify-content: center;
    height: 20px; margin-top: 4px; padding: 0 9px 1.5px 9px; border-radius: 4px;
    font-family: 'Noto Sans KR', sans-serif; font-size: 7.2pt; font-weight: 700; line-height: 1;
  }
  .rp-cmp-wrong-row {
    display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 9px;
  }
  .rp-cmp-wrong-box {
    background: #f8fafc; border: 1px solid #e2e8f0;
    border-radius: 6px; padding: 7px 11px; font-family: 'Noto Sans KR', sans-serif; font-size: 7.6pt; line-height: 1.5; color: #334155;
  }
  .rp-cmp-wrong-fixed { border-left: 3px solid #3b82f6; }
  .rp-cmp-wrong-repeat { border-left: 3px solid #c92a49; }
  .rp-dual-bar-wrap { display: flex; flex-direction: column; gap: 4px; }
  .rp-dual-bar-row { display: flex; align-items: center; gap: 6px; }
  .rp-dual-tag { font-size: 6.8pt; font-weight: 700; color: #94a3b8; width: 18px; text-align: right; flex-shrink: 0; line-height: 1; }
  .rp-dual-track { flex: 1; height: 6.5px; background: #e8edf3; border-radius: 999px; overflow: hidden; }
  .rp-dual-fill { height: 100%; border-radius: 999px; }
`;

const buildCompareReportPageHtml = (origRec, origAnalysis, retakeRec, retakeAnalysis, cmp, comments, examMeta) => {
  const { baseName } = parseRetakeName(origRec.studentName || retakeRec.studentName);
  const cleanName = baseName.replace(/\(.*?\)/g, '').trim();
  const classTag = (retakeRec.className || origRec.className)
    ? `${retakeRec.className || origRec.className} · 총 ${retakeAnalysis.totalQ}문항`
    : `총 ${retakeAnalysis.totalQ}문항`;
  const subHeader = `${retakeRec.course || origRec.course} / ${examMeta.title} (${classTag})`;
  const origDateLabel = formatExamDateKo(origRec.examDate);
  const retakeDateLabel = formatExamDateKo(retakeRec.examDate);
  const footerLeft = `${examMeta.academyFullName} | 본 보고서는 ${examMeta.shortTitle} 1차·재시험 비교 결과를 바탕으로 작성되었습니다.`;

  const deltaSign = cmp.scoreDelta > 0 ? `+${cmp.scoreDelta.toFixed(1)}점` : `${cmp.scoreDelta.toFixed(1)}점`;
  const deltaColor = cmp.scoreDelta > 0 ? '#2563eb' : cmp.scoreDelta < 0 ? '#c92a49' : '#475569';
  const gradeTransition = origAnalysis.gradeInfo.code !== retakeAnalysis.gradeInfo.code
    ? `${origAnalysis.gradeInfo.code} → ${retakeAnalysis.gradeInfo.code}`
    : `${retakeAnalysis.gradeInfo.code} 유지`;
  const avgDiffStr = retakeAnalysis.diffFromAvg > 0 ? `+${retakeAnalysis.diffFromAvg}점` : `${retakeAnalysis.diffFromAvg}점`;
  const fixedStr = cmp.fixedNums.length > 0 ? `${formatCompactQuestionNumbers(cmp.fixedNums)}번` : '없음';
  const repeatedStr = cmp.repeatedNums.length > 0 ? `${formatCompactQuestionNumbers(cmp.repeatedNums)}번` : '없음 (전 문항 보완 완료)';

  return `
  <section class="report-page">
    <div class="rp-header">
      <div>
        <div class="rp-title"><span class="rp-title-name">${escapeHtml(cleanName)}</span><span class="rp-title-sep"></span><span class="rp-title-sub">종합분석</span><span class="rp-cmp-badge">1차 · 재시험 비교</span></div>
        <div class="rp-sub">${escapeHtml(subHeader)}</div>
      </div>
      <div class="rp-header-right">
        <div class="rp-academy">${escapeHtml(examMeta.academyTitle)}</div>
        <div class="rp-meta">1차 ${escapeHtml(origDateLabel)}</div>
        <div class="rp-meta">재시험 ${escapeHtml(retakeDateLabel)}</div>
      </div>
    </div>

    <div class="rp-retake-notice">
      <strong>※ 재시험 진행 안내:</strong> ${escapeHtml(comments.retakeNotice)}
    </div>

    <div class="rp-sec-title" style="margin-top:6px;"><span class="rp-gt">&gt;</span> 1차 · 재시험 점수 비교 요약</div>
    <div class="rp-cmp-hero">
      <div class="rp-cmp-card">
        <div class="rp-cmp-lbl">1차 평가 결과</div>
        <div class="rp-cmp-score" style="color:#475569;">${origAnalysis.score.toFixed(1)}<span style="font-size:10pt;font-weight:700;">점</span></div>
        <div class="rp-cmp-sub">정답 ${origAnalysis.correctCount} / 오답 ${origAnalysis.wrongCount}</div>
        <span class="rp-cmp-pill" style="background:#f1f5f9;color:#475569;">${escapeHtml(origAnalysis.gradeInfo.code)} · ${escapeHtml(origAnalysis.gradeInfo.sub)}</span>
      </div>
      <div class="rp-cmp-card rp-cmp-card-delta">
        <div class="rp-cmp-lbl">1차 → 재시험 변화</div>
        <div class="rp-cmp-score" style="color:${deltaColor};">${escapeHtml(deltaSign)}</div>
        <div class="rp-cmp-sub">${cmp.correctDelta >= 0 ? `정답 +${cmp.correctDelta}문항 (오답 ${Math.abs(cmp.wrongDelta)}개 감소)` : `정답 ${cmp.correctDelta}문항`}</div>
        <span class="rp-cmp-pill" style="background:#eff6ff;color:#2563eb;">${escapeHtml(gradeTransition)}</span>
      </div>
      <div class="rp-cmp-card" style="border-top:3.5px solid ${retakeAnalysis.gradeInfo.ring};">
        <div class="rp-cmp-lbl">재시험 최종 결과</div>
        <div class="rp-cmp-score" style="color:${retakeAnalysis.gradeInfo.color};">${retakeAnalysis.score.toFixed(1)}<span style="font-size:10pt;font-weight:700;">점</span></div>
        <div class="rp-cmp-sub">정답 ${retakeAnalysis.correctCount} / 오답 ${retakeAnalysis.wrongCount} (학년평균 ${escapeHtml(avgDiffStr)})</div>
        <span class="rp-cmp-pill" style="background:${retakeAnalysis.gradeInfo.bg};color:${retakeAnalysis.gradeInfo.color};">${escapeHtml(retakeAnalysis.gradeInfo.code)} · ${escapeHtml(retakeAnalysis.gradeInfo.sub)}</span>
      </div>
    </div>

    <div class="rp-cmp-wrong-row">
      <div class="rp-cmp-wrong-box rp-cmp-wrong-fixed">
        <strong style="color:#2563eb;">재시험에서 바로잡은 문항 (${cmp.fixedNums.length}문항)</strong><br/>
        <span>${escapeHtml(fixedStr)}</span>
      </div>
      <div class="rp-cmp-wrong-box rp-cmp-wrong-repeat">
        <strong style="color:#c92a49;">1차·재시험 공통 오답 (${cmp.repeatedNums.length}문항 · 집중 보완)</strong><br/>
        <span>${escapeHtml(repeatedStr)}</span>
      </div>
    </div>

    <div class="rp-comment-box">
      <div class="rp-comment-head">코멘트 (1차 · 재시험 종합 총평)</div>
      <div class="rp-comment-body">${escapeHtml(comments.overallComment)}</div>
    </div>

    <div class="rp-sec-row" style="margin:9px 0 5px 0;">
      <div class="rp-sec-title" style="margin:0;"><span class="rp-gt">&gt;</span> 단원별 성취도 비교 (1차 vs 재시험)</div>
      <div class="rp-legend">
        <span><i class="rp-sq" style="background:#94a3b8"></i>1차</span>
        <span><i class="rp-sq" style="background:#3b82f6"></i>안정적 (70%+)</span>
        <span><i class="rp-sq" style="background:#e89c1e"></i>주의 (40~69%)</span>
        <span><i class="rp-sq" style="background:#c92a49"></i>집중관리 (39% 이하)</span>
      </div>
    </div>

    <table class="rp-unit-table" style="margin-bottom:9px;">
      <thead>
        <tr>
          <th style="width:8%">단원</th>
          <th style="width:24%">단원명</th>
          <th style="width:8%">1차</th>
          <th style="width:9%">재시험</th>
          <th style="width:10%">변화</th>
          <th style="width:29%">성취도 비교 그래프</th>
          <th style="width:12%">최종 수준</th>
        </tr>
      </thead>
      <tbody>
        ${cmp.unitDiffs.map((u, idx) => {
          const dTxt = u.pctDelta > 0 ? `+${u.pctDelta}%p` : u.pctDelta < 0 ? `${u.pctDelta}%p` : '유지';
          const dClr = u.pctDelta > 0 ? '#2563eb' : u.pctDelta < 0 ? '#c92a49' : '#64748b';
          return `
          <tr style="${idx % 2 === 1 ? 'background:#f8fafc;' : ''}">
            <td class="c b">${escapeHtml(u.unitNo)}</td>
            <td class="l">${escapeHtml(u.unitName)}</td>
            <td class="c" style="color:#94a3b8;">${u.origPct}%</td>
            <td class="c b">${u.retakePct}%</td>
            <td class="c b" style="color:${dClr};">${escapeHtml(dTxt)}</td>
            <td class="bar-cell" style="padding:4.5px 9px;">
              <div class="rp-dual-bar-wrap">
                <div class="rp-dual-bar-row">
                  <span class="rp-dual-tag">1차</span>
                  <div class="rp-dual-track"><div class="rp-dual-fill" style="width:${u.origPct}%;background:#94a3b8;"></div></div>
                </div>
                <div class="rp-dual-bar-row">
                  <span class="rp-dual-tag" style="color:#1e3357;">재</span>
                  <div class="rp-dual-track"><div class="rp-dual-fill" style="width:${u.retakePct}%;background:${u.level.grad};"></div></div>
                </div>
              </div>
            </td>
            <td class="c">
              <span class="rp-level-pill" style="background:${u.level.pillBg};color:${u.level.pillText};">${escapeHtml(u.level.label)}</span>
            </td>
          </tr>
        `;
        }).join('')}
      </tbody>
    </table>

    <div class="rp-sec-title" style="margin:6px 0 6px 0;"><span class="rp-gt">&gt;</span> 난이도별 정답률 비교 (1차 → 재시험)</div>
    <div class="rp-diff-grid" style="margin-bottom:5px;">
      ${cmp.diffDiffs.map(d => {
        const dt = getDiffTheme(d.diff);
        const dpTxt = d.pctDelta > 0 ? `+${d.pctDelta.toFixed(1)}%p` : d.pctDelta < 0 ? `${d.pctDelta.toFixed(1)}%p` : '유지';
        const dpClr = d.pctDelta > 0 ? '#2563eb' : d.pctDelta < 0 ? '#c92a49' : '#64748b';
        return `
        <div class="rp-diff-card" style="border-top:3.5px solid ${dt.accent};padding:8px 8px;">
          <div class="rp-diff-lbl">${escapeHtml(d.diff)} (${d.total}문항)</div>
          <div class="rp-diff-pct" style="color:${dt.pct};font-size:13.8pt;">${d.retakePct.toFixed(1)}%</div>
          <div class="rp-diff-sub">1차 ${d.origPct.toFixed(1)}% → <strong style="color:${dpClr};">${escapeHtml(dpTxt)}</strong></div>
        </div>
      `;
      }).join('')}
    </div>
    <div class="rp-footnote">※ 문항 수는 전체 ${retakeAnalysis.totalQ}문항 기준, %는 학생 정답률입니다.</div>

    <div class="rp-footer">
      <span>${escapeHtml(footerLeft)}</span>
      <span class="rp-page-num">1 / 2</span>
    </div>
  </section>

  <section class="report-page">
    <div class="rp-header">
      <div>
        <div class="rp-title"><span class="rp-title-name">${escapeHtml(cleanName)}</span><span class="rp-title-sep"></span><span class="rp-title-sub">종합분석</span><span class="rp-cmp-badge">1차 · 재시험 비교</span></div>
        <div class="rp-sub">${escapeHtml(subHeader)}</div>
      </div>
      <div class="rp-header-right">
        <div class="rp-academy">${escapeHtml(examMeta.academyTitle)}</div>
        <div class="rp-meta">1차 ${escapeHtml(origDateLabel)} · 재시험 ${escapeHtml(retakeDateLabel)}</div>
      </div>
    </div>

    <div class="rp-sec-title"><span class="rp-gt">&gt;</span> 1차 · 재시험 단원 및 역량 상세 비교</div>
    <div class="rp-comment-box" style="padding:13px 16px;margin-bottom:14px;">
      <div class="rp-comment-head">코멘트 (단원·역량별 변화 분석)</div>
      <div class="rp-comment-body">${escapeHtml(comments.unitComment)}</div>
    </div>

    <div class="rp-sec-title"><span class="rp-gt">&gt;</span> 취약유형 분석과 ${escapeHtml(examMeta.nextTermTitle)} 학습 대책</div>
    <div class="rp-plan-box">
      <p class="rp-plan-intro">${escapeHtml(comments.planIntro)}</p>
      <ul class="rp-plan-list">
        <li><strong>${escapeHtml(comments.planBullet1Title)}:</strong> ${escapeHtml(comments.planBullet1Body)}</li>
        <li><strong>${escapeHtml(comments.planBullet2Title)}:</strong> ${escapeHtml(comments.planBullet2Body)}</li>
        <li><strong>${escapeHtml(comments.planBullet3Title)}:</strong> ${escapeHtml(comments.planBullet3Body)}</li>
      </ul>
    </div>

    ${(comments.cheerComment || '').trim() ? `
    <div class="rp-cheer-box">
      <div class="rp-comment-head">담당교사 응원 코멘트</div>
      <div class="rp-comment-body">${escapeHtml(comments.cheerComment.trim())}</div>
    </div>` : ''}

    <div class="rp-footer">
      <span>${escapeHtml(footerLeft)}</span>
      <span class="rp-page-num">2 / 2</span>
    </div>
  </section>
  `;
};

const REPORT_PRINT_PAGE_STYLES = `
  @page { size: A4 portrait; margin: 13mm 14mm 12mm 14mm; }
  body {
    margin: 0; padding: 0; background: #ffffff; color: #0f172a;
    font-family: 'Noto Serif KR', 'Batang', serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .report-page {
    width: 100%; min-height: 268mm;
    page-break-after: always;
  }
  .report-page:last-child { page-break-after: auto; }
  ${REPORT_CORE_STYLES}
`;

export default function ExamManagementPage({
  db,
  isDirector,
  activeStaffNames,
  allRosterStudents,
  showToast
}) {
  const [exams, setExams] = useState([DEFAULT_EXAM_META]);
  const [selectedExamId, setSelectedExamId] = useState(DEFAULT_EXAM_ID);
  const [scores, setScores] = useState([]);

  const [courseFilter, setCourseFilter] = useState('전체');
  const [teacherFilter, setTeacherFilter] = useState('전체');
  const [gradeFilter, setGradeFilter] = useState('전체');
  const [retakeOnlyFilter, setRetakeOnlyFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamNextTerm, setNewExamNextTerm] = useState('2027년 2학기');

  const [editingRecord, setEditingRecord] = useState(null);
  const [wrongInputText, setWrongInputText] = useState('');

  const [reportTarget, setReportTarget] = useState(null);
  const [reportComments, setReportComments] = useState(null);
  const [savingReport, setSavingReport] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [driveUrlInput, setDriveUrlInput] = useState('');
  const [importingDrive, setImportingDrive] = useState(false);
  const [batchDownloadModal, setBatchDownloadModal] = useState(null); // null | { kind: 'compare' | 'filtered' }
  const [exportProgress, setExportProgress] = useState(null); // null | { current, total, label, modeLabel }
  const exportCancelRef = useRef(false);

  useEffect(() => {
    if (!isDirector) return;
    const unsubExams = onSnapshot(collection(db, EXAMS_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      if (!list.some(e => e.id === DEFAULT_EXAM_ID)) {
        list.unshift(DEFAULT_EXAM_META);
      }
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setExams(list);
    }, () => {});
    const unsubScores = onSnapshot(collection(db, EXAM_SCORES_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.course || '').localeCompare(b.course || '', 'ko') || (a.studentName || '').localeCompare(b.studentName || '', 'ko'));
      setScores(list);
    }, () => {});
    return () => {
      unsubExams();
      unsubScores();
    };
  }, [db, isDirector]);

  const currentExam = useMemo(() => {
    const found = exams.find(e => e.id === selectedExamId) || DEFAULT_EXAM_META;
    let parsedBp = DEFAULT_EXAM_BLUEPRINTS;
    if (found.blueprintsJson) {
      try {
        const obj = JSON.parse(found.blueprintsJson);
        if (obj && typeof obj === 'object') parsedBp = { ...DEFAULT_EXAM_BLUEPRINTS, ...obj };
      } catch (_) {}
    }
    const rawRatio = found.diffRatioLabel;
    const normalizedRatio = (!rawRatio || rawRatio === '30:30:25:15') ? '30:55:15' : rawRatio;
    return {
      ...DEFAULT_EXAM_META,
      ...found,
      diffRatioLabel: normalizedRatio,
      blueprints: parsedBp
    };
  }, [exams, selectedExamId]);

  useEffect(() => {
    setDriveUrlInput(currentExam.driveSheetUrl || '');
  }, [selectedExamId, currentExam.driveSheetUrl]);

  const examScores = useMemo(
    () => scores.filter(s => (s.examId || DEFAULT_EXAM_ID) === selectedExamId),
    [scores, selectedExamId]
  );

  const courseAvgMap = useMemo(() => {
    const baseSums = {};
    const baseCnts = {};
    const allSums = {};
    const allCnts = {};
    examScores.forEach(rec => {
      const bp = currentExam.blueprints[rec.course] || DEFAULT_EXAM_BLUEPRINTS[rec.course] || DEFAULT_EXAM_BLUEPRINTS['초4-2'];
      const totalQ = bp.length || 60;
      const wCnt = parseWrongNumbersInput(rec.wrongNumbers, totalQ).length;
      const sc = ((totalQ - wCnt) / totalQ) * 100;
      const { isRetake } = parseRetakeName(rec.studentName);
      allSums[rec.course] = (allSums[rec.course] || 0) + sc;
      allCnts[rec.course] = (allCnts[rec.course] || 0) + 1;
      if (!isRetake) {
        baseSums[rec.course] = (baseSums[rec.course] || 0) + sc;
        baseCnts[rec.course] = (baseCnts[rec.course] || 0) + 1;
      }
    });
    const out = {};
    Object.keys(allSums).forEach(k => {
      if (baseCnts[k]) out[k] = Number((baseSums[k] / baseCnts[k]).toFixed(1));
      else out[k] = Number((allSums[k] / allCnts[k]).toFixed(1));
    });
    return out;
  }, [examScores, currentExam]);

  const enrichedScores = useMemo(() => {
    return examScores.map(rec => {
      const { isRetake, baseName } = parseRetakeName(rec.studentName);
      return {
        ...rec,
        isRetake,
        baseName,
        analysis: analyzeStudentExam(rec, currentExam.blueprints, courseAvgMap)
      };
    });
  }, [examScores, currentExam, courseAvgMap]);

  const retakePairing = useMemo(() => {
    const originalsByKey = new Map();
    const originalsByName = new Map();
    enrichedScores.forEach(rec => {
      if (!rec.isRetake) {
        originalsByKey.set(`${rec.course}__${rec.baseName}`, rec);
        if (!originalsByName.has(rec.baseName)) originalsByName.set(rec.baseName, rec);
      }
    });
    const pairById = new Map();
    const pairs = [];
    enrichedScores.forEach(rec => {
      if (!rec.isRetake) return;
      const orig = originalsByKey.get(`${rec.course}__${rec.baseName}`) || originalsByName.get(rec.baseName);
      if (!orig) return;
      const cmp = analyzeRetakeComparison(orig, orig.analysis, rec, rec.analysis);
      const pairObj = { origRec: orig, retakeRec: rec, cmp };
      pairById.set(orig.id, pairObj);
      pairById.set(rec.id, pairObj);
      pairs.push(pairObj);
    });
    return { pairById, pairs };
  }, [enrichedScores]);

  const filteredScores = useMemo(() => {
    return enrichedScores.filter(item => {
      if (courseFilter !== '전체' && item.course !== courseFilter) return false;
      if (teacherFilter !== '전체' && (item.teacher || '미지정') !== teacherFilter) return false;
      if (gradeFilter !== '전체' && item.analysis.gradeInfo.code !== gradeFilter) return false;
      if (retakeOnlyFilter && !retakePairing.pairById.has(item.id) && !item.isRetake) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${item.studentName || ''} ${item.baseName || ''} ${item.course || ''} ${item.className || ''} ${item.teacher || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedScores, courseFilter, teacherFilter, gradeFilter, retakeOnlyFilter, retakePairing, searchQuery]);

  const summaryStats = useMemo(() => {
    const uniqueMap = new Map();
    const courseUniqueSets = {};
    let retakeRecordCount = 0;

    enrichedScores.forEach(rec => {
      if (rec.isRetake) retakeRecordCount += 1;
      const uKey = `${rec.course || ''}__${rec.baseName || rec.studentName || rec.id}`;
      if (!courseUniqueSets[rec.course]) courseUniqueSets[rec.course] = new Set();
      courseUniqueSets[rec.course].add(uKey);
      const existing = uniqueMap.get(uKey);
      // Prefer original (1st-attempt) record as the primary entry for fair headcount/average; fallback to retake if only retake exists
      if (!existing || (existing.isRetake && !rec.isRetake)) {
        uniqueMap.set(uKey, rec);
      }
    });

    const uniqueList = Array.from(uniqueMap.values());
    const uniqueCount = uniqueList.length;
    const totalRecords = enrichedScores.length;
    const avg = uniqueCount > 0
      ? Number((uniqueList.reduce((s, x) => s + x.analysis.score, 0) / uniqueCount).toFixed(1))
      : 0;
    const counts = { S등급: 0, A등급: 0, B등급: 0, C등급: 0 };
    uniqueList.forEach(x => {
      counts[x.analysis.gradeInfo.code] = (counts[x.analysis.gradeInfo.code] || 0) + 1;
    });
    const courseUniqueCounts = {};
    Object.keys(courseUniqueSets).forEach(k => {
      courseUniqueCounts[k] = courseUniqueSets[k].size;
    });
    return { n: uniqueCount, totalRecords, retakeRecordCount, avg, counts, courseUniqueCounts };
  }, [enrichedScores]);

  const importExcelArrayBuffer = async (buf, extraExamMeta = null) => {
    const wb = XLSX.read(buf, { type: 'array', cellDates: false });

    // 1. Parse optional blueprint sheet 문항별_기준표_100
    let parsedBlueprints = null;
    const bpSheetName = wb.SheetNames.find(n => n.includes('문항별_기준표'));
    if (bpSheetName) {
      const bpWs = wb.Sheets[bpSheetName];
      const bpRows = XLSX.utils.sheet_to_json(bpWs, { header: 1, defval: '' });
      const courseCols = [
        { key: '초1-2', c: 1 }, { key: '초2-2', c: 4 }, { key: '초3-2', c: 7 },
        { key: '초4-2', c: 10 }, { key: '초5-2', c: 13 }, { key: '초6-2', c: 16 }
      ];
      const nextBp = {};
      courseCols.forEach(({ key, c }) => {
        const qs = [];
        for (let q = 1; q <= 60; q++) {
          const row = bpRows[2 + q];
          if (!row) continue;
          const unitNo = String(row[c] || '').trim();
          const unitName = String(row[c + 1] || '').trim();
          const diff = String(row[c + 2] || '').trim();
          if (unitNo && unitName) qs.push([q, unitNo, unitName, diff || '기본']);
        }
        if (qs.length === 60) nextBp[key] = qs;
      });
      if (Object.keys(nextBp).length > 0) parsedBlueprints = nextBp;
    }

    // 2. Parse 성적입력_취합
    const scoreSheetName = wb.SheetNames.find(n => n.includes('성적입력')) || wb.SheetNames[0];
    const ws = wb.Sheets[scoreSheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    const importedRecords = [];
    const parseDateCell = (v) => {
      if (v === null || v === undefined || v === '') return getTodayStr();
      if (typeof v === 'number' && v > 20000 && v < 80000) {
        const d = XLSX.SSF.parse_date_code(v);
        if (d && d.y && d.m && d.d) {
          return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
        }
      }
      if (v instanceof Date && !Number.isNaN(v.getTime())) {
        const adjusted = new Date(v.getTime() + 12 * 3600 * 1000);
        return adjusted.toISOString().slice(0, 10);
      }
      const s = String(v).trim();
      if (/^\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(s)) {
        const m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
        return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
      }
      return getTodayStr();
    };

    for (let r = 5; r < rows.length; r++) {
      const row = rows[r];
      if (!row) continue;
      const studentName = String(row[4] || '').trim();
      const course = String(row[2] || '').trim();
      if (!studentName || !course) continue;
      if (studentName.includes('예시')) continue;
      const teacherRaw = String(row[1] || '').trim();
      const teacher = teacherRaw === '.' ? '' : teacherRaw;
      const className = String(row[3] || '').trim();
      const examDate = parseDateCell(row[5]);
      const wrongNumbers = parseWrongNumbersInput(row[6], 60);
      const nextPlan = String(row[23] || '').trim();
      const teacherMemo = String(row[24] || '').trim();

      const safeKey = `${selectedExamId}_${course}_${studentName}`.replace(/[\/.#$\[\]\s]+/g, '_');
      importedRecords.push({
        id: safeKey,
        examId: selectedExamId,
        studentName,
        course,
        className,
        teacher,
        examDate,
        wrongNumbers,
        nextPlan,
        teacherMemo,
        updatedAt: Date.now()
      });
    }

    if (importedRecords.length === 0) {
      alert('엑셀에서 불러올 학생 성적 데이터를 찾지 못했습니다. [성적입력_취합] 시트 형식을 확인해 주세요.');
      return 0;
    }

    if (parsedBlueprints || extraExamMeta) {
      const { blueprints: _omitBp, ...cleanExamMeta } = currentExam;
      await setDoc(doc(db, EXAMS_COLLECTION, selectedExamId), {
        ...cleanExamMeta,
        ...(parsedBlueprints ? { blueprintsJson: JSON.stringify(parsedBlueprints) } : {}),
        ...(extraExamMeta || {}),
        updatedAt: Date.now()
      }, { merge: true });
    }

    for (let i = 0; i < importedRecords.length; i += 350) {
      const chunk = importedRecords.slice(i, i + 350);
      const batch = writeBatch(db);
      chunk.forEach(item => {
        batch.set(doc(db, EXAM_SCORES_COLLECTION, item.id), item, { merge: true });
      });
      await batch.commit();
    }

    return importedRecords.length;
  };

  const handleImportExcel = async (file) => {
    if (!isDirector || !file) return;
    setImportingExcel(true);
    try {
      const buf = await file.arrayBuffer();
      const cnt = await importExcelArrayBuffer(buf);
      if (cnt > 0) {
        showToast(`엑셀에서 총 ${cnt}명의 성적과 문항 기준표를 불러왔습니다!`);
      }
    } catch (err) {
      alert('엑셀 파일을 읽는 중 오류가 발생했습니다.\n' + err.message);
    } finally {
      setImportingExcel(false);
    }
  };

  const handleImportFromDriveUrl = async (e) => {
    if (e) e.preventDefault();
    const rawUrl = driveUrlInput.trim();
    if (!isDirector || !rawUrl) {
      alert('구글 드라이브 또는 구글 스프레드시트 URL을 붙여넣어 주세요.');
      return;
    }
    setImportingDrive(true);
    try {
      const resp = await fetch(`/api/fetch-gdrive-xlsx?url=${encodeURIComponent(rawUrl)}`);
      if (!resp.ok) {
        let errMsg = `HTTP ${resp.status}`;
        try {
          const data = await resp.json();
          if (data?.error) errMsg = data.error;
        } catch (_) {}
        alert(errMsg);
        return;
      }
      const buf = await resp.arrayBuffer();
      const cnt = await importExcelArrayBuffer(buf, { driveSheetUrl: rawUrl });
      if (cnt > 0) {
        showToast(`구글 드라이브에서 총 ${cnt}명의 성적을 성공적으로 불러왔습니다!`);
      }
    } catch (err) {
      alert('구글 드라이브 파일을 불러오는 중 오류가 발생했습니다.\n' + err.message);
    } finally {
      setImportingDrive(false);
    }
  };

  const handleExportExcel = () => {
    if (enrichedScores.length === 0) {
      alert('내보낼 성적 데이터가 없습니다.');
      return;
    }
    const header = [
      '연번', '담당교사', '학년', '반', '학생명', '응시일', '틀린 문항 번호',
      '정답수', '오답수', '환산점수', '성취등급', '학년평균대비',
      '1단원(%)', '2단원(%)', '3단원(%)', '4단원(%)', '5단원(%)', '6단원(%)',
      '기본(%)', '실력(%)', '심화(%)',
      '최약단원', '취약난이도', '관찰메모'
    ];
    const body = enrichedScores.map((r, idx) => {
      const a = r.analysis;
      return [
        idx + 1, r.teacher || '', r.course, r.className || '', r.studentName, r.examDate || '',
        r.wrongNumbers?.join(', ') || '',
        a.correctCount, a.wrongCount, a.score, a.gradeInfo.code, a.diffFromAvg,
        ...Array.from({ length: 6 }, (_, i) => a.units[i] ? a.units[i].pct : ''),
        ...DIFF_ORDER.map(d => a.diffs.find(x => x.diff === d)?.pct ?? ''),
        a.weakestUnit.unitNo, a.weakestDiff.diff, r.teacherMemo || ''
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '성적_취합');
    XLSX.writeFile(wb, `${currentExam.shortTitle}_성적취합_${getTodayStr()}.xlsx`);
    showToast(`총 ${enrichedScores.length}명의 성적이 엑셀(.xlsx)로 저장되었습니다.`);
  };

  const handleCreateExamSession = async (e) => {
    e.preventDefault();
    const cleanTitle = newExamTitle.trim();
    if (!cleanTitle) return;
    const id = `exam_${Date.now()}`;
    const { blueprints: _omitDefaultBp, ...cleanDefaultMeta } = DEFAULT_EXAM_META;
    await setDoc(doc(db, EXAMS_COLLECTION, id), {
      ...cleanDefaultMeta,
      id,
      title: cleanTitle,
      shortTitle: cleanTitle.replace(/\s+/g, ' '),
      nextTermTitle: newExamNextTerm.trim() || '다음 학기',
      createdAt: Date.now()
    });
    setSelectedExamId(id);
    setNewExamTitle('');
    setShowNewExamModal(false);
    showToast(`새 시험 회차 [${cleanTitle}]이 생성되었습니다.`);
  };

  const openScoreEditor = (rec = null) => {
    if (rec) {
      setEditingRecord({ ...rec });
      setWrongInputText((rec.wrongNumbers || []).join(', '));
    } else {
      setEditingRecord({
        id: '',
        examId: selectedExamId,
        studentName: '',
        course: '초4-2',
        className: '',
        teacher: activeStaffNames[0] || '원장',
        examDate: getTodayStr(),
        wrongNumbers: [],
        nextPlan: '',
        teacherMemo: ''
      });
      setWrongInputText('');
    }
  };

  const handleSaveScoreRecord = async (e) => {
    e.preventDefault();
    if (!editingRecord?.studentName?.trim()) {
      alert('학생 이름을 입력해 주세요.');
      return;
    }
    const cleanName = editingRecord.studentName.trim();
    const wrongNumbers = parseWrongNumbersInput(wrongInputText, 60);
    const id = editingRecord.id || `${selectedExamId}_${editingRecord.course}_${cleanName}_${Date.now()}`.replace(/[\/.#$\[\]\s]+/g, '_');
    await setDoc(doc(db, EXAM_SCORES_COLLECTION, id), {
      ...editingRecord,
      id,
      examId: selectedExamId,
      studentName: cleanName,
      wrongNumbers,
      updatedAt: Date.now()
    }, { merge: true });
    setEditingRecord(null);
    showToast(`${cleanName} 학생 성적이 저장되었습니다.`);
  };

  const handleDeleteScoreRecord = async (rec) => {
    if (!window.confirm(`[${rec.studentName} (${rec.course})] 성적 기록을 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, EXAM_SCORES_COLLECTION, rec.id));
    showToast('성적 기록이 삭제되었습니다.');
  };

  const openReportStudio = (rec) => {
    const analysis = rec.analysis || analyzeStudentExam(rec, currentExam.blueprints, courseAvgMap);
    const autoComments = generateDefaultComments(rec, analysis, currentExam);
    const mergedComments = rec.savedComments ? { ...autoComments, ...rec.savedComments } : autoComments;
    const matchedPair = rec.isSamplePreview
      ? {
          origRec: { ...SAMPLE_HONG_DOOJUN, analysis: analyzeStudentExam(SAMPLE_HONG_DOOJUN, currentExam.blueprints, courseAvgMap) },
          retakeRec: { ...SAMPLE_HONG_DOOJUN_RETAKE, analysis: analyzeStudentExam(SAMPLE_HONG_DOOJUN_RETAKE, currentExam.blueprints, courseAvgMap) }
        }
      : (retakePairing.pairById.get(rec.id) || null);
    setReportTarget({ mode: 'single', ...rec, analysis, matchedPair });
    setReportComments(mergedComments);
  };

  const openCompareReportStudio = (origRecInput, retakeRecInput) => {
    const origAnalysis = origRecInput.analysis || analyzeStudentExam(origRecInput, currentExam.blueprints, courseAvgMap);
    const retakeAnalysis = retakeRecInput.analysis || analyzeStudentExam(retakeRecInput, currentExam.blueprints, courseAvgMap);
    const origRec = { ...origRecInput, analysis: origAnalysis };
    const retakeRec = { ...retakeRecInput, analysis: retakeAnalysis };
    const cmp = analyzeRetakeComparison(origRec, origAnalysis, retakeRec, retakeAnalysis);
    const autoComments = generateDefaultCompareComments(origRec, origAnalysis, retakeRec, retakeAnalysis, cmp, currentExam);
    const mergedComments = retakeRec.savedCompareComments ? { ...autoComments, ...retakeRec.savedCompareComments } : autoComments;
    setReportTarget({
      mode: 'compare',
      isSamplePreview: Boolean(origRec.isSamplePreview || retakeRec.isSamplePreview),
      origRec,
      retakeRec,
      cmp,
      matchedPair: { origRec, retakeRec, cmp }
    });
    setReportComments(mergedComments);
  };

  const handleSaveReportComments = async () => {
    if (!reportTarget || !reportComments) return;
    if (reportTarget.isSamplePreview) {
      showToast('샘플 미리보기 모드입니다. 실제 학생 데이터에서는 코멘트가 DB에 저장됩니다.');
      return;
    }
    setSavingReport(true);
    try {
      if (reportTarget.mode === 'compare') {
        await setDoc(doc(db, EXAM_SCORES_COLLECTION, reportTarget.retakeRec.id), {
          savedCompareComments: reportComments,
          compareReportUpdatedAt: Date.now()
        }, { merge: true });
        const { baseName } = parseRetakeName(reportTarget.origRec.studentName);
        showToast(`${baseName} 학생 1차·재시험 비교 보고서 코멘트가 저장되었습니다.`);
      } else {
        await setDoc(doc(db, EXAM_SCORES_COLLECTION, reportTarget.id), {
          savedComments: reportComments,
          reportUpdatedAt: Date.now()
        }, { merge: true });
        showToast(`${reportTarget.studentName} 학생 보고서 코멘트가 저장되었습니다.`);
      }
    } finally {
      setSavingReport(false);
    }
  };

  const openPrintWindowForHtml = (pagesHtml, titleText) => {
    const w = window.open('', '_blank', 'width=900,height=1050');
    if (!w) {
      alert('팝업이 차단되어 있습니다. 브라우저 팝업 허용 후 다시 시도해 주세요.');
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8" />
      <title>${escapeHtml(titleText)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Noto+Serif+KR:wght@400;600;700;900&display=swap" rel="stylesheet" />
      <style>${REPORT_PRINT_PAGE_STYLES}</style>
    </head><body>
      ${pagesHtml}
      <script>
        (async function() {
          if (document.fonts && document.fonts.ready) {
            try { await document.fonts.ready; } catch(e) {}
          }
          setTimeout(function() { window.print(); }, 250);
        })();
      </script>
    </body></html>`);
    w.document.close();
  };

  const openPrintWindowForReports = (items, titleText) => {
    const pagesHtml = items.map(({ rec, analysis, comments }) =>
      buildReportPageHtml(rec, analysis, comments, currentExam)
    ).join('\n');
    openPrintWindowForHtml(pagesHtml, titleText);
  };

  const handlePrintSingleReport = () => {
    if (!reportTarget || !reportComments) return;
    if (reportTarget.mode === 'compare') {
      const { baseName } = parseRetakeName(reportTarget.origRec.studentName);
      const html = buildCompareReportPageHtml(
        reportTarget.origRec,
        reportTarget.origRec.analysis,
        reportTarget.retakeRec,
        reportTarget.retakeRec.analysis,
        reportTarget.cmp,
        reportComments,
        currentExam
      );
      openPrintWindowForHtml(html, `${baseName}_${currentExam.shortTitle}_재시험비교보고서`);
      return;
    }
    const cleanName = (reportTarget.studentName || '').replace(/\(.*?\)/g, '').trim();
    openPrintWindowForReports(
      [{ rec: reportTarget, analysis: reportTarget.analysis, comments: reportComments }],
      `${cleanName}_${currentExam.shortTitle}_보고서`
    );
  };

  const handleDownloadSingleFile = async (format) => {
    if (!reportTarget || !reportComments || exportProgress) return;
    const isCompare = reportTarget.mode === 'compare';
    const baseStudent = isCompare
      ? parseRetakeName(reportTarget.origRec.studentName).baseName
      : (reportTarget.studentName || '').trim();
    const courseTag = isCompare ? (reportTarget.retakeRec.course || reportTarget.origRec.course) : reportTarget.course;
    const fileBaseName = isCompare
      ? `${baseStudent}_${courseTag}_재시험비교보고서`
      : `${baseStudent}_${courseTag}_성취도평가보고서`;
    const html = isCompare
      ? buildCompareReportPageHtml(
          reportTarget.origRec,
          reportTarget.origRec.analysis,
          reportTarget.retakeRec,
          reportTarget.retakeRec.analysis,
          reportTarget.cmp,
          reportComments,
          currentExam
        )
      : buildReportPageHtml(reportTarget, reportTarget.analysis, reportComments, currentExam);

    setExportProgress({
      current: 1,
      total: 1,
      label: `${baseStudent} (${format.toUpperCase()} 파일 생성 중...)`,
      modeLabel: format === 'jpg' ? 'JPG 이미지 저장' : 'PDF 파일 저장'
    });
    try {
      await exportSingleReportFile({
        html,
        fileBaseName,
        format,
        coreStyles: REPORT_CORE_STYLES
      });
      showToast(
        format === 'jpg'
          ? `${baseStudent} 학생 보고서 JPG(1p·2p)가 저장되었습니다!`
          : `${baseStudent} 학생 보고서 PDF 파일이 저장되었습니다!`
      );
    } catch (err) {
      alert('보고서 파일 생성 중 오류가 발생했습니다.\n' + err.message);
    } finally {
      setExportProgress(null);
    }
  };

  const handleRunBatchExport = async (kind, format) => {
    setBatchDownloadModal(null);
    if (format === 'print') {
      if (kind === 'compare') handlePrintBatchCompareReports();
      else handlePrintBatchReports();
      return;
    }

    let items = [];
    let zipFileName = '';
    if (kind === 'compare') {
      if (retakePairing.pairs.length === 0) {
        alert('매칭된 재시험 학생(예: 이름 + 이름(재))이 없습니다.');
        return;
      }
      items = retakePairing.pairs.map(({ origRec, retakeRec, cmp }) => {
        const autoC = generateDefaultCompareComments(origRec, origRec.analysis, retakeRec, retakeRec.analysis, cmp, currentExam);
        const mergedC = retakeRec.savedCompareComments ? { ...autoC, ...retakeRec.savedCompareComments } : autoC;
        const baseName = parseRetakeName(origRec.studentName).baseName;
        const crs = retakeRec.course || origRec.course || '';
        return {
          label: `${baseName} (${crs})`,
          fileBaseName: `${baseName}_${crs}_재시험비교보고서`,
          html: buildCompareReportPageHtml(origRec, origRec.analysis, retakeRec, retakeRec.analysis, cmp, mergedC, currentExam)
        };
      });
      zipFileName = `${currentExam.shortTitle}_비교보고서_${format.toUpperCase()}_${items.length}명`;
    } else {
      if (filteredScores.length === 0) {
        alert('다운로드할 학생이 없습니다.');
        return;
      }
      items = filteredScores.map(rec => {
        const autoC = generateDefaultComments(rec, rec.analysis, currentExam);
        const mergedC = rec.savedComments ? { ...autoC, ...rec.savedComments } : autoC;
        return {
          label: `${rec.studentName} (${rec.course})`,
          fileBaseName: `${rec.studentName}_${rec.course}_성취도평가보고서`,
          html: buildReportPageHtml(rec, rec.analysis, mergedC, currentExam)
        };
      });
      zipFileName = `${currentExam.shortTitle}_개별보고서_${format.toUpperCase()}_${items.length}건`;
    }

    exportCancelRef.current = false;
    setExportProgress({
      current: 0,
      total: items.length,
      label: '보고서 렌더링 준비 중...',
      modeLabel: `학생별 개별 ${format.toUpperCase()} (ZIP) 생성`
    });
    try {
      const res = await exportBatchReportsZip({
        items,
        format,
        zipFileName,
        coreStyles: REPORT_CORE_STYLES,
        cancelRef: exportCancelRef,
        onProgress: (p) => setExportProgress(prev => prev ? { ...prev, ...p } : p)
      });
      if (res.cancelled) {
        showToast(`다운로드가 중단되었습니다. (${res.completed}/${items.length}건 진행)`);
      } else {
        showToast(`총 ${res.completed}건의 개별 ${format.toUpperCase()} 보고서가 ZIP 파일로 저장되었습니다!`);
      }
    } catch (err) {
      alert('일괄 파일 생성 중 오류가 발생했습니다.\n' + err.message);
    } finally {
      setExportProgress(null);
    }
  };

  const handlePrintBatchCompareReports = () => {
    if (retakePairing.pairs.length === 0) {
      alert('매칭된 재시험 학생(예: 이름 + 이름(재))이 없습니다.');
      return;
    }
    const pagesHtml = retakePairing.pairs.map(({ origRec, retakeRec, cmp }) => {
      const autoC = generateDefaultCompareComments(origRec, origRec.analysis, retakeRec, retakeRec.analysis, cmp, currentExam);
      const mergedC = retakeRec.savedCompareComments ? { ...autoC, ...retakeRec.savedCompareComments } : autoC;
      return buildCompareReportPageHtml(origRec, origRec.analysis, retakeRec, retakeRec.analysis, cmp, mergedC, currentExam);
    }).join('\n');
    openPrintWindowForHtml(pagesHtml, `${currentExam.shortTitle}_재시험비교보고서_일괄_${retakePairing.pairs.length}명`);
  };

  const handlePrintBatchReports = () => {
    if (filteredScores.length === 0) {
      alert('출력할 학생이 없습니다.');
      return;
    }
    if (filteredScores.length > 25 && !window.confirm(`현재 표시된 ${filteredScores.length}명의 보고서(${filteredScores.length * 2}페이지)를 한 번에 인쇄/PDF 저장하시겠습니까?`)) {
      return;
    }
    const payload = filteredScores.map(rec => {
      const autoC = generateDefaultComments(rec, rec.analysis, currentExam);
      const mergedC = rec.savedComments ? { ...autoC, ...rec.savedComments } : autoC;
      return { rec, analysis: rec.analysis, comments: mergedC };
    });
    openPrintWindowForReports(payload, `${currentExam.shortTitle}_일괄보고서_${filteredScores.length}명`);
  };

  if (!isDirector) return null;

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-blue-500/30 border border-blue-400/40 text-blue-200 text-[11px] font-bold inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />원장 전용
              </span>
              <span className="text-[11px] text-slate-300">
                {currentExam.durationMin}분 · {currentExam.totalQuestions}문항 · 난이도 {currentExam.diffRatioLabel}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-300" />
              시험 성적 관리 · 성취도 평가 보고서 생성기
            </h2>
            <p className="text-xs text-slate-300">
              60문항 통합양식 엑셀(.xlsx)을 업로드하거나 직접 오답을 입력한 뒤 <strong>[보고서 작성]</strong> 버튼을 누르면 공식 Noto Serif KR 양식(2페이지 A4 PDF)이 즉시 생성됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-extrabold focus:outline-none [&>option]:text-slate-900"
            >
              {exams.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.title}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewExamModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/20"
            >
              + 새 시험회차
            </button>
            <button
              type="button"
              onClick={() => openReportStudio(SAMPLE_HONG_DOOJUN)}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shadow-xs"
            >
              <Eye className="w-3.5 h-3.5" />단독 보고서 샘플
            </button>
            <button
              type="button"
              onClick={() => openCompareReportStudio(SAMPLE_HONG_DOOJUN, SAMPLE_HONG_DOOJUN_RETAKE)}
              className="px-3 py-1.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />재시험 비교 샘플
            </button>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={GDRIVE_TEMPLATE_COPY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => showToast('구글 드라이브 사본 만들기 창이 열립니다. 내 드라이브에 저장 후 성적을 입력해 주세요!')}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />구글 드라이브에 양식 저장
            </a>
            <a
              href="/templates/exam_60q_template.xlsx"
              download="이화수풀림수학학원_성취도평가_60문항_입력양식.xlsx"
              onClick={() => showToast('입력용 엑셀 양식을 PC에 다운로드합니다.')}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 border border-white/20 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />PC 엑셀 양식 받기
            </a>
            <label className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5 shadow-xs transition-colors">
              <Upload className="w-4 h-4" />
              {importingExcel ? '엑셀 분석 중...' : 'PC 엑셀(.xlsx) 불러오기'}
              <input
                type="file"
                accept=".xlsx,.xls"
                disabled={importingExcel}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportExcel(f);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => openScoreEditor(null)}
              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />직접 입력
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 border border-white/20"
            >
              <Download className="w-3.5 h-3.5" />취합 내보내기
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {retakePairing.pairs.length > 0 && (
              <button
                type="button"
                onClick={() => setBatchDownloadModal({ kind: 'compare' })}
                className="px-3.5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />비교 보고서 받기 ({retakePairing.pairs.length}명 · PDF/JPG)
              </button>
            )}
            <button
              type="button"
              onClick={() => setBatchDownloadModal({ kind: 'filtered' })}
              disabled={filteredScores.length === 0}
              className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4" />표시 목록 일괄 받기 ({filteredScores.length}건 · PDF/JPG)
            </button>
          </div>
        </div>

        {/* Google Drive URL Import Bar */}
        <form onSubmit={handleImportFromDriveUrl} className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-200 shrink-0">
            <Link2 className="w-4 h-4" />
            구글 드라이브 URL 불러오기:
          </div>
          <input
            type="text"
            value={driveUrlInput}
            onChange={(e) => setDriveUrlInput(e.target.value)}
            placeholder="구글 스프레드시트 / 드라이브 파일 URL을 붙여넣으세요 (공유: 링크가 있는 모든 사용자 · 뷰어)"
            className="flex-1 min-w-[240px] px-3 py-1.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder:text-slate-300 text-xs focus:outline-none focus:bg-white/15"
          />
          <button
            type="submit"
            disabled={importingDrive}
            className="px-3.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${importingDrive ? 'animate-spin' : ''}`} />
            {importingDrive ? '불러오는 중...' : '드라이브에서 불러오기'}
          </button>
          {driveUrlInput.trim() && (
            <a
              href={driveUrlInput.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 border border-white/20 shrink-0"
              title="연결된 구글 시트 열기"
            >
              <ExternalLink className="w-3.5 h-3.5" />시트 열기
            </a>
          )}
          <a
            href={GDRIVE_TEMPLATE_EDIT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 border border-white/15 shrink-0"
            title="내 드라이브 원본 양식 열기"
          >
            원본 양식 보기
          </a>
        </form>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">응시 인원</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{summaryStats.n}명</div>
          {summaryStats.retakeRecordCount > 0 && (
            <div className="text-[10px] font-semibold text-violet-600 mt-0.5">
              재시험 {summaryStats.retakeRecordCount}건 별도 (총 {summaryStats.totalRecords}건)
            </div>
          )}
        </div>
        <div className="bg-white rounded-2xl border border-blue-200 p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-700">전체 평균</div>
          <div className="text-xl font-black text-blue-700 mt-0.5">{summaryStats.avg}점</div>
        </div>
        {[
          { k: 'S등급', cls: 'text-blue-700 bg-blue-50/60 border-blue-200' },
          { k: 'A등급', cls: 'text-emerald-700 bg-emerald-50/60 border-emerald-200' },
          { k: 'B등급', cls: 'text-amber-800 bg-amber-50/60 border-amber-200' },
          { k: 'C등급', cls: 'text-rose-700 bg-rose-50/60 border-rose-200' }
        ].map(g => (
          <button
            key={g.k}
            type="button"
            onClick={() => setGradeFilter(gradeFilter === g.k ? '전체' : g.k)}
            className={`rounded-2xl border p-3 text-left transition-all shadow-2xs ${g.cls} ${gradeFilter === g.k ? 'ring-2 ring-slate-900' : ''}`}
          >
            <div className="text-[11px] font-bold">{g.k}</div>
            <div className="text-xl font-black mt-0.5">{summaryStats.counts[g.k] || 0}명</div>
          </button>
        ))}
      </div>

      {/* Course Average Strip + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-extrabold text-slate-600 mr-1">학년별 평균:</span>
          <button
            type="button"
            onClick={() => setCourseFilter('전체')}
            className={`px-2.5 py-1 rounded-full text-xs font-bold ${courseFilter === '전체' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            전체 ({summaryStats.n}명)
          </button>
          {COURSE_LIST.map(crs => {
            const cnt = summaryStats.courseUniqueCounts[crs] || 0;
            const avg = courseAvgMap[crs];
            return (
              <button
                key={crs}
                type="button"
                onClick={() => setCourseFilter(courseFilter === crs ? '전체' : crs)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                  courseFilter === crs
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                }`}
              >
                {crs} ({cnt}명{avg !== undefined ? ` · 평균 ${avg}` : ''})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="학생 이름 · 반 · 담당교사 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
          >
            <option value="전체">전체 담당교사</option>
            {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
            <option value="미지정">미지정</option>
          </select>
          <button
            type="button"
            onClick={() => setRetakeOnlyFilter(!retakeOnlyFilter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1 transition-colors ${
              retakeOnlyFilter
                ? 'bg-violet-600 text-white border-violet-600'
                : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />재시험 매칭 ({retakePairing.pairs.length}명)
          </button>
          {(courseFilter !== '전체' || teacherFilter !== '전체' || gradeFilter !== '전체' || retakeOnlyFilter || searchQuery) && (
            <button
              type="button"
              onClick={() => { setCourseFilter('전체'); setTeacherFilter('전체'); setGradeFilter('전체'); setRetakeOnlyFilter(false); setSearchQuery(''); }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600"
            >
              필터 초기화
            </button>
          )}
        </div>
      </div>

      {/* Main Score Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {filteredScores.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-extrabold text-slate-700">
              {enrichedScores.length === 0
                ? '아직 등록된 시험 성적이 없습니다.'
                : '필터 조건에 맞는 학생이 없습니다.'}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              1단계: <strong>[구글 드라이브에 양식 저장]</strong> 또는 <strong>[PC 엑셀 양식 받기]</strong>로 60문항 통합 양식에 학생 점수를 입력한 뒤,<br/>
              2단계: 상단 <strong>[구글 드라이브 URL 불러오기]</strong> 또는 <strong>[PC 엑셀 불러오기]</strong>로 올리시면 모든 학생의 보고서가 자동 생성됩니다.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <a
                href={GDRIVE_TEMPLATE_COPY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />구글 드라이브에 양식 저장
              </a>
              <a
                href="/templates/exam_60q_template.xlsx"
                download="이화수풀림수학학원_성취도평가_60문항_입력양식.xlsx"
                onClick={() => showToast('입력용 엑셀 양식을 PC에 다운로드합니다.')}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />PC 엑셀 양식 받기
              </a>
              <button
                type="button"
                onClick={() => openReportStudio(SAMPLE_HONG_DOOJUN)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Eye className="w-4 h-4" />단독 보고서 샘플
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="py-2.5 px-3 font-bold text-center w-10">#</th>
                  <th className="py-2.5 px-3 font-bold">학년</th>
                  <th className="py-2.5 px-3 font-bold">학생명</th>
                  <th className="py-2.5 px-3 font-bold">반 / 담임</th>
                  <th className="py-2.5 px-3 font-bold">응시일</th>
                  <th className="py-2.5 px-3 font-bold text-center">정답/오답</th>
                  <th className="py-2.5 px-3 font-bold text-right">환산점수</th>
                  <th className="py-2.5 px-3 font-bold text-center">등급</th>
                  <th className="py-2.5 px-3 font-bold text-right">학년평균 대비</th>
                  <th className="py-2.5 px-3 font-bold">집중 성장 영역</th>
                  <th className="py-2.5 px-3 font-bold text-center">보고서 / 관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredScores.map((rec, idx) => {
                  const a = rec.analysis;
                  const pair = retakePairing.pairById.get(rec.id) || null;
                  const gBadge = a.gradeInfo.code === 'S등급'
                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                    : a.gradeInfo.code === 'A등급'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : a.gradeInfo.code === 'B등급'
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300';
                  return (
                    <tr key={rec.id} className={`hover:bg-blue-50/40 transition-colors ${rec.isRetake ? 'bg-violet-50/35' : ''}`}>
                      <td className="py-2.5 px-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-extrabold text-slate-800 whitespace-nowrap">{rec.course}</td>
                      <td className="py-2.5 px-3 font-extrabold text-slate-900 text-sm whitespace-nowrap">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span>{rec.studentName}</span>
                          {rec.isRetake && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-300 font-extrabold">재시험</span>
                          )}
                          {pair && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold border ${
                              pair.cmp.scoreDelta >= 0
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                              🔄 {pair.cmp.scoreDelta > 0 ? `+${pair.cmp.scoreDelta.toFixed(1)}` : pair.cmp.scoreDelta.toFixed(1)}점
                            </span>
                          )}
                          {(rec.savedComments || rec.savedCompareComments) && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">편집됨</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        {rec.className || '-'}{rec.teacher ? ` · ${rec.teacher}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{rec.examDate || '-'}</td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="font-bold text-slate-900">{a.correctCount}</span>
                        <span className="text-slate-400"> / </span>
                        <span className="font-bold text-rose-600">{a.wrongCount}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-blue-700 text-sm whitespace-nowrap">{a.score.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-extrabold ${gBadge}`}>{a.gradeInfo.code}</span>
                      </td>
                      <td className={`py-2.5 px-3 text-right font-bold whitespace-nowrap ${a.diffFromAvg >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {a.diffFromAvg > 0 ? `+${a.diffFromAvg}` : a.diffFromAvg}점
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 font-semibold whitespace-nowrap">
                        {a.weakestUnit.unitNo} ({a.weakestUnit.pct}%) · {a.weakestDiff.diff}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openReportStudio(rec)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-2xs"
                          >
                            <FileText className="w-3.5 h-3.5" />단독 보고서
                          </button>
                          {pair && (
                            <button
                              type="button"
                              onClick={() => openCompareReportStudio(pair.origRec, pair.retakeRec)}
                              className="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-2xs"
                              title="1차 시험과 재시험 결과를 한 보고서로 합쳐 작성"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />비교 보고서
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openScoreEditor(rec)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            title="성적·오답 수정"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScoreRecord(rec)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= 새 시험 회차 생성 모달 ================= */}
      {showNewExamModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowNewExamModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">새 시험 회차 만들기</h3>
              <button type="button" onClick={() => setShowNewExamModal(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateExamSession} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">시험명 *</label>
                <input
                  type="text"
                  required
                  placeholder="예: 2027학년도 상반기 성취도 평가"
                  value={newExamTitle}
                  onChange={e => setNewExamTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">보고서 2페이지 학습 대책 학기명</label>
                <input
                  type="text"
                  placeholder="예: 2027년 2학기"
                  value={newExamNextTerm}
                  onChange={e => setNewExamNextTerm(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                />
              </div>
              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-sm">
                회차 생성하기
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= 학생 성적 입력 / 수정 모달 ================= */}
      {editingRecord && (() => {
        const currentWrongArr = parseWrongNumbersInput(wrongInputText, 60);
        const wrongSet = new Set(currentWrongArr);
        const liveAnalysis = analyzeStudentExam({ ...editingRecord, wrongNumbers: currentWrongArr }, currentExam.blueprints, courseAvgMap);
        const bp = currentExam.blueprints[editingRecord.course] || DEFAULT_EXAM_BLUEPRINTS['초4-2'];
        const toggleQ = (qNo) => {
          const next = new Set(currentWrongArr);
          if (next.has(qNo)) next.delete(qNo);
          else next.add(qNo);
          setWrongInputText(Array.from(next).sort((a, b) => a - b).join(', '));
        };
        return (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4" onClick={() => setEditingRecord(null)}>
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">{editingRecord.id ? `${editingRecord.studentName} 성적 수정` : '학생 시험 성적 입력'}</h3>
                  <p className="text-[11px] text-slate-300">틀린 문항 번호를 쉼표로 입력하거나 아래 1~60번 번호표를 클릭해 바로 채점할 수 있습니다.</p>
                </div>
                <button type="button" onClick={() => setEditingRecord(null)} className="p-1 text-slate-300 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSaveScoreRecord} className="p-5 overflow-y-auto space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">학생명 *</label>
                    <input
                      type="text"
                      required
                      list="exam_roster_datalist"
                      value={editingRecord.studentName}
                      onChange={e => {
                        const val = e.target.value;
                        const matched = allRosterStudents.find(s => s.studentName === val);
                        setEditingRecord(prev => ({
                          ...prev,
                          studentName: val,
                          teacher: matched?.assignedTeacher || prev.teacher,
                          className: matched?.classTime || prev.className
                        }));
                      }}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-extrabold"
                    />
                    <datalist id="exam_roster_datalist">
                      {allRosterStudents.map(s => <option key={s.key} value={s.studentName} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">시험지 (학년)</label>
                    <select
                      value={editingRecord.course}
                      onChange={e => setEditingRecord({ ...editingRecord, course: e.target.value })}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
                    >
                      {COURSE_LIST.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">반</label>
                    <input
                      type="text"
                      placeholder="예: 화목3, 신규"
                      value={editingRecord.className || ''}
                      onChange={e => setEditingRecord({ ...editingRecord, className: e.target.value })}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">담당교사</label>
                    <select
                      value={editingRecord.teacher || ''}
                      onChange={e => setEditingRecord({ ...editingRecord, teacher: e.target.value })}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
                    >
                      <option value="">미지정</option>
                      {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">응시일</label>
                    <input
                      type="date"
                      value={editingRecord.examDate || getTodayStr()}
                      onChange={e => setEditingRecord({ ...editingRecord, examDate: e.target.value })}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span>환산점수 <strong className="text-blue-700 text-base">{liveAnalysis.score.toFixed(1)}점</strong></span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white font-extrabold">{liveAnalysis.gradeInfo.code}</span>
                    <span>정답 <strong>{liveAnalysis.correctCount}</strong> / 오답 <strong className="text-rose-600">{liveAnalysis.wrongCount}</strong></span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    최약: <strong>{liveAnalysis.weakestUnit.unitNo}({liveAnalysis.weakestUnit.pct}%)</strong> · <strong>{liveAnalysis.weakestDiff.diff}({liveAnalysis.weakestDiff.pct}%)</strong>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    틀린 문항 번호 (쉼표·범위 입력 가능 — 예: 15, 17, 43~47)
                  </label>
                  <input
                    type="text"
                    placeholder="틀린 문항 번호를 입력하세요 (비워두면 60/60 만점)"
                    value={wrongInputText}
                    onChange={e => setWrongInputText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500">1~60번 클릭 채점 (빨간색 = 오답):</div>
                  <div className="grid grid-cols-10 sm:grid-cols-12 gap-1">
                    {bp.map(([qNo, unitNo, unitName, diff]) => {
                      const isWrong = wrongSet.has(qNo);
                      return (
                        <button
                          key={`qbtn_${qNo}`}
                          type="button"
                          onClick={() => toggleQ(qNo)}
                          title={`${qNo}번 · ${unitNo} ${unitName} · ${diff}`}
                          className={`py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                            isWrong
                              ? 'bg-rose-600 text-white border-rose-700 shadow-2xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          {qNo}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">차기 학기 학습 계획 (선택)</label>
                    <input
                      type="text"
                      placeholder="보고서 로드맵에 반영할 메모"
                      value={editingRecord.nextPlan || ''}
                      onChange={e => setEditingRecord({ ...editingRecord, nextPlan: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">담당교사 관찰 메모 (선택)</label>
                    <input
                      type="text"
                      placeholder="강점·태도·보완점"
                      value={editingRecord.teacherMemo || ''}
                      onChange={e => setEditingRecord({ ...editingRecord, teacherMemo: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button type="submit" className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-sm">
                    성적 저장하기
                  </button>
                  <button type="button" onClick={() => setEditingRecord(null)} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm">
                    닫기
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ================= 보고서 작성 & A4 실시간 미리보기 스튜디오 ================= */}
      {reportTarget && reportComments && (() => {
        const isCompare = reportTarget.mode === 'compare';
        const headerTitle = isCompare
          ? `${parseRetakeName(reportTarget.origRec.studentName).baseName} 1차·재시험 비교 보고서`
          : `${reportTarget.studentName} 종합분석 보고서`;
        const headerMeta = isCompare
          ? `${reportTarget.retakeRec.course} · 1차 ${reportTarget.origRec.analysis.score.toFixed(1)}점 → 재시험 ${reportTarget.retakeRec.analysis.score.toFixed(1)}점 (${reportTarget.cmp.scoreDelta > 0 ? `+${reportTarget.cmp.scoreDelta.toFixed(1)}` : reportTarget.cmp.scoreDelta.toFixed(1)}점)`
          : `${reportTarget.course} · ${reportTarget.analysis.score.toFixed(1)}점 (${reportTarget.analysis.gradeInfo.code}) · Noto Serif KR 공식 양식`;
        const previewHtml = isCompare
          ? buildCompareReportPageHtml(
              reportTarget.origRec,
              reportTarget.origRec.analysis,
              reportTarget.retakeRec,
              reportTarget.retakeRec.analysis,
              reportTarget.cmp,
              reportComments,
              currentExam
            )
          : buildReportPageHtml(reportTarget, reportTarget.analysis, reportComments, currentExam);
        const pairRef = reportTarget.matchedPair;
        return (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2 sm:p-4" onClick={() => setReportTarget(null)}>
          <div
            className="bg-slate-100 rounded-2xl max-w-7xl w-full h-[94vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Studio Header */}
            <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                {isCompare ? <RefreshCw className="w-5 h-5 text-violet-300" /> : <FileText className="w-5 h-5 text-blue-300" />}
                <h3 className="font-extrabold text-sm sm:text-base">
                  {headerTitle}
                  {reportTarget.isSamplePreview && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
                      샘플 미리보기
                    </span>
                  )}
                </h3>
                <span className="text-xs text-slate-300">{headerMeta}</span>
                {pairRef && (
                  <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5 border border-white/15 ml-1">
                    <button
                      type="button"
                      onClick={() => openReportStudio(pairRef.origRec)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${!isCompare && reportTarget.id === pairRef.origRec.id ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-white/10'}`}
                    >
                      1차 단독
                    </button>
                    <button
                      type="button"
                      onClick={() => openReportStudio(pairRef.retakeRec)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${!isCompare && reportTarget.id === pairRef.retakeRec.id ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-white/10'}`}
                    >
                      재시험 단독
                    </button>
                    <button
                      type="button"
                      onClick={() => openCompareReportStudio(pairRef.origRec, pairRef.retakeRec)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${isCompare ? 'bg-violet-600 text-white' : 'text-slate-200 hover:bg-white/10'}`}
                    >
                      1차·재시험 비교
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    if (isCompare) {
                      setReportComments(generateDefaultCompareComments(
                        reportTarget.origRec, reportTarget.origRec.analysis,
                        reportTarget.retakeRec, reportTarget.retakeRec.analysis,
                        reportTarget.cmp, currentExam
                      ));
                    } else {
                      setReportComments(generateDefaultComments(reportTarget, reportTarget.analysis, currentExam));
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1"
                  title="점수 기반으로 코멘트 초안 다시 생성"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />자동 초안 재생성
                </button>
                {!reportTarget.isSamplePreview && (
                  <button
                    type="button"
                    disabled={savingReport}
                    onClick={handleSaveReportComments}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />{savingReport ? '저장중...' : '코멘트 저장'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(exportProgress)}
                  onClick={() => handleDownloadSingleFile('pdf')}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-xs"
                  title="이 학생의 A4 2장 PDF 파일 바로 다운로드"
                >
                  <Download className="w-3.5 h-3.5" />PDF 저장
                </button>
                <button
                  type="button"
                  disabled={Boolean(exportProgress)}
                  onClick={() => handleDownloadSingleFile('jpg')}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shadow-xs"
                  title="카톡·문자 발송용 고화질 JPG(1p·2p) 바로 다운로드"
                >
                  <ImageIcon className="w-3.5 h-3.5" />JPG 저장
                </button>
                <button
                  type="button"
                  onClick={handlePrintSingleReport}
                  className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 border border-white/20"
                  title="인쇄 미리보기 창 열기"
                >
                  <Printer className="w-3.5 h-3.5" />인쇄
                </button>
                <button type="button" onClick={() => setReportTarget(null)} className="p-1 text-slate-300 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Split Body: Left Editor / Right Live A4 Preview */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Left Editor */}
              <div className="lg:col-span-4 bg-white border-r border-slate-200 p-4 overflow-y-auto space-y-3.5">
                <div className="text-xs font-extrabold text-slate-800 bg-blue-50 border border-blue-200 rounded-xl p-2.5">
                  ✏️ 왼쪽에서 문구를 다듬으면 오른쪽 A4 보고서에 실시간 반영됩니다. 완료 후 상단 <strong>[PDF 저장]</strong> 또는 <strong>[JPG 저장]</strong>을 누르세요.
                </div>

                {isCompare ? (
                  <div>
                    <label className="block text-[11px] font-bold text-violet-700 mb-1">1페이지 상단 · 재시험 진행 취지 안내</label>
                    <textarea
                      rows={3}
                      value={reportComments.retakeNotice || ''}
                      onChange={e => setReportComments({ ...reportComments, retakeNotice: e.target.value })}
                      className="w-full p-2.5 border border-violet-300 bg-violet-50/40 rounded-xl text-xs leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">집중 성장 영역 (제목)</label>
                      <input
                        type="text"
                        value={reportComments.focusAreaTitle}
                        onChange={e => setReportComments({ ...reportComments, focusAreaTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">집중 성장 영역 (보조 키워드)</label>
                      <input
                        type="text"
                        value={reportComments.focusAreaSub}
                        onChange={e => setReportComments({ ...reportComments, focusAreaSub: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {isCompare ? '1페이지 · 코멘트 (1차 · 재시험 종합 총평)' : '1페이지 · 코멘트 (전체 총평)'}
                  </label>
                  <textarea
                    rows={4}
                    value={reportComments.overallComment}
                    onChange={e => setReportComments({ ...reportComments, overallComment: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {isCompare ? '2페이지 · 코멘트 (단원·역량별 변화 분석)' : '1페이지 · 코멘트 (단원·역량별 분석)'}
                  </label>
                  <textarea
                    rows={4}
                    value={reportComments.unitComment}
                    onChange={e => setReportComments({ ...reportComments, unitComment: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs leading-relaxed"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-800">2페이지 · 취약유형 분석 및 학습 대책</div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">도입 문장</label>
                    <textarea
                      rows={2}
                      value={reportComments.planIntro}
                      onChange={e => setReportComments({ ...reportComments, planIntro: e.target.value })}
                      className="w-full p-2 border border-slate-300 rounded-lg text-xs leading-relaxed"
                    />
                  </div>
                  {[1, 2, 3].map(n => (
                    <div key={`pb_${n}`} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1.5">
                      <input
                        type="text"
                        value={reportComments[`planBullet${n}Title`]}
                        onChange={e => setReportComments({ ...reportComments, [`planBullet${n}Title`]: e.target.value })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-extrabold"
                      />
                      <textarea
                        rows={2}
                        value={reportComments[`planBullet${n}Body`]}
                        onChange={e => setReportComments({ ...reportComments, [`planBullet${n}Body`]: e.target.value })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs leading-relaxed"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-600">2페이지 · 담당교사 응원 코멘트 <span className="text-slate-400 font-normal">(비워두면 생략)</span></label>
                    {(reportComments.cheerComment || '').trim() && (
                      <button
                        type="button"
                        onClick={() => setReportComments({ ...reportComments, cheerComment: '' })}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        비우기
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    placeholder="입력하지 않으면 보고서에서 담당교사 응원 코멘트 박스가 빠집니다."
                    value={reportComments.cheerComment || ''}
                    onChange={e => setReportComments({ ...reportComments, cheerComment: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs leading-relaxed"
                  />
                </div>
              </div>

              {/* Right Live A4 Preview */}
              <div className="lg:col-span-8 bg-slate-200/80 p-4 sm:p-6 overflow-auto">
                <style>{`
                  ${REPORT_CORE_STYLES}
                  .live-a4-wrap .report-page {
                    width: 210mm;
                    min-width: 210mm;
                    min-height: 297mm;
                    margin: 0 auto 20px auto;
                    padding: 13mm 14mm 12mm 14mm;
                    box-shadow: 0 8px 30px rgba(15, 23, 42, 0.16);
                    border-radius: 4px;
                  }
                `}</style>
                <div
                  className="live-a4-wrap"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              </div>
            </div>
          </div>
        </div>
        );
      })()}
      {/* ================= 일괄 보고서 형식 선택 모달 (개별 PDF / 개별 JPG / 통합 인쇄) ================= */}
      {batchDownloadModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setBatchDownloadModal(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {batchDownloadModal.kind === 'compare'
                    ? `1차·재시험 비교 보고서 받기 (${retakePairing.pairs.length}명)`
                    : `표시 목록 보고서 받기 (${filteredScores.length}건)`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  학생 한 명씩 따로 발송하려면 <strong>개별 PDF</strong> 또는 <strong>개별 JPG</strong>를 선택하세요!
                </p>
              </div>
              <button type="button" onClick={() => setBatchDownloadModal(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleRunBatchExport(batchDownloadModal.kind, 'pdf')}
                className="w-full p-3.5 rounded-xl border-2 border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-left transition-colors flex items-start gap-3"
              >
                <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-blue-950">학생별 개별 PDF 파일 (ZIP 묶음)</div>
                  <div className="text-xs text-blue-800/80 mt-0.5">
                    학생마다 따로 A4 2장짜리 PDF(<code>박서안_보고서.pdf</code> 등)를 생성해 ZIP으로 한 번에 받습니다.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRunBatchExport(batchDownloadModal.kind, 'jpg')}
                className="w-full p-3.5 rounded-xl border-2 border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-left transition-colors flex items-start gap-3"
              >
                <div className="p-2 rounded-lg bg-amber-500 text-white shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-amber-950">학생별 개별 JPG 이미지 (ZIP 묶음 · 카톡 발송 추천)</div>
                  <div className="text-xs text-amber-900/80 mt-0.5">
                    학생마다 고화질 이미지(<code>박서안_1p.jpg</code>, <code>2p.jpg</code>)로 저장해 카톡·문자에 바로 보낼 수 있습니다.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRunBatchExport(batchDownloadModal.kind, 'print')}
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-colors flex items-center gap-3"
              >
                <div className="p-2 rounded-lg bg-slate-700 text-white shrink-0">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">한 파일로 통합 인쇄 / PDF 저장</div>
                  <div className="text-[11px] text-slate-500">전체 학생을 하나의 인쇄창으로 바로 엽니다.</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= PDF / JPG 생성 진행률 오버레이 ================= */}
      {exportProgress && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-center">
            <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <RefreshCw className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900">{exportProgress.modeLabel}</div>
              <div className="text-xs text-slate-600 mt-1 font-semibold">{exportProgress.label}</div>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-200 rounded-full"
                style={{ width: `${exportProgress.total > 0 ? Math.round((exportProgress.current / exportProgress.total) * 100) : 10}%` }}
              />
            </div>
            <div className="text-xs font-bold text-slate-500">
              {exportProgress.current} / {exportProgress.total} ({exportProgress.total > 0 ? Math.round((exportProgress.current / exportProgress.total) * 100) : 0}%)
            </div>
            {exportProgress.total > 1 && (
              <button
                type="button"
                onClick={() => { exportCancelRef.current = true; }}
                className="px-4 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold"
              >
                생성 중단
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
