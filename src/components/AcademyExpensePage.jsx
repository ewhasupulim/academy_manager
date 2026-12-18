import React, { useState, useEffect, useMemo } from 'react';
import {
  collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, writeBatch
} from 'firebase/firestore';
import {
  ArrowLeft, Wallet, Plus, Trash2, CheckCircle2, Calendar, Download, Copy,
  ChevronLeft, ChevronRight, RefreshCw, Search, Receipt, Settings, BarChart3,
  Edit3, Check, X, Upload, ExternalLink, Building2, Sparkles, ArrowRightCircle
} from 'lucide-react';
import { TEACHER_PAYROLL_COLLECTION } from './StaffHrPage';

export const EXPENSES_COLLECTION = 'academy_expenses_v1';
export const EXPENSE_TEMPLATES_COLLECTION = 'academy_expense_templates_v1';

const FIXED_CATEGORIES = [
  { key: '월세', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
  { key: '관리비', badge: 'bg-orange-100 text-orange-800 border-orange-200' },
  { key: '전기·수도·가스', badge: 'bg-amber-100 text-amber-900 border-amber-200' },
  { key: '인터넷·통신', badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  { key: '렌탈(정수기·복사기)', badge: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  { key: '세무·기장료', badge: 'bg-violet-100 text-violet-800 border-violet-200' },
  { key: '기타 고정비', badge: 'bg-slate-100 text-slate-700 border-slate-200' }
];

const VARIABLE_CATEGORIES = [
  { key: '간식·다과', badge: 'bg-pink-100 text-pink-800 border-pink-200' },
  { key: '문구·복사·인쇄', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { key: '교재·학습자료', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { key: '시설·수리·청소', badge: 'bg-amber-100 text-amber-900 border-amber-200' },
  { key: '홍보·마케팅', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: '비품·소모품', badge: 'bg-teal-100 text-teal-800 border-teal-200' },
  { key: '경조사·회식', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
  { key: '기타', badge: 'bg-slate-100 text-slate-700 border-slate-200' }
];

const ALL_CATEGORY_BADGE_MAP = Object.fromEntries(
  [...FIXED_CATEGORIES, ...VARIABLE_CATEGORIES].map(c => [c.key, c.badge])
);

const PAYMENT_METHODS = ['계좌이체', '사업자카드', '개인카드', '현금'];

const STARTER_FIXED_TEMPLATES = [
  { title: '학원 월세', category: '월세', dueDay: 25, paymentMethod: '계좌이체' },
  { title: '건물 관리비', category: '관리비', dueDay: 25, paymentMethod: '계좌이체' },
  { title: '전기·수도·가스요금', category: '전기·수도·가스', dueDay: 20, paymentMethod: '계좌이체' },
  { title: '세무 기장료', category: '세무·기장료', dueDay: 10, paymentMethod: '계좌이체' },
  { title: '인터넷·전화요금', category: '인터넷·통신', dueDay: 15, paymentMethod: '사업자카드' },
  { title: '정수기·복사기 렌탈', category: '렌탈(정수기·복사기)', dueDay: 15, paymentMethod: '사업자카드' }
];

const fmtWon = (n) => `${Math.round(Number(n) || 0).toLocaleString('ko-KR')}원`;
const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('ko-KR');

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getCurrentMonthStr = () => getTodayStr().slice(0, 7);

const shiftMonthStr = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const compressReceiptImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1200;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function AcademyExpensePage({
  db,
  isDirector,
  onClose,
  onOpenStaffHr,
  showToast
}) {
  const [subTab, setSubTab] = useState('monthly'); // 'monthly' | 'templates' | 'report'
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [reportYear, setReportYear] = useState(() => getTodayStr().slice(0, 4));

  const [expenses, setExpenses] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [payrollDocs, setPayrollDocs] = useState([]);

  const [includePayrollInTotal, setIncludePayrollInTotal] = useState(true);
  const [payrollBasis, setPayrollBasis] = useState('gross'); // 'gross' | 'net'
  const [showPayrollDetails, setShowPayrollDetails] = useState(true);

  // Quick variable expense form
  const [expDate, setExpDate] = useState(getTodayStr());
  const [expCategory, setExpCategory] = useState('간식·다과');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState('사업자카드');
  const [expMemo, setExpMemo] = useState('');
  const [expReceiptUrl, setExpReceiptUrl] = useState('');
  const [expReceiptName, setExpReceiptName] = useState('');
  const [editingExpenseId, setEditingExpenseId] = useState('');

  // Quick fixed expense inline add/edit
  const [showAddFixedOneOff, setShowAddFixedOneOff] = useState(false);
  const [fixedOneOffCat, setFixedOneOffCat] = useState('월세');
  const [fixedOneOffTitle, setFixedOneOffTitle] = useState('');
  const [fixedOneOffAmount, setFixedOneOffAmount] = useState('');
  const [fixedOneOffDate, setFixedOneOffDate] = useState(getTodayStr());
  const [fixedOneOffMethod, setFixedOneOffMethod] = useState('계좌이체');
  const [fixedOneOffMemo, setFixedOneOffMemo] = useState('');

  // Inline amount editor for fixed items
  const [inlineEditId, setInlineEditId] = useState('');
  const [inlineEditAmount, setInlineEditAmount] = useState('');

  // Filters for variable expenses
  const [varCatFilter, setVarCatFilter] = useState('전체');
  const [varSearch, setVarSearch] = useState('');

  // Template form
  const [tplTitle, setTplTitle] = useState('');
  const [tplCategory, setTplCategory] = useState('월세');
  const [tplAmount, setTplAmount] = useState('');
  const [tplDueDay, setTplDueDay] = useState(25);
  const [tplMethod, setTplMethod] = useState('계좌이체');
  const [tplMemo, setTplMemo] = useState('');
  const [editingTplId, setEditingTplId] = useState('');

  // Receipt preview modal
  const [previewReceipt, setPreviewReceipt] = useState(null);

  useEffect(() => {
    if (!isDirector) return;
    const unsubExp = onSnapshot(collection(db, EXPENSES_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
      setExpenses(list);
    }, () => {});
    const unsubTpl = onSnapshot(collection(db, EXPENSE_TEMPLATES_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (Number(a.dueDay) || 99) - (Number(b.dueDay) || 99) || (a.createdAt || 0) - (b.createdAt || 0));
      setTemplates(list);
    }, () => {});
    const unsubPay = onSnapshot(collection(db, TEACHER_PAYROLL_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setPayrollDocs(list);
    }, () => {});
    return () => {
      unsubExp();
      unsubTpl();
      unsubPay();
    };
  }, [db, isDirector]);

  useEffect(() => {
    const today = getTodayStr();
    if (today.startsWith(selectedMonth)) {
      setExpDate(today);
      setFixedOneOffDate(today);
    } else {
      setExpDate(`${selectedMonth}-01`);
      setFixedOneOffDate(`${selectedMonth}-25`);
    }
  }, [selectedMonth]);

  const prevMonthStr = useMemo(() => shiftMonthStr(selectedMonth, -1), [selectedMonth]);

  const monthExpenses = useMemo(
    () => expenses.filter(e => (e.yearMonth || (e.date || '').slice(0, 7)) === selectedMonth),
    [expenses, selectedMonth]
  );

  const monthFixedExpenses = useMemo(
    () => monthExpenses.filter(e => e.kind === 'fixed').sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    [monthExpenses]
  );

  const monthVariableExpenses = useMemo(
    () => monthExpenses.filter(e => e.kind !== 'fixed'),
    [monthExpenses]
  );

  const filteredVariableExpenses = useMemo(() => {
    return monthVariableExpenses.filter(e => {
      if (varCatFilter !== '전체' && e.category !== varCatFilter) return false;
      if (varSearch.trim()) {
        const q = varSearch.trim().toLowerCase();
        const hay = `${e.title || ''} ${e.category || ''} ${e.memo || ''} ${e.paymentMethod || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monthVariableExpenses, varCatFilter, varSearch]);

  const monthPayrollSummary = useMemo(() => {
    const rows = payrollDocs
      .filter(p => p.yearMonth === selectedMonth)
      .sort((a, b) => (a.teacherName || '').localeCompare(b.teacherName || '', 'ko'));
    const totalGross = rows.reduce((s, r) => s + (Number(r.grossPay) || 0), 0);
    const totalNet = rows.reduce((s, r) => s + (Number(r.netPay) || 0), 0);
    const totalDeduction = rows.reduce((s, r) => s + (Number(r.totalDeduction) || 0), 0);
    const paidCount = rows.filter(r => r.paid).length;
    return { rows, totalGross, totalNet, totalDeduction, paidCount };
  }, [payrollDocs, selectedMonth]);

  const prevMonthTotal = useMemo(() => {
    const prevExpSum = expenses
      .filter(e => (e.yearMonth || (e.date || '').slice(0, 7)) === prevMonthStr)
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const prevPaySum = includePayrollInTotal
      ? payrollDocs
          .filter(p => p.yearMonth === prevMonthStr)
          .reduce((s, r) => s + (Number(payrollBasis === 'gross' ? r.grossPay : r.netPay) || 0), 0)
      : 0;
    return prevExpSum + prevPaySum;
  }, [expenses, payrollDocs, prevMonthStr, includePayrollInTotal, payrollBasis]);

  const fixedTotal = useMemo(
    () => monthFixedExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [monthFixedExpenses]
  );
  const fixedUnpaidCount = useMemo(
    () => monthFixedExpenses.filter(e => !e.paid).length,
    [monthFixedExpenses]
  );
  const variableTotal = useMemo(
    () => monthVariableExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [monthVariableExpenses]
  );
  const payrollAppliedAmount = includePayrollInTotal
    ? (payrollBasis === 'gross' ? monthPayrollSummary.totalGross : monthPayrollSummary.totalNet)
    : 0;
  const grandTotal = fixedTotal + variableTotal + payrollAppliedAmount;
  const diffFromPrev = grandTotal - prevMonthTotal;

  const activeTemplates = useMemo(
    () => templates.filter(t => t.active !== false),
    [templates]
  );

  const missingTemplatesForMonth = useMemo(() => {
    const existingTplIds = new Set(monthFixedExpenses.map(e => e.templateId).filter(Boolean));
    return activeTemplates.filter(t => !existingTplIds.has(t.id));
  }, [activeTemplates, monthFixedExpenses]);

  // Handlers
  const handleLoadTemplatesForMonth = async () => {
    if (activeTemplates.length === 0) {
      setSubTab('templates');
      showToast('먼저 월세·관리비 등 고정지출 템플릿을 등록해 주세요.');
      return;
    }
    if (missingTemplatesForMonth.length === 0) {
      showToast(`${selectedMonth} 고정지출 항목이 이미 모두 불러와져 있습니다.`);
      return;
    }
    const batch = writeBatch(db);
    const now = Date.now();
    missingTemplatesForMonth.forEach((tpl, idx) => {
      const dayStr = String(Math.min(28, Math.max(1, Number(tpl.dueDay) || 25))).padStart(2, '0');
      const expId = `exp_${now}_${idx}`;
      batch.set(doc(db, EXPENSES_COLLECTION, expId), {
        yearMonth: selectedMonth,
        date: `${selectedMonth}-${dayStr}`,
        kind: 'fixed',
        category: tpl.category || '기타 고정비',
        title: tpl.title,
        amount: Number(tpl.defaultAmount) || 0,
        paymentMethod: tpl.paymentMethod || '계좌이체',
        paid: false,
        templateId: tpl.id,
        memo: tpl.memo || '',
        createdAt: now + idx,
        updatedAt: now + idx
      });
    });
    await batch.commit();
    showToast(`${selectedMonth} 고정지출 ${missingTemplatesForMonth.length}건을 불러왔습니다.`);
  };

  const handleSaveFixedOneOff = async (e) => {
    e.preventDefault();
    const cleanTitle = fixedOneOffTitle.trim();
    const amt = Number(String(fixedOneOffAmount).replace(/,/g, '')) || 0;
    if (!cleanTitle || amt <= 0) {
      alert('항목명과 금액을 입력해 주세요.');
      return;
    }
    const dStr = fixedOneOffDate || `${selectedMonth}-25`;
    const expId = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    await setDoc(doc(db, EXPENSES_COLLECTION, expId), {
      yearMonth: dStr.slice(0, 7),
      date: dStr,
      kind: 'fixed',
      category: fixedOneOffCat,
      title: cleanTitle,
      amount: amt,
      paymentMethod: fixedOneOffMethod,
      paid: false,
      memo: fixedOneOffMemo.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    setFixedOneOffTitle('');
    setFixedOneOffAmount('');
    setFixedOneOffMemo('');
    setShowAddFixedOneOff(false);
    showToast(`고정 지출 '${cleanTitle}' (${fmtWon(amt)}) 등록 완료`);
  };

  const handleSaveVariableExpense = async (e) => {
    e.preventDefault();
    const cleanTitle = expTitle.trim();
    const amt = Number(String(expAmount).replace(/,/g, '')) || 0;
    if (!cleanTitle || amt <= 0) {
      alert('지출 내역과 금액을 입력해 주세요.');
      return;
    }
    const dStr = expDate || getTodayStr();
    const ym = dStr.slice(0, 7);
    const payload = {
      yearMonth: ym,
      date: dStr,
      kind: 'variable',
      category: expCategory,
      title: cleanTitle,
      amount: amt,
      paymentMethod: expMethod,
      paid: true,
      memo: expMemo.trim(),
      receiptDataUrl: expReceiptUrl || '',
      receiptName: expReceiptName || '',
      updatedAt: Date.now()
    };
    if (editingExpenseId) {
      await updateDoc(doc(db, EXPENSES_COLLECTION, editingExpenseId), payload);
      showToast(`'${cleanTitle}' 지출 내역이 수정되었습니다.`);
    } else {
      const expId = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      await setDoc(doc(db, EXPENSES_COLLECTION, expId), { ...payload, createdAt: Date.now() });
      showToast(`'${cleanTitle}' (${fmtWon(amt)}) 지출이 등록되었습니다.`);
    }
    setEditingExpenseId('');
    setExpTitle('');
    setExpAmount('');
    setExpMemo('');
    setExpReceiptUrl('');
    setExpReceiptName('');
  };

  const handleStartEditVariable = (item) => {
    setEditingExpenseId(item.id);
    setExpDate(item.date || getTodayStr());
    setExpCategory(item.category || '기타');
    setExpTitle(item.title || '');
    setExpAmount(String(item.amount || ''));
    setExpMethod(item.paymentMethod || '사업자카드');
    setExpMemo(item.memo || '');
    setExpReceiptUrl(item.receiptDataUrl || '');
    setExpReceiptName(item.receiptName || '');
  };

  const handleTogglePaid = async (item) => {
    await updateDoc(doc(db, EXPENSES_COLLECTION, item.id), {
      paid: !item.paid,
      paidAt: !item.paid ? Date.now() : 0,
      updatedAt: Date.now()
    });
    showToast(!item.paid ? `'${item.title}' 납부 완료 체크됨` : `'${item.title}' 납부 완료 해제됨`);
  };

  const handleSaveInlineAmount = async (itemId) => {
    const amt = Number(String(inlineEditAmount).replace(/,/g, '')) || 0;
    await updateDoc(doc(db, EXPENSES_COLLECTION, itemId), {
      amount: amt,
      updatedAt: Date.now()
    });
    setInlineEditId('');
    setInlineEditAmount('');
    showToast('금액이 수정되었습니다.');
  };

  const handleDeleteExpense = async (item) => {
    if (!window.confirm(`'${item.title}' (${fmtWon(item.amount)}) 지출 내역을 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, EXPENSES_COLLECTION, item.id));
    if (editingExpenseId === item.id) {
      setEditingExpenseId('');
      setExpTitle('');
      setExpAmount('');
      setExpMemo('');
      setExpReceiptUrl('');
      setExpReceiptName('');
    }
    showToast('지출 내역이 삭제되었습니다.');
  };

  const handleUploadReceipt = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('영수증은 이미지 파일(사진)만 첨부할 수 있습니다.');
      return;
    }
    const url = await compressReceiptImage(file);
    setExpReceiptUrl(url);
    setExpReceiptName(file.name);
    showToast('영수증 사진이 첨부되었습니다.');
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    const cleanTitle = tplTitle.trim();
    const amt = Number(String(tplAmount).replace(/,/g, '')) || 0;
    if (!cleanTitle) {
      alert('고정 지출 항목명을 입력해 주세요.');
      return;
    }
    const payload = {
      title: cleanTitle,
      category: tplCategory,
      defaultAmount: amt,
      dueDay: Math.min(31, Math.max(1, Number(tplDueDay) || 25)),
      paymentMethod: tplMethod,
      memo: tplMemo.trim(),
      active: true,
      updatedAt: Date.now()
    };
    if (editingTplId) {
      await updateDoc(doc(db, EXPENSE_TEMPLATES_COLLECTION, editingTplId), payload);
      showToast(`고정 지출 템플릿 '${cleanTitle}' 수정 완료`);
    } else {
      const id = `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      await setDoc(doc(db, EXPENSE_TEMPLATES_COLLECTION, id), { ...payload, createdAt: Date.now() });
      showToast(`고정 지출 템플릿 '${cleanTitle}' 등록 완료`);
    }
    setEditingTplId('');
    setTplTitle('');
    setTplAmount('');
    setTplMemo('');
  };

  const handleToggleTemplateActive = async (tpl) => {
    await updateDoc(doc(db, EXPENSE_TEMPLATES_COLLECTION, tpl.id), {
      active: tpl.active === false,
      updatedAt: Date.now()
    });
  };

  const handleDeleteTemplate = async (tpl) => {
    if (!window.confirm(`'${tpl.title}' 고정 지출 템플릿을 삭제하시겠습니까?\n(이미 등록된 과거 월별 지출 내역은 그대로 유지됩니다.)`)) return;
    await deleteDoc(doc(db, EXPENSE_TEMPLATES_COLLECTION, tpl.id));
    showToast('고정 지출 템플릿이 삭제되었습니다.');
  };

  // Annual report calculations
  const annualMonthlyStats = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => {
      const ym = `${reportYear}-${String(idx + 1).padStart(2, '0')}`;
      const mExp = expenses.filter(e => (e.yearMonth || (e.date || '').slice(0, 7)) === ym);
      const fixed = mExp.filter(e => e.kind === 'fixed').reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const variable = mExp.filter(e => e.kind !== 'fixed').reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const payroll = includePayrollInTotal
        ? payrollDocs
            .filter(p => p.yearMonth === ym)
            .reduce((s, r) => s + (Number(payrollBasis === 'gross' ? r.grossPay : r.netPay) || 0), 0)
        : 0;
      return { ym, monthNum: idx + 1, fixed, variable, payroll, total: fixed + variable + payroll };
    });
    const maxVal = Math.max(1, ...months.map(m => m.total));
    const yearFixed = months.reduce((s, m) => s + m.fixed, 0);
    const yearVariable = months.reduce((s, m) => s + m.variable, 0);
    const yearPayroll = months.reduce((s, m) => s + m.payroll, 0);
    return { months, maxVal, yearFixed, yearVariable, yearPayroll, yearTotal: yearFixed + yearVariable + yearPayroll };
  }, [reportYear, expenses, payrollDocs, includePayrollInTotal, payrollBasis]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    const add = (cat, amt, group) => {
      if (!amt) return;
      const prev = map.get(cat) || { category: cat, amount: 0, group };
      prev.amount += amt;
      map.set(cat, prev);
    };
    if (payrollAppliedAmount > 0) add('강사 인건비 (급여정산)', payrollAppliedAmount, 'payroll');
    monthFixedExpenses.forEach(e => add(e.category || '기타 고정비', Number(e.amount) || 0, 'fixed'));
    monthVariableExpenses.forEach(e => add(e.category || '기타', Number(e.amount) || 0, 'variable'));
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [payrollAppliedAmount, monthFixedExpenses, monthVariableExpenses]);

  const handleCopyMonthSummary = async () => {
    const lines = [
      `[이화수풀림수학학원 ${selectedMonth} 지출 정산 요약]`,
      `▶ 총 지출: ${fmtWon(grandTotal)}`,
      `• 고정 지출(월세·관리비 등): ${fmtWon(fixedTotal)} (${monthFixedExpenses.length}건)`,
      includePayrollInTotal ? `• 강사 인건비(${payrollBasis === 'gross' ? '세전' : '실수령'}): ${fmtWon(payrollAppliedAmount)} (${monthPayrollSummary.rows.length}명)` : null,
      `• 소소한 변동 지출: ${fmtWon(variableTotal)} (${monthVariableExpenses.length}건)`,
      `────────────────────`,
      ...categoryBreakdown.map(c => `- ${c.category}: ${fmtWon(c.amount)} (${grandTotal > 0 ? Math.round((c.amount / grandTotal) * 100) : 0}%)`)
    ].filter(Boolean).join('\n');
    await navigator.clipboard.writeText(lines);
    showToast(`${selectedMonth} 지출 요약이 복사되었습니다.`);
  };

  const handleDownloadCsv = (scope = 'month') => {
    const targetExp = scope === 'year'
      ? expenses.filter(e => (e.yearMonth || (e.date || '').slice(0, 7)).startsWith(`${reportYear}-`))
      : monthExpenses;
    const targetPay = scope === 'year'
      ? payrollDocs.filter(p => (p.yearMonth || '').startsWith(`${reportYear}-`))
      : monthPayrollSummary.rows;

    const header = ['귀속월', '날짜', '구분', '분류', '내역', '금액', '결제수단', '납부완료', '메모'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [];
    if (includePayrollInTotal) {
      targetPay.forEach(p => {
        const amt = Number(payrollBasis === 'gross' ? p.grossPay : p.netPay) || 0;
        rows.push([
          p.yearMonth,
          p.payDate || `${p.yearMonth}-10`,
          '인건비(자동)',
          '강사 급여',
          `${p.teacherName} 급여 (${payrollBasis === 'gross' ? '세전' : '실수령'})`,
          amt,
          '계좌이체',
          p.paid ? '완료' : '대기',
          p.memo || ''
        ]);
      });
    }
    targetExp.forEach(e => {
      rows.push([
        e.yearMonth || (e.date || '').slice(0, 7),
        e.date || '',
        e.kind === 'fixed' ? '고정지출' : '변동지출',
        e.category || '',
        e.title || '',
        Number(e.amount) || 0,
        e.paymentMethod || '',
        e.paid ? '완료' : '미납',
        e.memo || ''
      ]);
    });
    rows.sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const csv = '\uFEFF' + [header.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = scope === 'year'
      ? `이화수풀림수학학원_${reportYear}년_지출내역.csv`
      : `이화수풀림수학학원_${selectedMonth}_지출내역.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${scope === 'year' ? `${reportYear}년` : selectedMonth} 지출 엑셀(CSV) 파일이 저장되었습니다.`);
  };

  if (!isDirector) return null;

  const fixedPct = grandTotal > 0 ? Math.round((fixedTotal / grandTotal) * 100) : 0;
  const payrollPct = grandTotal > 0 ? Math.round((payrollAppliedAmount / grandTotal) * 100) : 0;
  const varPct = Math.max(0, 100 - fixedPct - payrollPct);

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />돌아가기
              </button>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold">
                원장 전용
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2 pt-1">
              <Wallet className="w-5 h-5 text-emerald-300" />
              학원 지출 관리 (월세 · 관리비 · 월급 · 소소 지출)
            </h2>
            <p className="text-xs text-slate-300">
              월세·관리비는 고정지출 템플릿으로 매달 한 번에 불러오고, 강사 월급은 [선생님 관리] 급여 정산에서 자동으로 연동됩니다.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 p-1.5 rounded-xl border border-white/15">
            <button
              type="button"
              onClick={() => setSelectedMonth(shiftMonthStr(selectedMonth, -1))}
              className="p-1.5 rounded-lg hover:bg-white/15"
              title="이전 달"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-white text-sm font-extrabold px-2 py-1 focus:outline-none [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => setSelectedMonth(shiftMonthStr(selectedMonth, 1))}
              className="p-1.5 rounded-lg hover:bg-white/15"
              title="다음 달"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonth(getCurrentMonthStr())}
              className="px-2 py-1 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/50 text-[11px] font-bold"
            >
              이번 달
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="bg-white/10 rounded-xl p-3 border border-white/15">
            <div className="text-[11px] text-emerald-200 font-bold">{selectedMonth} 총 지출</div>
            <div className="text-xl sm:text-2xl font-black mt-0.5 text-white">{fmtWon(grandTotal)}</div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              {prevMonthTotal > 0 ? (
                <span className={diffFromPrev > 0 ? 'text-rose-300' : 'text-emerald-300'}>
                  전월 대비 {diffFromPrev >= 0 ? `+${fmtWon(diffFromPrev)}` : `-${fmtWon(Math.abs(diffFromPrev))}`}
                </span>
              ) : (
                '전월 기록 없음'
              )}
            </div>
          </div>

          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="flex items-center justify-between text-[11px] text-rose-200 font-bold">
              <span>고정 지출 (월세·관리비)</span>
              {fixedUnpaidCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">미납 {fixedUnpaidCount}</span>
              )}
            </div>
            <div className="text-lg sm:text-xl font-extrabold mt-0.5">{fmtWon(fixedTotal)}</div>
            <div className="text-[11px] text-slate-300 mt-0.5">{monthFixedExpenses.length}건 · 비중 {fixedPct}%</div>
          </div>

          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="flex items-center justify-between text-[11px] text-indigo-200 font-bold">
              <span>강사 인건비 (자동연동)</span>
              <span className="text-[10px] text-indigo-200/80">{payrollBasis === 'gross' ? '세전' : '실수령'}</span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold mt-0.5">
              {includePayrollInTotal ? fmtWon(payrollAppliedAmount) : '제외됨'}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              {monthPayrollSummary.rows.length}명 정산 · 비중 {payrollPct}%
            </div>
          </div>

          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-amber-200 font-bold">소소한 변동 지출</div>
            <div className="text-lg sm:text-xl font-extrabold mt-0.5">{fmtWon(variableTotal)}</div>
            <div className="text-[11px] text-slate-300 mt-0.5">{monthVariableExpenses.length}건 · 비중 {grandTotal > 0 ? varPct : 0}%</div>
          </div>
        </div>

        {/* Stacked ratio bar */}
        {grandTotal > 0 && (
          <div className="space-y-1">
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/10 flex">
              {fixedPct > 0 && <div style={{ width: `${fixedPct}%` }} className="bg-rose-400 h-full transition-all" title={`고정 지출 ${fixedPct}%`} />}
              {payrollPct > 0 && <div style={{ width: `${payrollPct}%` }} className="bg-indigo-400 h-full transition-all" title={`인건비 ${payrollPct}%`} />}
              {varPct > 0 && <div style={{ width: `${varPct}%` }} className="bg-amber-400 h-full transition-all" title={`변동 지출 ${varPct}%`} />}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-300 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-400"></span>고정비 {fixedPct}%</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400"></span>인건비 {payrollPct}%</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span>소소지출 {varPct}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleCopyMonthSummary} className="hover:text-white underline">요약 복사</button>
                <span>·</span>
                <button type="button" onClick={() => handleDownloadCsv('month')} className="hover:text-white underline">이번 달 CSV</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sub-tab bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex items-center gap-1.5 overflow-x-auto shadow-2xs">
        <button
          type="button"
          onClick={() => setSubTab('monthly')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
            subTab === 'monthly' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-4 h-4" />이번 달 지출 관리 ({selectedMonth})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('templates')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
            subTab === 'templates' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" />고정 지출 템플릿 ({activeTemplates.length}건)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('report')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
            subTab === 'report' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />연간 추이 · 엑셀 내보내기
        </button>
      </div>

      {/* ================= TAB 1: 이번 달 지출 관리 ================= */}
      {subTab === 'monthly' && (
        <div className="space-y-4">
          {/* A. 고정 지출 (월세·관리비 등) + B. 강사 월급 자동 연동 (2-column on desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 고정 지출 */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-rose-200 shadow-2xs overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-rose-50/70 border-b border-rose-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-rose-600" />
                  <h3 className="font-extrabold text-sm text-rose-950">
                    고정 지출 — 월세 · 관리비 등 ({fmtWon(fixedTotal)})
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleLoadTemplatesForMonth}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 transition-colors ${
                      missingTemplatesForMonth.length > 0
                        ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-2xs'
                        : 'bg-white hover:bg-rose-100 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    고정지출 불러오기{missingTemplatesForMonth.length > 0 ? ` (${missingTemplatesForMonth.length}건)` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddFixedOneOff(!showAddFixedOneOff)}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />직접 추가
                  </button>
                </div>
              </div>

              {showAddFixedOneOff && (
                <form onSubmit={handleSaveFixedOneOff} className="p-3 bg-rose-50/40 border-b border-rose-200 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select value={fixedOneOffCat} onChange={(e) => setFixedOneOffCat(e.target.value)} className="sm:col-span-3 px-2 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-bold">
                    {FIXED_CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
                  </select>
                  <input type="text" placeholder="항목명 (예: 12월 월세)" value={fixedOneOffTitle} onChange={(e) => setFixedOneOffTitle(e.target.value)} className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-semibold" />
                  <input type="number" step="1000" placeholder="금액(원)" value={fixedOneOffAmount} onChange={(e) => setFixedOneOffAmount(e.target.value)} className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-bold" />
                  <input type="date" value={fixedOneOffDate} onChange={(e) => setFixedOneOffDate(e.target.value)} className="sm:col-span-2 px-2 py-1.5 bg-white border border-rose-200 rounded-lg text-xs" />
                  <button type="submit" className="sm:col-span-2 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold">추가</button>
                  <input type="text" placeholder="메모 (입금 계좌 등 선택)" value={fixedOneOffMemo} onChange={(e) => setFixedOneOffMemo(e.target.value)} className="sm:col-span-9 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs" />
                  <select value={fixedOneOffMethod} onChange={(e) => setFixedOneOffMethod(e.target.value)} className="sm:col-span-3 px-2 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-semibold">
                    {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </form>
              )}

              <div className="p-3 space-y-2 flex-1">
                {monthFixedExpenses.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs text-slate-500">
                      {activeTemplates.length > 0
                        ? `위 [고정지출 불러오기 (${activeTemplates.length}건)] 버튼을 누르면 월세·관리비가 바로 채워집니다.`
                        : '아직 등록된 이번 달 고정 지출이 없습니다.'}
                    </p>
                    {activeTemplates.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setSubTab('templates')}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                      >
                        월세 · 관리비 템플릿 설정하러 가기 →
                      </button>
                    )}
                  </div>
                ) : (
                  monthFixedExpenses.map(item => {
                    const isEditingAmt = inlineEditId === item.id;
                    const badgeCls = ALL_CATEGORY_BADGE_MAP[item.category] || 'bg-slate-100 text-slate-700 border-slate-200';
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-colors ${
                          item.paid ? 'bg-emerald-50/35 border-emerald-200' : 'bg-amber-50/40 border-amber-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleTogglePaid(item)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-extrabold border inline-flex items-center gap-1 shrink-0 transition-colors ${
                              item.paid
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-amber-800 border-amber-300 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {item.paid ? '납부완료' : '미납'}
                          </button>
                          <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${badgeCls}`}>
                            {item.category}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{item.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.date} · {item.paymentMethod}{item.memo ? ` · ${item.memo}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isEditingAmt ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="1000"
                                value={inlineEditAmount}
                                onChange={(e) => setInlineEditAmount(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveInlineAmount(item.id); }}
                                className="w-28 px-2 py-1 border border-indigo-400 rounded-lg text-xs font-extrabold text-right bg-white"
                                autoFocus
                              />
                              <button type="button" onClick={() => handleSaveInlineAmount(item.id)} className="p-1 bg-indigo-600 text-white rounded-lg"><Check className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => setInlineEditId('')} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setInlineEditId(item.id); setInlineEditAmount(String(item.amount || 0)); }}
                              title="클릭하여 이번 달 금액 수정 (관리비·전기세 등)"
                              className="text-sm font-black text-slate-900 hover:text-indigo-700 px-2 py-1 rounded-lg hover:bg-white inline-flex items-center gap-1"
                            >
                              {fmtWon(item.amount)}
                              <Edit3 className="w-3 h-3 text-slate-400" />
                            </button>
                          )}
                          <button type="button" onClick={() => handleDeleteExpense(item)} className="p-1 text-slate-400 hover:text-rose-600">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* 강사 월급 자동 연동 */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-indigo-200 shadow-2xs overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  강사 월급 (자동 연동)
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onOpenStaffHr}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    급여 정산 열기 <ArrowRightCircle className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePayrollInTotal}
                      onChange={(e) => setIncludePayrollInTotal(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    총 지출에 합산
                  </label>
                  <div className="flex bg-white rounded-lg border border-slate-200 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPayrollBasis('gross')}
                      className={`px-2 py-0.5 rounded-md font-bold ${payrollBasis === 'gross' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
                    >
                      세전 인건비
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayrollBasis('net')}
                      className={`px-2 py-0.5 rounded-md font-bold ${payrollBasis === 'net' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
                    >
                      실수령액
                    </button>
                  </div>
                </div>

                {monthPayrollSummary.rows.length === 0 ? (
                  <div className="py-8 text-center space-y-2 text-xs text-slate-400">
                    <p>{selectedMonth} 저장된 급여 정산 내역이 없습니다.</p>
                    <p className="text-[11px]">[선생님 관리 → 월별 급여 정산]에서 저장하면 자동으로 여기에 합산됩니다.</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2 text-center bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100">
                      <div>
                        <div className="text-[10px] text-slate-500">세전 합계</div>
                        <div className="text-xs font-extrabold text-slate-900">{fmtWon(monthPayrollSummary.totalGross)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">원천세·보험</div>
                        <div className="text-xs font-extrabold text-rose-600">{fmtWon(monthPayrollSummary.totalDeduction)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-indigo-700 font-bold">실수령 합계</div>
                        <div className="text-xs font-black text-indigo-800">{fmtWon(monthPayrollSummary.totalNet)}</div>
                      </div>
                    </div>

                    {showPayrollDetails && (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto">
                        {monthPayrollSummary.rows.map(r => (
                          <div key={`pay_sync_${r.id}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900">{r.teacherName}</span>
                              {r.paid ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">이체완료</span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">대기</span>
                              )}
                            </div>
                            <div className="text-right">
                              <span className="font-extrabold text-slate-900">
                                {fmtWon(payrollBasis === 'gross' ? r.grossPay : r.netPay)}
                              </span>
                              <span className="text-[10px] text-slate-400 ml-1">
                                ({payrollBasis === 'gross' ? `실수령 ${fmtNum(r.netPay)}` : `세전 ${fmtNum(r.grossPay)}`})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* C. 소소한 지출 간편 입력 & 목록 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm text-amber-950 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-amber-600" />
                소소한 지출 기록 ({monthVariableExpenses.length}건 · {fmtWon(variableTotal)})
              </h3>
              {editingExpenseId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpenseId('');
                    setExpTitle('');
                    setExpAmount('');
                    setExpMemo('');
                    setExpReceiptUrl('');
                    setExpReceiptName('');
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  수정 취소
                </button>
              )}
            </div>

            <form onSubmit={handleSaveVariableExpense} className="p-4 bg-slate-50/70 border-b border-slate-200 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                />
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                >
                  {VARIABLE_CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
                </select>
                <input
                  type="text"
                  placeholder="지출 내역 (예: 학생 간식, A4용지, 복사기 토너)"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="sm:col-span-3 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-600"
                />
                <input
                  type="number"
                  step="100"
                  placeholder="금액 (원)"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-extrabold focus:outline-none focus:border-emerald-600"
                />
                <select
                  value={expMethod}
                  onChange={(e) => setExpMethod(e.target.value)}
                  className="sm:col-span-1 px-2 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-2xs"
                >
                  {editingExpenseId ? '수정 저장' : '+ 지출 등록'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="메모 (구입처, 용도 등 선택)"
                  value={expMemo}
                  onChange={(e) => setExpMemo(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
                <label className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {expReceiptName ? `영수증: ${expReceiptName.slice(0, 12)}` : '영수증 사진 (선택)'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadReceipt(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                {expReceiptUrl && (
                  <button
                    type="button"
                    onClick={() => { setExpReceiptUrl(''); setExpReceiptName(''); }}
                    className="text-xs text-rose-600 font-bold hover:underline"
                  >
                    사진 삭제
                  </button>
                )}
              </div>
            </form>

            {/* Filter bar */}
            <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {['전체', ...VARIABLE_CATEGORIES.map(c => c.key)].map(cat => (
                  <button
                    key={`vf_${cat}`}
                    type="button"
                    onClick={() => setVarCatFilter(cat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                      varCatFilter === cat ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="내역 · 메모 검색..."
                  value={varSearch}
                  onChange={(e) => setVarSearch(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              {filteredVariableExpenses.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  {selectedMonth} 등록된 소소한 지출 내역이 없습니다. 위 입력 칸에서 간편하게 등록해 보세요.
                </div>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-extrabold">날짜</th>
                      <th className="py-2.5 px-3 font-extrabold">분류</th>
                      <th className="py-2.5 px-3 font-extrabold">지출 내역</th>
                      <th className="py-2.5 px-3 font-extrabold">결제수단</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">금액</th>
                      <th className="py-2.5 px-3 font-extrabold text-center">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredVariableExpenses.map(item => {
                      const badgeCls = ALL_CATEGORY_BADGE_MAP[item.category] || 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-600 whitespace-nowrap">{item.date}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${badgeCls}`}>{item.category}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{item.title}</span>
                              {item.receiptDataUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceipt({ url: item.receiptDataUrl, title: item.title, date: item.date, amount: item.amount })}
                                  className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold hover:bg-indigo-100"
                                >
                                  영수증
                                </button>
                              )}
                            </div>
                            {item.memo && <div className="text-[11px] text-slate-400">{item.memo}</div>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{item.paymentMethod}</td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 whitespace-nowrap">{fmtWon(item.amount)}</td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button type="button" onClick={() => handleStartEditVariable(item)} className="p-1 text-slate-400 hover:text-indigo-600" title="수정">
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => handleDeleteExpense(item)} className="p-1 text-slate-400 hover:text-rose-600" title="삭제">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: 고정 지출 템플릿 ================= */}
      {subTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-rose-200 p-4 space-y-3 shadow-2xs">
            <div>
              <h3 className="font-extrabold text-sm text-rose-950">매달 반복되는 고정 지출 등록 (월세 · 관리비 · 렌탈 등)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                한 번 등록해 두면 매월 [고정지출 불러오기] 버튼 하나로 자동 생성됩니다. 관리비처럼 매달 금액이 조금씩 바뀌는 항목은 대략적인 금액을 넣어두고 해당 월에서 클릭해 수정하세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-1">빠른 채우기:</span>
              {STARTER_FIXED_TEMPLATES.map(st => (
                <button
                  key={`st_${st.title}`}
                  type="button"
                  onClick={() => {
                    setEditingTplId('');
                    setTplTitle(st.title);
                    setTplCategory(st.category);
                    setTplDueDay(st.dueDay);
                    setTplMethod(st.paymentMethod);
                  }}
                  className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold"
                >
                  + {st.title}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveTemplate} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <select value={tplCategory} onChange={(e) => setTplCategory(e.target.value)} className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold">
                {FIXED_CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
              </select>
              <input type="text" placeholder="항목명 (예: 학원 월세)" value={tplTitle} onChange={(e) => setTplTitle(e.target.value)} className="sm:col-span-3 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold" />
              <input type="number" step="10000" placeholder="기본 금액 (원)" value={tplAmount} onChange={(e) => setTplAmount(e.target.value)} className="sm:col-span-2 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-extrabold" />
              <div className="sm:col-span-2 flex items-center gap-1 bg-white border border-slate-300 rounded-xl px-2.5">
                <span className="text-[11px] text-slate-500 font-bold shrink-0">매월</span>
                <input type="number" min="1" max="31" value={tplDueDay} onChange={(e) => setTplDueDay(e.target.value)} className="w-full py-2 text-xs font-extrabold text-center focus:outline-none" />
                <span className="text-[11px] text-slate-500 font-bold shrink-0">일</span>
              </div>
              <select value={tplMethod} onChange={(e) => setTplMethod(e.target.value)} className="sm:col-span-1 px-2 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold">
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <button type="submit" className="sm:col-span-2 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold">
                {editingTplId ? '템플릿 수정' : '+ 템플릿 추가'}
              </button>
              <input type="text" placeholder="메모 (임대인 계좌번호, 관리사무소 연락처 등)" value={tplMemo} onChange={(e) => setTplMemo(e.target.value)} className="sm:col-span-12 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-slate-800">
                등록된 고정 지출 템플릿 ({templates.length}건 · 월 기본 합계 {fmtWon(activeTemplates.reduce((s, t) => s + (Number(t.defaultAmount) || 0), 0))})
              </h4>
              {editingTplId && (
                <button type="button" onClick={() => { setEditingTplId(''); setTplTitle(''); setTplAmount(''); setTplMemo(''); }} className="text-xs text-rose-600 font-bold hover:underline">수정 취소</button>
              )}
            </div>
            {templates.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">아직 등록된 고정 지출 템플릿이 없습니다. 위 빠른 채우기 버튼을 눌러 월세·관리비를 등록해 보세요.</p>
            ) : (
              templates.map(tpl => {
                const badgeCls = ALL_CATEGORY_BADGE_MAP[tpl.category] || 'bg-slate-100 text-slate-700 border-slate-200';
                return (
                  <div key={tpl.id} className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${tpl.active === false ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${badgeCls}`}>{tpl.category}</span>
                      <span className="font-extrabold text-sm text-slate-900">{tpl.title}</span>
                      <span className="text-xs font-bold text-slate-500">매월 {tpl.dueDay}일 · {tpl.paymentMethod}</span>
                      {tpl.memo && <span className="text-xs text-slate-400">({tpl.memo})</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-slate-900">{fmtWon(tpl.defaultAmount)}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleTemplateActive(tpl)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${tpl.active === false ? 'bg-slate-200 text-slate-600 border-slate-300' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}
                      >
                        {tpl.active === false ? '중지됨' : '사용중'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTplId(tpl.id);
                          setTplTitle(tpl.title || '');
                          setTplCategory(tpl.category || '월세');
                          setTplAmount(String(tpl.defaultAmount || ''));
                          setTplDueDay(tpl.dueDay || 25);
                          setTplMethod(tpl.paymentMethod || '계좌이체');
                          setTplMemo(tpl.memo || '');
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDeleteTemplate(tpl)} className="p-1 text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: 연간 추이 · 엑셀 내보내기 ================= */}
      {subTab === 'report' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700">조회 연도:</span>
              <select
                value={reportYear}
                onChange={(e) => setReportYear(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm font-extrabold bg-slate-50"
              >
                {['2025', '2026', '2027', '2028'].map(y => <option key={y} value={y}>{y}년</option>)}
              </select>
              <span className="text-xs font-bold text-slate-500">
                연간 총 지출 <strong className="text-slate-900 text-sm">{fmtWon(annualMonthlyStats.yearTotal)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyMonthSummary}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />{selectedMonth} 요약 복사
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCsv('month')}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />{selectedMonth} 엑셀(CSV)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCsv('year')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />{reportYear}년 전체 엑셀(CSV)
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-extrabold text-sm text-slate-900">{reportYear}년 월별 지출 추이 (월 클릭 시 해당 월 이동)</h3>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-rose-400"></span>고정비 ({fmtWon(annualMonthlyStats.yearFixed)})</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-indigo-500"></span>인건비 ({fmtWon(annualMonthlyStats.yearPayroll)})</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-400"></span>소소지출 ({fmtWon(annualMonthlyStats.yearVariable)})</span>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-1.5 items-end h-52 pt-6 px-1">
              {annualMonthlyStats.months.map(m => {
                const totalH = Math.round((m.total / annualMonthlyStats.maxVal) * 100);
                const fH = m.total > 0 ? Math.round((m.fixed / m.total) * 100) : 0;
                const pH = m.total > 0 ? Math.round((m.payroll / m.total) * 100) : 0;
                const vH = Math.max(0, 100 - fH - pH);
                const isSel = m.ym === selectedMonth;
                return (
                  <button
                    key={m.ym}
                    type="button"
                    onClick={() => { setSelectedMonth(m.ym); setSubTab('monthly'); }}
                    className="flex flex-col items-center justify-end h-full group"
                    title={`${m.ym}: 총 ${fmtWon(m.total)} (고정 ${fmtWon(m.fixed)} / 인건비 ${fmtWon(m.payroll)} / 소소 ${fmtWon(m.variable)})`}
                  >
                    <span className="text-[9px] font-bold text-slate-500 mb-1 truncate max-w-full">
                      {m.total > 0 ? `${Math.round(m.total / 10000)}만` : ''}
                    </span>
                    <div className="w-full max-w-[36px] flex-1 flex items-end">
                      <div
                        style={{ height: `${m.total > 0 ? Math.max(6, totalH) : 2}%` }}
                        className={`w-full rounded-t-lg overflow-hidden flex flex-col-reverse transition-all ${
                          isSel ? 'ring-2 ring-emerald-600' : 'opacity-85 group-hover:opacity-100'
                        }`}
                      >
                        {m.total === 0 ? (
                          <div className="w-full h-full bg-slate-100" />
                        ) : (
                          <>
                            {fH > 0 && <div style={{ height: `${fH}%` }} className="w-full bg-rose-400" />}
                            {pH > 0 && <div style={{ height: `${pH}%` }} className="w-full bg-indigo-500" />}
                            {vH > 0 && <div style={{ height: `${vH}%` }} className="w-full bg-amber-400" />}
                          </>
                        )}
                      </div>
                    </div>
                    <span className={`text-[11px] font-extrabold mt-1.5 ${isSel ? 'text-emerald-700' : 'text-slate-600'}`}>
                      {m.monthNum}월
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-2xs">
            <h3 className="font-extrabold text-sm text-slate-900">{selectedMonth} 분류별 지출 비중</h3>
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">선택한 월의 지출 내역이 없습니다.</p>
            ) : (
              <div className="space-y-2">
                {categoryBreakdown.map(c => {
                  const pct = grandTotal > 0 ? Math.round((c.amount / grandTotal) * 100) : 0;
                  const barCls = c.group === 'payroll' ? 'bg-indigo-500' : c.group === 'fixed' ? 'bg-rose-400' : 'bg-amber-400';
                  return (
                    <div key={c.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">{c.category}</span>
                        <span className="font-extrabold text-slate-900">{fmtWon(c.amount)} <span className="text-slate-400 font-semibold">({pct}%)</span></span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${barCls}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 영수증 미리보기 모달 */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPreviewReceipt(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900">{previewReceipt.title}</h4>
                <p className="text-xs text-slate-500">{previewReceipt.date} · {fmtWon(previewReceipt.amount)}</p>
              </div>
              <button type="button" onClick={() => setPreviewReceipt(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={previewReceipt.url} alt={previewReceipt.title} className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200 bg-slate-50" />
          </div>
        </div>
      )}
    </div>
  );
}
