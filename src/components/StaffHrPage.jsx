import React, { useState, useEffect, useMemo } from 'react';
import {
  collection, doc, setDoc, deleteDoc, onSnapshot
} from 'firebase/firestore';
import {
  Users, UserPlus, KeyRound, ArrowRightCircle, ChevronUp, ChevronDown,
  Sparkles, FileText, Upload, Download, Trash2, Check, X, Eye, EyeOff,
  Calendar, AlertTriangle, Calculator, Copy, Printer, FileSpreadsheet,
  ShieldCheck, Clock, Wallet, Building2, Plus, ArrowLeft, ExternalLink,
  CheckCircle2, Briefcase
} from 'lucide-react';

export const TEACHER_HR_COLLECTION = 'academy_teacher_hr_v1';
export const TEACHER_FILES_COLLECTION = 'academy_teacher_files_v1';
export const TEACHER_PAYROLL_COLLECTION = 'academy_teacher_payroll_v1';

const PAY_TYPES = [
  { key: 'fixed', label: '고정 월급제' },
  { key: 'hourly', label: '시급제' },
  { key: 'ratio', label: '비율제 (수강료 연동)' }
];

const TAX_TYPES = [
  {
    key: 'freelancer_33',
    label: '사업소득 3.3% (보험 미가입)',
    hint: '소득세 3.0% + 지방소득세 0.3%만 공제 (4대보험 미가입)'
  },
  {
    key: 'emp_industrial',
    label: '고용·산재보험만 (근로소득)',
    hint: '국민·건강 제외 · 고용보험 0.9% + 근로소득세 공제 · 산재보험은 학원 100% 부담(공제 0원)'
  },
  {
    key: 'freelancer_33_emp',
    label: '사업소득 3.3% + 고용·산재보험',
    hint: '사업소득 3.3% + 고용보험 0.9% 공제 · 산재보험은 학원 100% 부담(공제 0원)'
  },
  {
    key: 'insurance_4',
    label: '4대보험 전체 (국민·건강·고용·산재)',
    hint: '근로소득세 + 국민 4.5% + 건강 3.545% + 장기요양 + 고용 0.9% · 산재 학원부담'
  },
  {
    key: 'ultra_short',
    label: '초단시간 (주 15h 미만 · 3개월↑ 고용)',
    hint: '근속 3개월 미만 공제 없음 · 3개월 이상 근무 시 고용보험 0.9% 자동 적용 · 산재 학원부담'
  },
  {
    key: 'custom_ins',
    label: '직접 선택 (세금·보험 개별 조합)',
    hint: '소득세 유형과 가입 보험(국민·건강·고용·산재)을 개별로 자유롭게 선택합니다'
  }
];

const DEFAULT_CUSTOM_TAX_CONFIG = {
  incomeMode: 'earned', // 'earned' | 'business_33' | 'none'
  pension: false,
  health: false,
  employment: true,
  industrial: true
};

const getTaxTypeLabel = (entry) => {
  const key = entry?.taxType || 'freelancer_33';
  if (key === 'custom_ins') {
    const cfg = { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(entry?.customTaxConfig || {}) };
    const incTxt = cfg.incomeMode === 'business_33' ? '3.3%' : cfg.incomeMode === 'none' ? '세금없음' : '근로소득';
    const insList = [];
    if (cfg.pension) insList.push('국민');
    if (cfg.health) insList.push('건강');
    if (cfg.employment) insList.push('고용');
    if (cfg.industrial) insList.push('산재');
    return `직접선택 (${incTxt}${insList.length > 0 ? ` · ${insList.join('·')}` : ' · 보험없음'})`;
  }
  return TAX_TYPES.find(t => t.key === key)?.label || key;
};

const REQUIRED_DOC_ITEMS = [
  { key: 'contract', label: '근로계약서 / 위촉계약서', hasExpiry: true, required: true },
  { key: 'crimeCheck', label: '성범죄·아동학대 경력조회 동의서 및 회신서', hasDate: true, dateLabel: '조회일', required: true },
  { key: 'eduNotice', label: '교육청 강사 채용·해임 통보서 사본', hasDate: true, dateLabel: '통보일', required: true },
  { key: 'idBank', label: '신분증·통장 사본', required: true },
  { key: 'education', label: '최종학력(또는 재학) 증명서', required: true }
];

const LEAVE_TYPES = [
  { key: '연차', daysDefault: 1, isAnnual: true, badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  { key: '월차', daysDefault: 1, isAnnual: true, badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { key: '반차', daysDefault: 0.5, isAnnual: true, badge: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  { key: '병가', daysDefault: 1, isAnnual: false, badge: 'bg-amber-100 text-amber-900 border-amber-200' },
  { key: '휴강', daysDefault: 1, isAnnual: false, badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: '결근', daysDefault: 1, isAnnual: false, badge: 'bg-rose-100 text-rose-800 border-rose-200' }
];

const DEFAULT_HR_PROFILE = {
  hireDate: '',
  resignDate: '',
  workDays: '',
  subjects: '초등·중등 수학',
  phone: '',
  bankName: '',
  bankAccount: '',
  accountHolder: '',
  rrn: '',
  memo: '',
  payType: 'fixed',
  baseSalary: 0,
  hourlyRate: 0,
  defaultMonthlyHours: 0,
  ratioPercent: 45,
  avgTuitionPerStudent: 250000,
  weeklyHours: 15,
  taxType: 'freelancer_33',
  customTaxConfig: { ...DEFAULT_CUSTOM_TAX_CONFIG },
  nonTaxMealDefault: 0,
  payDay: 10,
  docs: {
    contract: { checked: false, contractType: '프리랜서 위촉계약서', expiryDate: '', memo: '' },
    crimeCheck: { checked: false, date: '', memo: '' },
    eduNotice: { checked: false, date: '', memo: '' },
    idBank: { checked: false, memo: '' },
    education: { checked: false, memo: '' }
  },
  certificates: [],
  leaves: []
};

const fmtWon = (n) => `${Math.round(Number(n) || 0).toLocaleString('ko-KR')}원`;
const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('ko-KR');

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getCurrentMonthStr = () => getTodayStr().slice(0, 7);

const diffDaysBetween = (startStr, endStr) => {
  if (!startStr || !endStr) return null;
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  return Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
};

const addDaysToDateStr = (dateStr, days) => {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const addMonthsToDateStr = (dateStr, months) => {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const maskRrn = (raw) => {
  const s = (raw || '').trim();
  if (!s) return '-';
  if (s.includes('-')) {
    const [a, b] = s.split('-');
    return `${a}-${b ? b.slice(0, 1) + '******' : '*******'}`;
  }
  if (s.length >= 7) return `${s.slice(0, 6)}-${s.slice(6, 7)}******`;
  return s;
};

const estimateMonthlyIncomeTax = (taxablePay) => {
  if (taxablePay <= 1060000) return 0;
  if (taxablePay <= 1500000) return Math.floor((taxablePay - 1060000) * 0.025 / 10) * 10;
  if (taxablePay <= 2500000) return Math.floor((11000 + (taxablePay - 1500000) * 0.045) / 10) * 10;
  if (taxablePay <= 4000000) return Math.floor((56000 + (taxablePay - 2500000) * 0.08) / 10) * 10;
  return Math.floor((176000 + (taxablePay - 4000000) * 0.13) / 10) * 10;
};

const computePayrollTotals = (entry, serviceDays = 0) => {
  const basePay = Number(entry.basePay) || 0;
  const vacationSpecialPay = Number(entry.vacationSpecialPay) || 0;
  const makeupSubPay = Number(entry.makeupSubPay) || 0;
  const otherAllowance = Number(entry.otherAllowance) || 0;
  const nonTaxMeal = Math.min(200000, Math.max(0, Number(entry.nonTaxMeal) || 0));
  const absenceDeduction = Math.max(0, Number(entry.absenceDeduction) || 0);
  const otherDeduction = Math.max(0, Number(entry.otherDeduction) || 0);

  const grossPay = Math.max(
    0,
    basePay + vacationSpecialPay + makeupSubPay + otherAllowance + nonTaxMeal - absenceDeduction
  );
  const taxablePay = Math.max(0, grossPay - nonTaxMeal);

  let incomeTax = Number(entry.incomeTax) || 0;
  let localTax = Number(entry.localTax) || 0;
  let nationalPension = Number(entry.nationalPension) || 0;
  let healthInsurance = Number(entry.healthInsurance) || 0;
  let longTermCare = Number(entry.longTermCare) || 0;
  let employmentInsurance = Number(entry.employmentInsurance) || 0;

  if (entry.autoCalcTax !== false) {
    if (entry.taxType === 'freelancer_33') {
      incomeTax = Math.floor((grossPay * 0.03) / 10) * 10;
      localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
      nationalPension = 0;
      healthInsurance = 0;
      longTermCare = 0;
      employmentInsurance = 0;
    } else if (entry.taxType === 'emp_industrial') {
      nationalPension = 0;
      healthInsurance = 0;
      longTermCare = 0;
      employmentInsurance = Math.floor((taxablePay * 0.009) / 10) * 10;
      incomeTax = estimateMonthlyIncomeTax(taxablePay);
      localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
    } else if (entry.taxType === 'freelancer_33_emp') {
      nationalPension = 0;
      healthInsurance = 0;
      longTermCare = 0;
      employmentInsurance = Math.floor((taxablePay * 0.009) / 10) * 10;
      incomeTax = Math.floor((grossPay * 0.03) / 10) * 10;
      localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
    } else if (entry.taxType === 'insurance_4') {
      nationalPension = Math.floor((taxablePay * 0.045) / 10) * 10;
      healthInsurance = Math.floor((taxablePay * 0.03545) / 10) * 10;
      longTermCare = Math.floor((healthInsurance * 0.1295) / 10) * 10;
      employmentInsurance = Math.floor((taxablePay * 0.009) / 10) * 10;
      incomeTax = estimateMonthlyIncomeTax(taxablePay);
      localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
    } else if (entry.taxType === 'ultra_short') {
      nationalPension = 0;
      healthInsurance = 0;
      longTermCare = 0;
      employmentInsurance = serviceDays >= 90 ? Math.floor((taxablePay * 0.009) / 10) * 10 : 0;
      incomeTax = 0;
      localTax = 0;
    } else if (entry.taxType === 'custom_ins') {
      const cfg = { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(entry.customTaxConfig || {}) };
      nationalPension = cfg.pension ? Math.floor((taxablePay * 0.045) / 10) * 10 : 0;
      healthInsurance = cfg.health ? Math.floor((taxablePay * 0.03545) / 10) * 10 : 0;
      longTermCare = cfg.health ? Math.floor((healthInsurance * 0.1295) / 10) * 10 : 0;
      employmentInsurance = cfg.employment ? Math.floor((taxablePay * 0.009) / 10) * 10 : 0;
      if (cfg.incomeMode === 'business_33') {
        incomeTax = Math.floor((grossPay * 0.03) / 10) * 10;
        localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
      } else if (cfg.incomeMode === 'earned') {
        incomeTax = estimateMonthlyIncomeTax(taxablePay);
        localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
      } else {
        incomeTax = 0;
        localTax = 0;
      }
    }
  }

  const insuranceTotal = nationalPension + healthInsurance + longTermCare + employmentInsurance;
  const taxTotal = incomeTax + localTax;
  const totalDeduction = taxTotal + insuranceTotal + otherDeduction;
  const netPay = Math.max(0, grossPay - totalDeduction);

  return {
    grossPay,
    taxablePay,
    nonTaxMeal,
    incomeTax,
    localTax,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    insuranceTotal,
    taxTotal,
    otherDeduction,
    totalDeduction,
    netPay
  };
};

const compressImageFileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1600;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function StaffHrPage({
  db,
  isDirector,
  onClose,
  showToast,
  pins,
  onOpenPinModal,
  staffProfiles,
  activeStaffProfiles,
  retiredStaffProfiles,
  activeStaffNames,
  STAFF_COLOR_PALETTES,
  STAFF_PALETTE_MAP,
  prospectiveDraftTeachers,
  staffWorkloadStats,
  newStaffName,
  setNewStaffName,
  newStaffColor,
  setNewStaffColor,
  newStaffPin,
  setNewStaffPin,
  newStaffLinkDraft,
  setNewStaffLinkDraft,
  editingStaffPinName,
  setEditingStaffPinName,
  editingStaffPinValue,
  setEditingStaffPinValue,
  editingStaffColorName,
  setEditingStaffColorName,
  handoverFromTeacher,
  setHandoverFromTeacher,
  handoverToTeacher,
  setHandoverToTeacher,
  handoverIncludeStudents,
  setHandoverIncludeStudents,
  handoverIncludeMakeups,
  setHandoverIncludeMakeups,
  handoverIncludeWaitlist,
  setHandoverIncludeWaitlist,
  handoverBusy,
  handleAddStaff,
  handleMoveStaffOrder,
  handleChangeStaffColor,
  handleSaveStaffPin,
  handleRetireStaff,
  handleRestoreStaff,
  handleBulkHandoverStudents,
  accountSubTab,
  setAccountSubTab
}) {
  const [sectionTab, setSectionTab] = useState('profile');

  const [hrMap, setHrMap] = useState({});
  const [filesList, setFilesList] = useState([]);
  const [payrollMap, setPayrollMap] = useState({});

  const managedTeachers = useMemo(
    () => staffProfiles.filter(p => p.name !== '원장'),
    [staffProfiles]
  );
  const activeTeachersOnly = useMemo(
    () => activeStaffProfiles.filter(p => p.name !== '원장'),
    [activeStaffProfiles]
  );

  const [selectedTeacher, setSelectedTeacher] = useState(() => activeTeachersOnly[0]?.name || managedTeachers[0]?.name || '');
  const [hrDraft, setHrDraft] = useState(null);
  const [hrSaving, setHrSaving] = useState(false);
  const [showRrnFull, setShowRrnFull] = useState(false);

  const [uploadingCategory, setUploadingCategory] = useState('');
  const [linkModalCategory, setLinkModalCategory] = useState('');
  const [linkFileName, setLinkFileName] = useState('');
  const [linkFileUrl, setLinkFileUrl] = useState('');

  const [certType, setCertType] = useState('재직증명서');
  const [certDate, setCertDate] = useState(getTodayStr());
  const [certPurpose, setCertPurpose] = useState('');

  const [leaveTeacher, setLeaveTeacher] = useState('');
  const [leaveDate, setLeaveDate] = useState(getTodayStr());
  const [leaveType, setLeaveType] = useState('연차');
  const [leaveDays, setLeaveDays] = useState(1);
  const [leaveNote, setLeaveNote] = useState('');

  const [payrollMonth, setPayrollMonth] = useState(getCurrentMonthStr());
  const [editingPayrollTeacher, setEditingPayrollTeacher] = useState('');
  const [payrollDraft, setPayrollDraft] = useState(null);
  const [payslipPreview, setPayslipPreview] = useState(null);
  const [taxShowFullRrn, setTaxShowFullRrn] = useState(false);

  useEffect(() => {
    if (!isDirector) return;
    const unsubHr = onSnapshot(collection(db, TEACHER_HR_COLLECTION), (snap) => {
      const next = {};
      snap.forEach(d => { next[d.id] = d.data(); });
      setHrMap(next);
    }, () => {});
    const unsubFiles = onSnapshot(collection(db, TEACHER_FILES_COLLECTION), (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));
      setFilesList(list);
    }, () => {});
    const unsubPayroll = onSnapshot(collection(db, TEACHER_PAYROLL_COLLECTION), (snap) => {
      const next = {};
      snap.forEach(d => { next[d.id] = { id: d.id, ...d.data() }; });
      setPayrollMap(next);
    }, () => {});
    return () => {
      unsubHr();
      unsubFiles();
      unsubPayroll();
    };
  }, [db, isDirector]);

  useEffect(() => {
    if (!selectedTeacher || !managedTeachers.some(t => t.name === selectedTeacher)) {
      setSelectedTeacher(activeTeachersOnly[0]?.name || managedTeachers[0]?.name || '');
    }
  }, [managedTeachers, activeTeachersOnly, selectedTeacher]);

  const getMergedHr = (tName) => {
    const raw = hrMap[tName] || {};
    return {
      ...DEFAULT_HR_PROFILE,
      ...raw,
      docs: {
        contract: { ...DEFAULT_HR_PROFILE.docs.contract, ...(raw.docs?.contract || {}) },
        crimeCheck: { ...DEFAULT_HR_PROFILE.docs.crimeCheck, ...(raw.docs?.crimeCheck || {}) },
        eduNotice: { ...DEFAULT_HR_PROFILE.docs.eduNotice, ...(raw.docs?.eduNotice || {}) },
        idBank: { ...DEFAULT_HR_PROFILE.docs.idBank, ...(raw.docs?.idBank || {}) },
        education: { ...DEFAULT_HR_PROFILE.docs.education, ...(raw.docs?.education || {}) }
      },
      certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
      leaves: Array.isArray(raw.leaves) ? raw.leaves : []
    };
  };

  useEffect(() => {
    if (selectedTeacher) {
      setHrDraft(getMergedHr(selectedTeacher));
      setShowRrnFull(false);
    } else {
      setHrDraft(null);
    }
  }, [selectedTeacher, hrMap]);

  const todayStr = getTodayStr();

  const laborMetricsByTeacher = useMemo(() => {
    const map = {};
    managedTeachers.forEach(prof => {
      const tName = prof.name;
      const hr = getMergedHr(tName);
      const endDate = hr.resignDate || todayStr;
      const serviceDays = hr.hireDate ? Math.max(0, diffDaysBetween(hr.hireDate, endDate) ?? 0) : 0;
      const serviceYears = serviceDays / 365;
      const weeklyHours = Number(hr.weeklyHours) || 0;
      const isOver15h = weeklyHours >= 15;
      const isSeveranceEligible = Boolean(hr.hireDate) && isOver15h && serviceDays >= 365;
      const isSeverancePending = Boolean(hr.hireDate) && isOver15h && serviceDays < 365;

      const teacherPayrolls = Object.values(payrollMap)
        .filter(p => p.teacherName === tName)
        .sort((a, b) => (b.yearMonth || '').localeCompare(a.yearMonth || ''));
      const recent3 = teacherPayrolls.slice(0, 3);
      let avgMonthlyWage = 0;
      if (recent3.length > 0) {
        const sum = recent3.reduce((acc, p) => acc + computePayrollTotals(p, serviceDays).grossPay, 0);
        avgMonthlyWage = Math.round(sum / recent3.length);
      } else if (hr.payType === 'fixed') {
        avgMonthlyWage = (Number(hr.baseSalary) || 0) + (Number(hr.nonTaxMealDefault) || 0);
      } else if (hr.payType === 'hourly') {
        avgMonthlyWage = (Number(hr.hourlyRate) || 0) * (Number(hr.defaultMonthlyHours) || Math.round(weeklyHours * 4.345));
      } else if (hr.payType === 'ratio') {
        const stuCnt = (staffWorkloadStats[tName]?.students || []).length;
        avgMonthlyWage = Math.round(stuCnt * (Number(hr.avgTuitionPerStudent) || 250000) * ((Number(hr.ratioPercent) || 45) / 100));
      }

      const estimatedSeverance = isOver15h && hr.hireDate ? Math.round(avgMonthlyWage * serviceYears) : 0;
      const monthlyReserve = isOver15h && prof.active !== false ? Math.round(avgMonthlyWage / 12) : 0;

      const oneYearDate = hr.hireDate ? addDaysToDateStr(hr.hireDate, 365) : '';
      const dDayOneYear = oneYearDate ? diffDaysBetween(todayStr, oneYearDate) : null;

      const contractExpiry = hr.docs?.contract?.expiryDate || '';
      const dDayContract = contractExpiry ? diffDaysBetween(todayStr, contractExpiry) : null;

      const threeMonthDate = hr.hireDate ? addMonthsToDateStr(hr.hireDate, 3) : '';
      const dDayThreeMonths = threeMonthDate ? diffDaysBetween(todayStr, threeMonthDate) : null;

      let accruedAnnualDays = 0;
      if (hr.hireDate && isOver15h) {
        if (serviceDays < 365) {
          accruedAnnualDays = Math.min(11, Math.floor(serviceDays / 30));
        } else {
          const extraYears = Math.floor((serviceDays / 365 - 1) / 2);
          accruedAnnualDays = Math.min(25, 15 + Math.max(0, extraYears));
        }
      }
      const leaves = hr.leaves || [];
      const usedAnnualDays = leaves
        .filter(lv => ['연차', '월차', '반차'].includes(lv.type))
        .reduce((acc, lv) => acc + (Number(lv.days) || 0), 0);
      const remainingAnnualDays = Math.max(0, accruedAnnualDays - usedAnnualDays);

      const missingDocs = REQUIRED_DOC_ITEMS.filter(item => !hr.docs?.[item.key]?.checked);

      map[tName] = {
        hr,
        active: prof.active !== false,
        serviceDays,
        serviceYears,
        weeklyHours,
        isOver15h,
        isSeveranceEligible,
        isSeverancePending,
        avgMonthlyWage,
        estimatedSeverance,
        monthlyReserve,
        oneYearDate,
        dDayOneYear,
        contractExpiry,
        dDayContract,
        threeMonthDate,
        dDayThreeMonths,
        accruedAnnualDays,
        usedAnnualDays,
        remainingAnnualDays,
        leaves,
        missingDocs
      };
    });
    return map;
  }, [managedTeachers, hrMap, payrollMap, staffWorkloadStats, todayStr]);

  const dDayAlerts = useMemo(() => {
    const alerts = [];
    managedTeachers.forEach(prof => {
      if (prof.active === false) return;
      const m = laborMetricsByTeacher[prof.name];
      if (!m) return;
      if (m.dDayContract !== null && m.dDayContract <= 30) {
        alerts.push({
          id: `exp_${prof.name}`,
          severity: m.dDayContract <= 7 ? 'high' : 'medium',
          teacher: prof.name,
          badge: m.dDayContract < 0 ? `만료 ${Math.abs(m.dDayContract)}일 경과` : m.dDayContract === 0 ? '오늘 만료' : `D-${m.dDayContract}`,
          title: `계약서 만료 (${m.contractExpiry})`,
          tab: 'profile'
        });
      }
      if (m.isOver15h && m.dDayOneYear !== null && m.dDayOneYear <= 60 && m.dDayOneYear >= -14) {
        alerts.push({
          id: `yr1_${prof.name}`,
          severity: m.dDayOneYear <= 14 ? 'high' : 'info',
          teacher: prof.name,
          badge: m.dDayOneYear < 0 ? '1년 도래 완료' : m.dDayOneYear === 0 ? '오늘 1주년' : `D-${m.dDayOneYear}`,
          title: `입사 1주년 · 퇴직금 발생 시점 (${m.oneYearDate})`,
          tab: 'labor'
        });
      }
      if (!m.isOver15h && m.hr.hireDate && m.dDayThreeMonths !== null && m.dDayThreeMonths <= 20 && m.dDayThreeMonths >= -30) {
        alerts.push({
          id: `m3_${prof.name}`,
          severity: 'medium',
          teacher: prof.name,
          badge: m.dDayThreeMonths <= 0 ? '3개월 도달' : `D-${m.dDayThreeMonths}`,
          title: `초단시간 3개월 도래 · 고용보험 신고 확인 (${m.threeMonthDate})`,
          tab: 'labor'
        });
      }
      if (m.hr.hireDate && m.missingDocs.length > 0) {
        const critical = m.missingDocs.filter(d => ['crimeCheck', 'eduNotice', 'contract'].includes(d.key));
        if (critical.length > 0) {
          alerts.push({
            id: `doc_${prof.name}`,
            severity: 'low',
            teacher: prof.name,
            badge: `서류 ${critical.length}건 미체크`,
            title: `필수 서류 확인: ${critical.map(d => d.label.split(' ')[0]).join(', ')}`,
            tab: 'profile'
          });
        }
      }
    });
    const order = { high: 0, medium: 1, info: 2, low: 3 };
    return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
  }, [managedTeachers, laborMetricsByTeacher]);

  const totalMonthlyReserve = useMemo(
    () => activeTeachersOnly.reduce((acc, p) => acc + (laborMetricsByTeacher[p.name]?.monthlyReserve || 0), 0),
    [activeTeachersOnly, laborMetricsByTeacher]
  );

  const totalEstimatedSeverance = useMemo(
    () => activeTeachersOnly.reduce((acc, p) => acc + (laborMetricsByTeacher[p.name]?.estimatedSeverance || 0), 0),
    [activeTeachersOnly, laborMetricsByTeacher]
  );

  const handleSaveHrProfile = async (e) => {
    e?.preventDefault();
    if (!selectedTeacher || !hrDraft) return;
    setHrSaving(true);
    try {
      await setDoc(doc(db, TEACHER_HR_COLLECTION, selectedTeacher), {
        ...hrDraft,
        teacherName: selectedTeacher,
        baseSalary: Number(hrDraft.baseSalary) || 0,
        hourlyRate: Number(hrDraft.hourlyRate) || 0,
        defaultMonthlyHours: Number(hrDraft.defaultMonthlyHours) || 0,
        ratioPercent: Number(hrDraft.ratioPercent) || 0,
        avgTuitionPerStudent: Number(hrDraft.avgTuitionPerStudent) || 0,
        weeklyHours: Number(hrDraft.weeklyHours) || 0,
        nonTaxMealDefault: Math.min(200000, Math.max(0, Number(hrDraft.nonTaxMealDefault) || 0)),
        payDay: Math.min(31, Math.max(1, Number(hrDraft.payDay) || 10)),
        updatedAt: Date.now()
      }, { merge: true });
      showToast(`[${selectedTeacher}] 인사·서류·급여 기본 정보가 저장되었습니다.`);
    } finally {
      setHrSaving(false);
    }
  };

  const handleUploadTeacherFile = async (category, file) => {
    if (!selectedTeacher || !file) return;
    setUploadingCategory(category);
    try {
      let dataUrl = '';
      if (file.type.startsWith('image/')) {
        dataUrl = await compressImageFileToDataUrl(file);
      } else {
        if (file.size > 700 * 1024) {
          alert('PDF/문서 파일은 700KB 이하만 직접 첨부할 수 있습니다.\n용량이 큰 파일은 구글 드라이브에 올린 뒤 [링크 첨부] 버튼을 이용해 주세요.');
          return;
        }
        dataUrl = await readFileAsDataUrl(file);
      }
      if (dataUrl.length > 950000) {
        alert('압축 후 용량이 초과되었습니다. 더 작은 파일이나 [링크 첨부]를 이용해 주세요.');
        return;
      }
      const fileId = `tf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, TEACHER_FILES_COLLECTION, fileId), {
        teacherName: selectedTeacher,
        category,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
        externalUrl: '',
        uploadedAt: Date.now()
      });
      if (hrDraft?.docs?.[category] && !hrDraft.docs[category].checked) {
        const nextDraft = {
          ...hrDraft,
          docs: {
            ...hrDraft.docs,
            [category]: { ...hrDraft.docs[category], checked: true }
          }
        };
        setHrDraft(nextDraft);
        await setDoc(doc(db, TEACHER_HR_COLLECTION, selectedTeacher), {
          docs: nextDraft.docs,
          updatedAt: Date.now()
        }, { merge: true });
      }
      showToast(`[${selectedTeacher}] '${file.name}' 파일이 업로드되었습니다.`);
    } finally {
      setUploadingCategory('');
    }
  };

  const handleSaveExternalFileLink = async (e) => {
    e.preventDefault();
    if (!selectedTeacher || !linkModalCategory || !linkFileUrl.trim()) return;
    const fileId = `tf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const cleanUrl = linkFileUrl.trim();
    const cleanName = linkFileName.trim() || '외부 링크 문서';
    await setDoc(doc(db, TEACHER_FILES_COLLECTION, fileId), {
      teacherName: selectedTeacher,
      category: linkModalCategory,
      fileName: cleanName,
      mimeType: 'text/url',
      sizeBytes: 0,
      dataUrl: '',
      externalUrl: cleanUrl,
      uploadedAt: Date.now()
    });
    if (hrDraft?.docs?.[linkModalCategory] && !hrDraft.docs[linkModalCategory].checked) {
      const nextDraft = {
        ...hrDraft,
        docs: {
          ...hrDraft.docs,
          [linkModalCategory]: { ...hrDraft.docs[linkModalCategory], checked: true }
        }
      };
      setHrDraft(nextDraft);
      await setDoc(doc(db, TEACHER_HR_COLLECTION, selectedTeacher), {
        docs: nextDraft.docs,
        updatedAt: Date.now()
      }, { merge: true });
    }
    setLinkModalCategory('');
    setLinkFileName('');
    setLinkFileUrl('');
    showToast(`[${selectedTeacher}] 서류 링크가 등록되었습니다.`);
  };

  const handleDeleteTeacherFile = async (fItem) => {
    if (!window.confirm(`'${fItem.fileName}' 파일을 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, TEACHER_FILES_COLLECTION, fItem.id));
    showToast('첨부 파일이 삭제되었습니다.');
  };

  const handleAddCertificate = async (e) => {
    e.preventDefault();
    if (!selectedTeacher || !hrDraft) return;
    const newCert = {
      id: `cert_${Date.now()}`,
      type: certType,
      issuedDate: certDate || getTodayStr(),
      purpose: certPurpose.trim() || '일반 제출용'
    };
    const nextCerts = [newCert, ...(hrDraft.certificates || [])];
    const nextDraft = { ...hrDraft, certificates: nextCerts };
    setHrDraft(nextDraft);
    await setDoc(doc(db, TEACHER_HR_COLLECTION, selectedTeacher), {
      certificates: nextCerts,
      updatedAt: Date.now()
    }, { merge: true });
    setCertPurpose('');
    showToast(`[${selectedTeacher}] ${certType} 발급 이력이 기록되었습니다.`);
  };

  const handleDeleteCertificate = async (certId) => {
    if (!selectedTeacher || !hrDraft) return;
    const nextCerts = (hrDraft.certificates || []).filter(c => c.id !== certId);
    setHrDraft({ ...hrDraft, certificates: nextCerts });
    await setDoc(doc(db, TEACHER_HR_COLLECTION, selectedTeacher), {
      certificates: nextCerts,
      updatedAt: Date.now()
    }, { merge: true });
    showToast('발급 이력이 삭제되었습니다.');
  };

  const handleAddLeaveRecord = async (e) => {
    e.preventDefault();
    const targetT = leaveTeacher || activeTeachersOnly[0]?.name;
    if (!targetT) return;
    const hr = getMergedHr(targetT);
    const newLeave = {
      id: `lv_${Date.now()}`,
      date: leaveDate || getTodayStr(),
      type: leaveType,
      days: Number(leaveDays) || 1,
      note: leaveNote.trim()
    };
    const nextLeaves = [newLeave, ...(hr.leaves || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    await setDoc(doc(db, TEACHER_HR_COLLECTION, targetT), {
      leaves: nextLeaves,
      updatedAt: Date.now()
    }, { merge: true });
    setLeaveNote('');
    showToast(`[${targetT}] ${leaveType} (${newLeave.days}일) 기록이 추가되었습니다.`);
  };

  const handleDeleteLeaveRecord = async (targetT, leaveId) => {
    const hr = getMergedHr(targetT);
    const nextLeaves = (hr.leaves || []).filter(l => l.id !== leaveId);
    await setDoc(doc(db, TEACHER_HR_COLLECTION, targetT), {
      leaves: nextLeaves,
      updatedAt: Date.now()
    }, { merge: true });
    showToast('휴가·결근 기록이 삭제되었습니다.');
  };

  const buildDefaultPayrollForTeacher = (tName, monthStr) => {
    const docId = `${monthStr}_${tName}`;
    if (payrollMap[docId]) return { ...payrollMap[docId] };
    const hr = getMergedHr(tName);
    const stuCnt = (staffWorkloadStats[tName]?.students || []).length;
    const ratioTotalTuition = stuCnt * (Number(hr.avgTuitionPerStudent) || 250000);
    let basePay = Number(hr.baseSalary) || 0;
    const workedHours = Number(hr.defaultMonthlyHours) || Math.round((Number(hr.weeklyHours) || 0) * 4.345);
    if (hr.payType === 'hourly') {
      basePay = Math.round((Number(hr.hourlyRate) || 0) * workedHours);
    } else if (hr.payType === 'ratio') {
      basePay = Math.round(ratioTotalTuition * ((Number(hr.ratioPercent) || 45) / 100));
    }
    const payDayNum = String(Math.min(28, Math.max(1, Number(hr.payDay) || 10))).padStart(2, '0');
    return {
      yearMonth: monthStr,
      teacherName: tName,
      payType: hr.payType || 'fixed',
      taxType: hr.taxType || 'freelancer_33',
      customTaxConfig: { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(hr.customTaxConfig || {}) },
      weeklyHours: Number(hr.weeklyHours) || 15,
      basePay,
      hourlyRate: Number(hr.hourlyRate) || 0,
      workedHours,
      ratioStudentCount: stuCnt,
      ratioTotalTuition,
      ratioPercent: Number(hr.ratioPercent) || 45,
      vacationSpecialPay: 0,
      makeupSubPay: 0,
      otherAllowance: 0,
      nonTaxMeal: Number(hr.nonTaxMealDefault) || 0,
      absenceDeduction: 0,
      autoCalcTax: true,
      incomeTax: 0,
      localTax: 0,
      nationalPension: 0,
      healthInsurance: 0,
      longTermCare: 0,
      employmentInsurance: 0,
      otherDeduction: 0,
      payDate: `${monthStr}-${payDayNum}`,
      paid: false,
      memo: ''
    };
  };

  const openPayrollEditor = (tName) => {
    setEditingPayrollTeacher(tName);
    setPayrollDraft(buildDefaultPayrollForTeacher(tName, payrollMonth));
  };

  const handleSavePayroll = async (e) => {
    e?.preventDefault();
    if (!editingPayrollTeacher || !payrollDraft) return;
    const serviceDays = laborMetricsByTeacher[editingPayrollTeacher]?.serviceDays || 0;
    const calc = computePayrollTotals(payrollDraft, serviceDays);
    const docId = `${payrollMonth}_${editingPayrollTeacher}`;
    await setDoc(doc(db, TEACHER_PAYROLL_COLLECTION, docId), {
      ...payrollDraft,
      yearMonth: payrollMonth,
      teacherName: editingPayrollTeacher,
      incomeTax: calc.incomeTax,
      localTax: calc.localTax,
      nationalPension: calc.nationalPension,
      healthInsurance: calc.healthInsurance,
      longTermCare: calc.longTermCare,
      employmentInsurance: calc.employmentInsurance,
      grossPay: calc.grossPay,
      totalDeduction: calc.totalDeduction,
      netPay: calc.netPay,
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`[${editingPayrollTeacher}] ${payrollMonth} 급여 정산이 저장되었습니다.`);
    setEditingPayrollTeacher('');
    setPayrollDraft(null);
  };

  const handleTogglePayrollPaid = async (tName) => {
    const docId = `${payrollMonth}_${tName}`;
    const existing = payrollMap[docId] || buildDefaultPayrollForTeacher(tName, payrollMonth);
    const serviceDays = laborMetricsByTeacher[tName]?.serviceDays || 0;
    const calc = computePayrollTotals(existing, serviceDays);
    const nextPaid = !existing.paid;
    await setDoc(doc(db, TEACHER_PAYROLL_COLLECTION, docId), {
      ...existing,
      yearMonth: payrollMonth,
      teacherName: tName,
      incomeTax: calc.incomeTax,
      localTax: calc.localTax,
      nationalPension: calc.nationalPension,
      healthInsurance: calc.healthInsurance,
      longTermCare: calc.longTermCare,
      employmentInsurance: calc.employmentInsurance,
      grossPay: calc.grossPay,
      totalDeduction: calc.totalDeduction,
      netPay: calc.netPay,
      paid: nextPaid,
      paidAt: nextPaid ? Date.now() : 0,
      updatedAt: Date.now()
    }, { merge: true });
    showToast(nextPaid ? `[${tName}] ${payrollMonth} 급여 이체 완료 처리됨` : `[${tName}] 이체 완료 해제됨`);
  };

  const monthlyPayrollRows = useMemo(() => {
    const namesSet = new Set(activeTeachersOnly.map(p => p.name));
    Object.values(payrollMap).forEach(p => {
      if (p.yearMonth === payrollMonth && p.teacherName) namesSet.add(p.teacherName);
    });
    return Array.from(namesSet).map(tName => {
      const docId = `${payrollMonth}_${tName}`;
      const saved = Boolean(payrollMap[docId]);
      const data = saved ? payrollMap[docId] : buildDefaultPayrollForTeacher(tName, payrollMonth);
      const hr = getMergedHr(tName);
      const serviceDays = laborMetricsByTeacher[tName]?.serviceDays || 0;
      const calc = computePayrollTotals(data, serviceDays);
      return { teacherName: tName, saved, data, hr, calc };
    });
  }, [activeTeachersOnly, payrollMap, payrollMonth, hrMap, laborMetricsByTeacher]);

  const monthlyTotals = useMemo(() => {
    return monthlyPayrollRows.reduce(
      (acc, r) => ({
        grossPay: acc.grossPay + r.calc.grossPay,
        nonTaxMeal: acc.nonTaxMeal + r.calc.nonTaxMeal,
        taxTotal: acc.taxTotal + r.calc.taxTotal,
        insuranceTotal: acc.insuranceTotal + r.calc.insuranceTotal,
        totalDeduction: acc.totalDeduction + r.calc.totalDeduction,
        netPay: acc.netPay + r.calc.netPay,
        paidCount: acc.paidCount + (r.data.paid ? 1 : 0)
      }),
      { grossPay: 0, nonTaxMeal: 0, taxTotal: 0, insuranceTotal: 0, totalDeduction: 0, netPay: 0, paidCount: 0 }
    );
  }, [monthlyPayrollRows]);

  const copyPayslipText = async (row) => {
    const taxLabel = getTaxTypeLabel(row.data);
    const lines = [
      `[이화수풀림수학학원 ${payrollMonth} 급여명세서]`,
      `선생님: ${row.teacherName} (${taxLabel})`,
      `지급예정일: ${row.data.payDate || '-'}`,
      `──────────────────`,
      `■ 지급 내역`,
      `• 기본급: ${fmtWon(row.data.basePay)}`,
      Number(row.data.vacationSpecialPay) ? `• 방학 특강비: ${fmtWon(row.data.vacationSpecialPay)}` : null,
      Number(row.data.makeupSubPay) ? `• 보강·대강 수당: ${fmtWon(row.data.makeupSubPay)}` : null,
      Number(row.data.otherAllowance) ? `• 기타 수당: ${fmtWon(row.data.otherAllowance)}` : null,
      Number(row.calc.nonTaxMeal) ? `• 비과세 식대: ${fmtWon(row.calc.nonTaxMeal)}` : null,
      Number(row.data.absenceDeduction) ? `• 결근·조퇴 차감: -${fmtWon(row.data.absenceDeduction)}` : null,
      `▶ 세전 지급 합계: ${fmtWon(row.calc.grossPay)}`,
      ``,
      `■ 공제 내역`,
      row.calc.incomeTax ? `• 소득세: ${fmtWon(row.calc.incomeTax)}` : null,
      row.calc.localTax ? `• 지방소득세: ${fmtWon(row.calc.localTax)}` : null,
      row.calc.nationalPension ? `• 국민연금: ${fmtWon(row.calc.nationalPension)}` : null,
      row.calc.healthInsurance ? `• 건강보험: ${fmtWon(row.calc.healthInsurance)}` : null,
      row.calc.longTermCare ? `• 장기요양보험: ${fmtWon(row.calc.longTermCare)}` : null,
      row.calc.employmentInsurance ? `• 고용보험: ${fmtWon(row.calc.employmentInsurance)}` : null,
      row.calc.otherDeduction ? `• 기타 공제: ${fmtWon(row.calc.otherDeduction)}` : null,
      `▶ 공제 합계: ${fmtWon(row.calc.totalDeduction)}`,
      `──────────────────`,
      `★ 실수령액: ${fmtWon(row.calc.netPay)}`,
      row.hr.bankAccount ? `입금 계좌: ${row.hr.bankName || ''} ${row.hr.bankAccount} (${row.hr.accountHolder || row.teacherName})` : null,
      row.data.memo ? `비고: ${row.data.memo}` : null,
      ``,
      `항상 감사드립니다! 😊`
    ].filter(Boolean).join('\n');
    await navigator.clipboard.writeText(lines);
    showToast(`[${row.teacherName}] 카톡·문자 발송용 급여명세서가 복사되었습니다.`);
  };

  const printPayslipPdf = (row) => {
    const taxLabel = getTaxTypeLabel(row.data);
    const payLabel = PAY_TYPES.find(t => t.key === row.data.payType)?.label || row.data.payType;
    const w = window.open('', '_blank', 'width=760,height=920');
    if (!w) {
      alert('팝업이 차단되어 있습니다. 팝업 허용 후 다시 시도해 주세요.');
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8" /><title>${payrollMonth} 급여명세서 - ${row.teacherName}</title>
      <style>
        body { font-family: 'Malgun Gothic', -apple-system, sans-serif; color: #0f172a; padding: 36px; margin: 0; }
        .wrap { max-width: 680px; margin: 0 auto; border: 2px solid #1e293b; border-radius: 12px; padding: 28px; }
        h1 { text-align: center; font-size: 22px; margin: 0 0 6px; letter-spacing: 2px; }
        .sub { text-align: center; font-size: 13px; color: #475569; margin-bottom: 22px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 13px; }
        th, td { border: 1px solid #cbd5e1; padding: 9px 12px; }
        th { background: #f1f5f9; text-align: left; font-weight: 700; color: #334155; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        .net-box { background: #eef2ff; border: 2px solid #4f46e5; border-radius: 10px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
        .net-label { font-size: 15px; font-weight: 800; color: #312e81; }
        .net-val { font-size: 24px; font-weight: 900; color: #312e81; }
        .footer { margin-top: 26px; text-align: center; font-size: 12px; color: #64748b; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <div class="wrap">
        <h1>급 여 명 세 서</h1>
        <div class="sub">이화수풀림수학학원 · 귀속연월 ${payrollMonth}</div>
        <table>
          <tr><th style="width:18%">성명</th><td style="width:32%"><strong>${row.teacherName}</strong></td><th style="width:18%">지급일</th><td style="width:32%">${row.data.payDate || '-'}</td></tr>
          <tr><th>급여유형</th><td>${payLabel}</td><th>소득구분</th><td>${taxLabel}</td></tr>
          <tr><th>입금계좌</th><td colspan="3">${row.hr.bankName || ''} ${row.hr.bankAccount || '-'} ${row.hr.accountHolder ? `(${row.hr.accountHolder})` : ''}</td></tr>
        </table>
        <table>
          <thead><tr><th colspan="2" style="background:#e0e7ff;color:#1e1b4b">지급 항목</th><th colspan="2" style="background:#ffe4e6;color:#881337">공제 항목</th></tr></thead>
          <tbody>
            <tr><td>기본급</td><td class="num">${fmtWon(row.data.basePay)}</td><td>소득세</td><td class="num">${fmtWon(row.calc.incomeTax)}</td></tr>
            <tr><td>방학 특강비</td><td class="num">${fmtWon(row.data.vacationSpecialPay)}</td><td>지방소득세</td><td class="num">${fmtWon(row.calc.localTax)}</td></tr>
            <tr><td>보강·대강 수당</td><td class="num">${fmtWon(row.data.makeupSubPay)}</td><td>국민연금</td><td class="num">${fmtWon(row.calc.nationalPension)}</td></tr>
            <tr><td>기타 수당</td><td class="num">${fmtWon(row.data.otherAllowance)}</td><td>건강보험</td><td class="num">${fmtWon(row.calc.healthInsurance)}</td></tr>
            <tr><td>비과세 식대</td><td class="num">${fmtWon(row.calc.nonTaxMeal)}</td><td>장기요양보험</td><td class="num">${fmtWon(row.calc.longTermCare)}</td></tr>
            <tr><td>결근·조퇴 차감</td><td class="num">${Number(row.data.absenceDeduction) ? `-${fmtWon(row.data.absenceDeduction)}` : '0원'}</td><td>고용보험</td><td class="num">${fmtWon(row.calc.employmentInsurance)}</td></tr>
            <tr><td></td><td></td><td>기타 공제</td><td class="num">${fmtWon(row.calc.otherDeduction)}</td></tr>
            <tr><th>지급 합계 (세전)</th><th class="num">${fmtWon(row.calc.grossPay)}</th><th>공제 합계</th><th class="num">${fmtWon(row.calc.totalDeduction)}</th></tr>
          </tbody>
        </table>
        <div class="net-box"><span class="net-label">실수령액 (차인지급액)</span><span class="net-val">${fmtWon(row.calc.netPay)}</span></div>
        ${row.data.memo ? `<p style="font-size:12px;color:#475569;margin-top:14px;"><strong>비고:</strong> ${row.data.memo}</p>` : ''}
        <div class="footer">이화수풀림수학학원 · 본 명세서는 인쇄 창에서 'PDF로 저장'을 선택해 PDF로 보관하실 수 있습니다.</div>
      </div>
      <script>window.onload = function(){ window.print(); };</script>
    </body></html>`);
    w.document.close();
  };

  const copyTaxSummaryForAccountant = async (format = 'text') => {
    if (format === 'tsv') {
      const header = ['성명', '주민등록번호', '소득구분', '세전급여', '비과세식대', '소득세', '지방소득세', '4대보험합계', '총공제액', '실수령액', '지급일'].join('\t');
      const rows = monthlyPayrollRows.map(r => [
        r.teacherName,
        taxShowFullRrn ? (r.hr.rrn || '') : maskRrn(r.hr.rrn),
        getTaxTypeLabel(r.data),
        r.calc.grossPay,
        r.calc.nonTaxMeal,
        r.calc.incomeTax,
        r.calc.localTax,
        r.calc.insuranceTotal,
        r.calc.totalDeduction,
        r.calc.netPay,
        r.data.payDate || ''
      ].join('\t'));
      await navigator.clipboard.writeText([header, ...rows].join('\n'));
      showToast('엑셀 붙여넣기용 세무사 전달 표가 복사되었습니다.');
      return;
    }
    const lines = [
      `[이화수풀림수학학원 ${payrollMonth} 원천세 신고용 급여 내역]`,
      `총 인원: ${monthlyPayrollRows.length}명 | 세전합계: ${fmtWon(monthlyTotals.grossPay)} | 공제합계: ${fmtWon(monthlyTotals.totalDeduction)} | 실수령합계: ${fmtWon(monthlyTotals.netPay)}`,
      `──────────────────────────`,
      ...monthlyPayrollRows.map((r, i) => {
        const taxLabel = getTaxTypeLabel(r.data);
        const rrnTxt = taxShowFullRrn ? (r.hr.rrn || '미입력') : maskRrn(r.hr.rrn);
        return `${i + 1}. ${r.teacherName} (${rrnTxt}) | ${taxLabel}\n   세전 ${fmtWon(r.calc.grossPay)} (식대 ${fmtWon(r.calc.nonTaxMeal)}) / 공제 ${fmtWon(r.calc.totalDeduction)} [세금 ${fmtWon(r.calc.taxTotal)}, 4대보험 ${fmtWon(r.calc.insuranceTotal)}] / 실수령 ${fmtWon(r.calc.netPay)}`;
      })
    ].join('\n');
    await navigator.clipboard.writeText(lines);
    showToast('세무사 전달용 요약 문구가 복사되었습니다.');
  };

  const downloadTaxSummaryCsv = () => {
    const header = ['성명', '주민등록번호', '소득구분', '급여유형', '세전급여', '비과세식대', '소득세', '지방소득세', '국민연금', '건강보험', '장기요양', '고용보험', '기타공제', '총공제액', '실수령액', '은행', '계좌번호', '지급일', '이체완료'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const body = monthlyPayrollRows.map(r => [
      r.teacherName,
      taxShowFullRrn ? (r.hr.rrn || '') : maskRrn(r.hr.rrn),
      getTaxTypeLabel(r.data),
      PAY_TYPES.find(t => t.key === r.data.payType)?.label || r.data.payType,
      r.calc.grossPay,
      r.calc.nonTaxMeal,
      r.calc.incomeTax,
      r.calc.localTax,
      r.calc.nationalPension,
      r.calc.healthInsurance,
      r.calc.longTermCare,
      r.calc.employmentInsurance,
      r.calc.otherDeduction,
      r.calc.totalDeduction,
      r.calc.netPay,
      r.hr.bankName || '',
      r.hr.bankAccount || '',
      r.data.payDate || '',
      r.data.paid ? '완료' : '미완료'
    ].map(esc).join(','));
    const csv = '\uFEFF' + [header.map(esc).join(','), ...body].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `이화수풀림수학학원_${payrollMonth}_원천세_급여대장.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${payrollMonth} 세무 신고용 엑셀(CSV) 파일이 저장되었습니다.`);
  };

  const retiredWithRemaining = retiredStaffProfiles.filter(p => {
    const st = staffWorkloadStats[p.name];
    return st && (st.students.length + st.pendingMakeups.length + st.waitlistItems.length) > 0;
  });
  const activeUsedColors = new Set(activeStaffProfiles.map(p => p.color));
  const handoverCandidates = [
    ...retiredWithRemaining.map(p => ({ name: p.name, retired: true })),
    ...activeStaffProfiles.map(p => ({ name: p.name, retired: false }))
  ];
  const selectedFromStats = handoverFromTeacher
    ? (staffWorkloadStats[handoverFromTeacher] || { students: [], pendingMakeups: [], waitlistItems: [] })
    : { students: [], pendingMakeups: [], waitlistItems: [] };

  const selectedTeacherFiles = useMemo(
    () => filesList.filter(f => f.teacherName === selectedTeacher),
    [filesList, selectedTeacher]
  );

  if (!isDirector) return null;

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm">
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
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold">
                원장 전용
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2 pt-1">
              <Briefcase className="w-5 h-5 text-indigo-300" />
              선생님 통합 관리 (인사·서류 · 급여·세금 · 퇴직금·노무 · 계정)
            </h2>
            <p className="text-xs text-slate-300">
              강사 계정·인수인계부터 법정 서류함, 월별 급여 정산, 퇴직금·연차 자동 계산, 매월 10일 원천세 세무사 전달까지 한 곳에서 관리합니다.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-right">
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <div className="text-[10px] text-slate-300">재직 강사</div>
              <div className="text-base font-extrabold">{activeTeachersOnly.length}명</div>
            </div>
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <div className="text-[10px] text-indigo-200">월 퇴직충당금 합계</div>
              <div className="text-sm sm:text-base font-extrabold text-amber-300">{fmtWon(totalMonthlyReserve)}</div>
            </div>
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-emerald-200">{payrollMonth} 실수령 합계</div>
              <div className="text-sm sm:text-base font-extrabold text-emerald-300">{fmtWon(monthlyTotals.netPay)}</div>
            </div>
          </div>
        </div>

        {dDayAlerts.length > 0 && (
          <div className="mt-4 pt-3 border-t border-white/15 space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />노무 · 계약 · 서류 주요 알림 ({dDayAlerts.length}건)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dDayAlerts.slice(0, 6).map(al => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => {
                    setSelectedTeacher(al.teacher);
                    setSectionTab(al.tab);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                    al.severity === 'high'
                      ? 'bg-rose-500/25 border-rose-400/50 text-rose-100 hover:bg-rose-500/35'
                      : al.severity === 'medium'
                      ? 'bg-amber-500/25 border-amber-400/50 text-amber-100 hover:bg-amber-500/35'
                      : 'bg-white/10 border-white/20 text-slate-100 hover:bg-white/20'
                  }`}
                >
                  <span className="px-1.5 py-0.5 rounded bg-black/25 text-[10px]">{al.badge}</span>
                  <span>{al.teacher} · {al.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex items-center gap-1.5 overflow-x-auto shadow-2xs">
        {[
          { key: 'profile', label: '1. 강사 프로필·서류함', icon: ShieldCheck, active: 'bg-indigo-600 text-white' },
          { key: 'payroll', label: '2. 월별 급여 정산', icon: Wallet, active: 'bg-emerald-600 text-white' },
          { key: 'labor', label: '3. 퇴직금·노무 현황', icon: Calculator, active: 'bg-amber-500 text-white' },
          { key: 'tax', label: '4. 세무 신고 요약', icon: Building2, active: 'bg-violet-600 text-white' },
          { key: 'accounts', label: `계정·비밀번호·인수인계 (${activeStaffProfiles.length})`, icon: Users, active: 'bg-slate-900 text-white' }
        ].map(t => {
          const IconComp = t.icon;
          const isAct = sectionTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSectionTab(t.key)}
              className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                isAct ? `${t.active} shadow-xs` : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <IconComp className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
              {t.key === 'accounts' && retiredWithRemaining.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px]">
                  미이관 {retiredWithRemaining.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= 1. 강사 프로필 · 법정 서류함 ================= */}
      {sectionTab === 'profile' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-slate-500 mr-1">강사 선택:</span>
              {managedTeachers.map(prof => {
                const pal = STAFF_PALETTE_MAP[prof.color] || STAFF_COLOR_PALETTES[0];
                const isSel = selectedTeacher === prof.name;
                const missCnt = laborMetricsByTeacher[prof.name]?.missingDocs?.length || 0;
                return (
                  <button
                    key={`hr_t_${prof.name}`}
                    type="button"
                    onClick={() => setSelectedTeacher(prof.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all ${
                      isSel
                        ? `${pal.activeBtn} border-transparent shadow-xs`
                        : `${pal.badge} hover:opacity-85`
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isSel ? 'bg-white' : pal.swatch}`}></span>
                    <span>{prof.name}</span>
                    {prof.active === false && <span className="text-[10px] opacity-80">(퇴직)</span>}
                    {prof.active !== false && missCnt > 0 && (
                      <span className={`text-[10px] px-1 rounded ${isSel ? 'bg-white/25 text-white' : 'bg-white/80 text-rose-600'}`}>
                        서류-{missCnt}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => { setSectionTab('accounts'); setAccountSubTab('active'); }}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />신규 강사 추가
            </button>
          </div>

          {!selectedTeacher || !hrDraft ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
              등록된 강사가 없습니다. [계정·비밀번호·인수인계] 탭에서 강사를 먼저 추가해 주세요.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 좌측: 기본·정산 정보 & 급여·근로 조건 */}
              <form onSubmit={handleSaveHrProfile} className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <span>{selectedTeacher} 인사 · 정산 · 근로 조건</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        담당 학생 {(staffWorkloadStats[selectedTeacher]?.students || []).length}명
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">여기에 입력한 급여·주 근무시간·입사일이 급여 정산과 퇴직금·연차 계산에 자동 연동됩니다.</p>
                  </div>
                  <button
                    type="submit"
                    disabled={hrSaving}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold shadow-xs shrink-0"
                  >
                    {hrSaving ? '저장 중...' : '정보 저장'}
                  </button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold text-indigo-700 uppercase tracking-wide">기본 · 정산 정보</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">입사일 *</label>
                      <input
                        type="date"
                        value={hrDraft.hireDate || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, hireDate: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">퇴사일 (해당 시)</label>
                      <input
                        type="date"
                        value={hrDraft.resignDate || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, resignDate: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">연락처</label>
                      <input
                        type="text"
                        placeholder="010-0000-0000"
                        value={hrDraft.phone || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">담당 요일</label>
                      <input
                        type="text"
                        placeholder="예: 월·수·금 / 화·목·토"
                        value={hrDraft.workDays || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, workDays: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">담당 과목·학년</label>
                      <input
                        type="text"
                        placeholder="예: 초등·중등 수학"
                        value={hrDraft.subjects || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, subjects: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
                        <span>주민등록번호 (세무 신고용)</span>
                        <button
                          type="button"
                          onClick={() => setShowRrnFull(!showRrnFull)}
                          className="text-[10px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                        >
                          {showRrnFull ? <><EyeOff className="w-3 h-3" />숨기기</> : <><Eye className="w-3 h-3" />보기</>}
                        </button>
                      </label>
                      <input
                        type={showRrnFull ? 'text' : 'password'}
                        placeholder="000000-0000000"
                        value={hrDraft.rrn || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, rrn: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">은행명</label>
                      <input
                        type="text"
                        placeholder="예: 국민, 신한, 카카오"
                        value={hrDraft.bankName || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, bankName: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">급여 이체 계좌번호</label>
                      <input
                        type="text"
                        placeholder="계좌번호 입력"
                        value={hrDraft.bankAccount || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, bankAccount: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">예금주</label>
                      <input
                        type="text"
                        placeholder={selectedTeacher.replace('T', '')}
                        value={hrDraft.accountHolder || ''}
                        onChange={(e) => setHrDraft({ ...hrDraft, accountHolder: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-extrabold text-emerald-700 uppercase tracking-wide">급여 산정 방식 · 근로시간 · 세금 구분</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">급여 유형</label>
                      <select
                        value={hrDraft.payType || 'fixed'}
                        onChange={(e) => setHrDraft({ ...hrDraft, payType: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                      >
                        {PAY_TYPES.map(pt => <option key={pt.key} value={pt.key}>{pt.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">세금 · 보험 구분</label>
                      <select
                        value={hrDraft.taxType || 'freelancer_33'}
                        onChange={(e) => setHrDraft({
                          ...hrDraft,
                          taxType: e.target.value,
                          customTaxConfig: { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(hrDraft.customTaxConfig || {}) }
                        })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                      >
                        {TAX_TYPES.map(tt => <option key={tt.key} value={tt.key}>{tt.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        주당 소정근로시간
                        <span className={`ml-1 text-[10px] font-extrabold ${(Number(hrDraft.weeklyHours) || 0) >= 15 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          ({(Number(hrDraft.weeklyHours) || 0) >= 15 ? '15h↑ 퇴직금·연차 대상' : '15h 미만 초단시간'})
                        </span>
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="52"
                        value={hrDraft.weeklyHours ?? 15}
                        onChange={(e) => setHrDraft({ ...hrDraft, weeklyHours: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-2 text-[11px] text-indigo-900 font-semibold">
                    💡 {TAX_TYPES.find(t => t.key === (hrDraft.taxType || 'freelancer_33'))?.hint}
                  </div>

                  {hrDraft.taxType === 'custom_ins' && (() => {
                    const cfg = { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(hrDraft.customTaxConfig || {}) };
                    const updateCfg = (patch) => setHrDraft({ ...hrDraft, customTaxConfig: { ...cfg, ...patch } });
                    return (
                      <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-extrabold text-violet-900">소득세 기준:</span>
                          {[
                            { k: 'earned', l: '근로소득 (간이세액)' },
                            { k: 'business_33', l: '사업소득 3.3%' },
                            { k: 'none', l: '소득세 없음' }
                          ].map(opt => (
                            <button
                              key={`hr_inc_${opt.k}`}
                              type="button"
                              onClick={() => updateCfg({ incomeMode: opt.k })}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                cfg.incomeMode === opt.k ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-700 border-violet-200'
                              }`}
                            >
                              {opt.l}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <span className="text-[11px] font-extrabold text-violet-900">가입 보험 선택:</span>
                          {[
                            { k: 'pension', l: '국민연금 (4.5%)' },
                            { k: 'health', l: '건강+장기요양' },
                            { k: 'employment', l: '고용보험 (0.9%)' },
                            { k: 'industrial', l: '산재보험 (학원부담·공제0)' }
                          ].map(ins => (
                            <label key={`hr_ins_${ins.k}`} className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(cfg[ins.k])}
                                onChange={(e) => updateCfg({ [ins.k]: e.target.checked })}
                                className="rounded accent-violet-600"
                              />
                              <span>{ins.l}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                    {hrDraft.payType === 'fixed' && (
                      <div>
                        <label className="block text-[11px] font-bold text-emerald-900 mb-1">기본 월급 (원)</label>
                        <input
                          type="number"
                          step="10000"
                          value={hrDraft.baseSalary ?? 0}
                          onChange={(e) => setHrDraft({ ...hrDraft, baseSalary: e.target.value })}
                          className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                        />
                      </div>
                    )}
                    {hrDraft.payType === 'hourly' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-emerald-900 mb-1">시급 (원)</label>
                          <input
                            type="number"
                            step="1000"
                            value={hrDraft.hourlyRate ?? 0}
                            onChange={(e) => setHrDraft({ ...hrDraft, hourlyRate: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-emerald-900 mb-1">월 기본 근무시간</label>
                          <input
                            type="number"
                            step="0.5"
                            value={hrDraft.defaultMonthlyHours ?? 0}
                            onChange={(e) => setHrDraft({ ...hrDraft, defaultMonthlyHours: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                          />
                        </div>
                      </>
                    )}
                    {hrDraft.payType === 'ratio' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-emerald-900 mb-1">강사 비율 (%)</label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="100"
                            value={hrDraft.ratioPercent ?? 45}
                            onChange={(e) => setHrDraft({ ...hrDraft, ratioPercent: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-emerald-900 mb-1">1인당 평균 수강료 (참고)</label>
                          <input
                            type="number"
                            step="10000"
                            value={hrDraft.avgTuitionPerStudent ?? 250000}
                            onChange={(e) => setHrDraft({ ...hrDraft, avgTuitionPerStudent: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-900 mb-1">기본 비과세 식대 (최대 20만)</label>
                      <input
                        type="number"
                        step="10000"
                        max="200000"
                        value={hrDraft.nonTaxMealDefault ?? 0}
                        onChange={(e) => setHrDraft({ ...hrDraft, nonTaxMealDefault: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-900 mb-1">매월 급여일 (일)</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={hrDraft.payDay ?? 10}
                        onChange={(e) => setHrDraft({ ...hrDraft, payDay: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-extrabold"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">인사 특이사항 · 메모</label>
                  <textarea
                    rows={2}
                    placeholder="계약 조건 특이사항, 방학 특강 합의 내용 등"
                    value={hrDraft.memo || ''}
                    onChange={(e) => setHrDraft({ ...hrDraft, memo: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              </form>

              {/* 우측: 학원 법정 필수 서류함 & 증명서 발급 이력 */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />학원 법정 필수 서류 체크 · 파일함
                    </h3>
                    <span className="text-[11px] font-bold text-indigo-600">
                      {REQUIRED_DOC_ITEMS.filter(i => hrDraft.docs?.[i.key]?.checked).length}/{REQUIRED_DOC_ITEMS.length} 완료
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {REQUIRED_DOC_ITEMS.map(item => {
                      const docInfo = hrDraft.docs?.[item.key] || {};
                      const catFiles = selectedTeacherFiles.filter(f => f.category === item.key);
                      return (
                        <div
                          key={`doc_${item.key}`}
                          className={`p-3 rounded-xl border space-y-2 transition-colors ${
                            docInfo.checked ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50/70 border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(docInfo.checked)}
                                onChange={(e) => {
                                  const nextDocs = {
                                    ...hrDraft.docs,
                                    [item.key]: { ...docInfo, checked: e.target.checked }
                                  };
                                  setHrDraft({ ...hrDraft, docs: nextDocs });
                                }}
                                className="rounded accent-emerald-600 w-4 h-4"
                              />
                              <span>{item.label}</span>
                            </label>
                            <div className="flex items-center gap-1 shrink-0">
                              <label className="px-2 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                {uploadingCategory === item.key ? '업로드중' : '파일'}
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleUploadTeacherFile(item.key, f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkModalCategory(linkModalCategory === item.key ? '' : item.key);
                                  setLinkFileName(item.label);
                                  setLinkFileUrl('');
                                }}
                                className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold"
                                title="구글 드라이브 등 링크 첨부"
                              >
                                링크
                              </button>
                            </div>
                          </div>

                          {item.hasExpiry && (
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={docInfo.contractType || '프리랜서 위촉계약서'}
                                onChange={(e) => setHrDraft({
                                  ...hrDraft,
                                  docs: { ...hrDraft.docs, contract: { ...docInfo, contractType: e.target.value } }
                                })}
                                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold"
                              >
                                <option value="근로계약서">근로계약서</option>
                                <option value="프리랜서 위촉계약서">프리랜서 위촉계약서</option>
                              </select>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-slate-500 shrink-0">만료일:</span>
                                <input
                                  type="date"
                                  value={docInfo.expiryDate || ''}
                                  onChange={(e) => setHrDraft({
                                    ...hrDraft,
                                    docs: { ...hrDraft.docs, contract: { ...docInfo, expiryDate: e.target.value } }
                                  })}
                                  className="w-full px-1.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold"
                                />
                              </div>
                            </div>
                          )}

                          {item.hasDate && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-slate-500">{item.dateLabel}:</span>
                              <input
                                type="date"
                                value={docInfo.date || ''}
                                onChange={(e) => setHrDraft({
                                  ...hrDraft,
                                  docs: { ...hrDraft.docs, [item.key]: { ...docInfo, date: e.target.value } }
                                })}
                                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold"
                              />
                            </div>
                          )}

                          {linkModalCategory === item.key && (
                            <form onSubmit={handleSaveExternalFileLink} className="bg-white p-2 rounded-lg border border-indigo-200 space-y-1.5">
                              <input
                                type="text"
                                placeholder="문서 제목"
                                value={linkFileName}
                                onChange={(e) => setLinkFileName(e.target.value)}
                                className="w-full px-2 py-1 border border-slate-200 rounded text-[11px]"
                              />
                              <div className="flex gap-1">
                                <input
                                  type="url"
                                  placeholder="https://drive.google.com/..."
                                  value={linkFileUrl}
                                  onChange={(e) => setLinkFileUrl(e.target.value)}
                                  className="flex-1 px-2 py-1 border border-slate-200 rounded text-[11px]"
                                  required
                                />
                                <button type="submit" className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[11px] font-bold">등록</button>
                              </div>
                            </form>
                          )}

                          {catFiles.length > 0 && (
                            <div className="space-y-1 pt-1">
                              {catFiles.map(f => (
                                <div key={f.id} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]">
                                  <a
                                    href={f.externalUrl || f.dataUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={f.externalUrl ? undefined : f.fileName}
                                    className="font-bold text-indigo-700 hover:underline truncate flex items-center gap-1"
                                  >
                                    {f.externalUrl ? <ExternalLink className="w-3 h-3 shrink-0" /> : <FileText className="w-3 h-3 shrink-0" />}
                                    <span className="truncate">{f.fileName}</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTeacherFile(f)}
                                    className="text-slate-400 hover:text-rose-600 shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    * 서류 체크·만료일 변경 후 좌측 상단의 <strong>[정보 저장]</strong> 버튼을 눌러 저장해 주세요. (파일 업로드는 즉시 저장됩니다)
                  </p>
                </div>

                {/* 증명서 발급 이력 */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-sky-600" />재직·경력증명서 발급 이력
                    </h3>
                    <label className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />PDF 보관
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadTeacherFile('certificate', f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <form onSubmit={handleAddCertificate} className="grid grid-cols-12 gap-1.5">
                    <select
                      value={certType}
                      onChange={(e) => setCertType(e.target.value)}
                      className="col-span-4 px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                    >
                      <option value="재직증명서">재직증명서</option>
                      <option value="경력증명서">경력증명서</option>
                      <option value="소득증명">소득증명</option>
                    </select>
                    <input
                      type="date"
                      value={certDate}
                      onChange={(e) => setCertDate(e.target.value)}
                      className="col-span-4 px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      placeholder="용도 (은행 제출 등)"
                      value={certPurpose}
                      onChange={(e) => setCertPurpose(e.target.value)}
                      className="col-span-4 px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <button type="submit" className="col-span-12 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">
                      + 발급 이력 추가
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {(hrDraft.certificates || []).length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-3">아직 발급 이력이 없습니다.</p>
                    ) : (
                      (hrDraft.certificates || []).map(c => (
                        <div key={c.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px] shrink-0">{c.type}</span>
                            <span className="font-semibold text-slate-700 shrink-0">{c.issuedDate}</span>
                            <span className="text-slate-500 truncate">{c.purpose}</span>
                          </div>
                          <button type="button" onClick={() => handleDeleteCertificate(c.id)} className="text-slate-400 hover:text-rose-600">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                    {selectedTeacherFiles.filter(f => f.category === 'certificate').map(f => (
                      <div key={f.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-sky-50/70 border border-sky-200 text-[11px]">
                        <a href={f.externalUrl || f.dataUrl} target="_blank" rel="noopener noreferrer" download={f.externalUrl ? undefined : f.fileName} className="font-bold text-sky-800 hover:underline truncate flex items-center gap-1">
                          <FileText className="w-3 h-3 shrink-0" />{f.fileName}
                        </a>
                        <button type="button" onClick={() => handleDeleteTeacherFile(f)} className="text-slate-400 hover:text-rose-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= 2. 월별 급여 정산 ================= */}
      {sectionTab === 'payroll' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1">
                <Calendar className="w-4 h-4 text-emerald-600" />정산 귀속월:
              </label>
              <input
                type="month"
                value={payrollMonth}
                onChange={(e) => { setPayrollMonth(e.target.value); setEditingPayrollTeacher(''); }}
                className="px-3 py-1.5 border border-slate-300 rounded-xl text-sm font-extrabold bg-slate-50"
              />
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                이체 완료 {monthlyTotals.paidCount} / {monthlyPayrollRows.length}명
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              <span className="text-slate-500">세전 합계 <strong className="text-slate-900">{fmtWon(monthlyTotals.grossPay)}</strong></span>
              <span className="text-slate-500">공제 합계 <strong className="text-rose-600">{fmtWon(monthlyTotals.totalDeduction)}</strong></span>
              <span className="text-slate-500">실수령 합계 <strong className="text-emerald-700 text-sm">{fmtWon(monthlyTotals.netPay)}</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {monthlyPayrollRows.map(row => {
              const pal = STAFF_PALETTE_MAP[staffProfiles.find(p => p.name === row.teacherName)?.color] || STAFF_COLOR_PALETTES[0];
              const payLabel = PAY_TYPES.find(t => t.key === row.data.payType)?.label || row.data.payType;
              const taxLabel = getTaxTypeLabel(row.data);
              const extraAllow = (Number(row.data.vacationSpecialPay) || 0) + (Number(row.data.makeupSubPay) || 0) + (Number(row.data.otherAllowance) || 0);
              return (
                <div
                  key={`pr_card_${row.teacherName}`}
                  className={`bg-white rounded-2xl border p-4 space-y-3 shadow-2xs transition-all ${
                    row.data.paid ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1.5 ${pal.badge}`}>
                        <span className={`w-2 h-2 rounded-full ${pal.swatch}`}></span>
                        {row.teacherName}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{payLabel}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">{taxLabel}</span>
                      {!row.saved && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">기본값 미리보기</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePayrollPaid(row.teacherName)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border inline-flex items-center gap-1 transition-colors shrink-0 ${
                        row.data.paid
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {row.data.paid ? '이체 완료' : '이체 체크'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-center border border-slate-100">
                    <div>
                      <div className="text-[10px] text-slate-500">세전 지급액</div>
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900">{fmtWon(row.calc.grossPay)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">세금·보험 공제</div>
                      <div className="text-xs sm:text-sm font-extrabold text-rose-600">-{fmtWon(row.calc.totalDeduction)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-emerald-700 font-bold">실수령액</div>
                      <div className="text-sm sm:text-base font-black text-emerald-700">{fmtWon(row.calc.netPay)}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span>기본급 {fmtNum(row.data.basePay)}</span>
                    {extraAllow > 0 && <span className="text-indigo-700 font-semibold">+변동수당 {fmtNum(extraAllow)}</span>}
                    {row.calc.nonTaxMeal > 0 && <span className="text-sky-700 font-semibold">+식대(비과세) {fmtNum(row.calc.nonTaxMeal)}</span>}
                    {Number(row.data.absenceDeduction) > 0 && <span className="text-rose-600 font-semibold">-결근공제 {fmtNum(row.data.absenceDeduction)}</span>}
                    <span className="text-slate-400">· 지급일 {row.data.payDate || '-'}</span>
                  </div>

                  {row.hr.bankAccount && (
                    <div className="text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2">
                      <span className="truncate">
                        계좌: <strong>{row.hr.bankName} {row.hr.bankAccount}</strong> ({row.hr.accountHolder || row.teacherName})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(`${row.hr.bankName || ''} ${row.hr.bankAccount}`.trim());
                          showToast(`[${row.teacherName}] 계좌번호가 복사되었습니다.`);
                        }}
                        className="text-indigo-600 font-bold hover:underline shrink-0"
                      >
                        복사
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openPayrollEditor(row.teacherName)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      수당·공제 입력/수정
                    </button>
                    <button
                      type="button"
                      onClick={() => copyPayslipText(row)}
                      className="py-1.5 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center gap-1"
                      title="카톡·문자 발송용 명세서 텍스트 복사"
                    >
                      <Copy className="w-3.5 h-3.5" />카톡 복사
                    </button>
                    <button
                      type="button"
                      onClick={() => printPayslipPdf(row)}
                      className="py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1"
                      title="급여명세서 인쇄 및 PDF 저장"
                    >
                      <Printer className="w-3.5 h-3.5" />PDF 저장
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 3. 퇴직금 · 노무 현황 ================= */}
      {sectionTab === 'labor' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-2xs">
              <div className="text-xs font-bold text-amber-700">매달 적립할 퇴직충당금 합계 (월급 × 1/12)</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{fmtWon(totalMonthlyReserve)}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">주 15시간 이상 재직 강사 기준</div>
            </div>
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-2xs">
              <div className="text-xs font-bold text-indigo-700">현재 시점 누적 예상 퇴직금 합계</div>
              <div className="text-2xl font-black text-indigo-900 mt-1">{fmtWon(totalEstimatedSeverance)}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">최근 3개월 평균임금 × 근속연수 추정</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-xs font-bold text-slate-600">퇴직금 · 노무 대상 현황</div>
              <div className="text-sm font-extrabold text-slate-900 mt-1.5 space-y-0.5">
                <div>1년↑·15h↑ 확정 대상: <strong className="text-rose-600">{activeTeachersOnly.filter(p => laborMetricsByTeacher[p.name]?.isSeveranceEligible).length}명</strong></div>
                <div>15h↑ 적립 진행 중: <strong className="text-amber-600">{activeTeachersOnly.filter(p => laborMetricsByTeacher[p.name]?.isSeverancePending).length}명</strong></div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-amber-600" />강사별 근속 · 퇴직금 · 연차 현황
              </h3>
              <span className="text-[11px] text-slate-500">입사일·주 근무시간은 [1. 강사 프로필] 탭에서 수정하세요.</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-extrabold">강사</th>
                    <th className="py-2.5 px-3 font-extrabold">입사일 / 근속</th>
                    <th className="py-2.5 px-3 font-extrabold">주 근로시간</th>
                    <th className="py-2.5 px-3 font-extrabold">퇴직금 판별</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">예상 퇴직금</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">월 충당금(1/12)</th>
                    <th className="py-2.5 px-3 font-extrabold">연차 (잔여/발생)</th>
                    <th className="py-2.5 px-3 font-extrabold">계약만료 / D-day</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {managedTeachers.map(prof => {
                    const m = laborMetricsByTeacher[prof.name];
                    const pal = STAFF_PALETTE_MAP[prof.color] || STAFF_COLOR_PALETTES[0];
                    if (!m) return null;
                    return (
                      <tr key={`lb_${prof.name}`} className={prof.active === false ? 'bg-slate-50/70 opacity-75' : 'hover:bg-slate-50/60'}>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-md border font-extrabold ${pal.badge}`}>{prof.name}</span>
                          {prof.active === false && <span className="ml-1 text-[10px] text-slate-500">(퇴직)</span>}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {m.hr.hireDate ? (
                            <div>
                              <div className="font-bold text-slate-800">{m.hr.hireDate}</div>
                              <div className="text-[11px] text-slate-500">{m.serviceDays}일 ({m.serviceYears.toFixed(1)}년)</div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setSelectedTeacher(prof.name); setSectionTab('profile'); }}
                              className="text-indigo-600 font-bold hover:underline"
                            >
                              입사일 입력 →
                            </button>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${m.isOver15h ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                            주 {m.weeklyHours}시간
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {!m.hr.hireDate ? (
                            <span className="text-slate-400">입사일 필요</span>
                          ) : m.isSeveranceEligible ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[11px]">퇴직금 발생 대상</span>
                          ) : m.isSeverancePending ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                              1주년 D-{Math.max(0, m.dDayOneYear ?? 0)}
                            </span>
                          ) : (
                            <span className="text-slate-500">대상 외 (15h 미만)</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {m.estimatedSeverance > 0 ? fmtWon(m.estimatedSeverance) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-amber-700 whitespace-nowrap">
                          {m.monthlyReserve > 0 ? fmtWon(m.monthlyReserve) : '-'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {m.isOver15h && m.hr.hireDate ? (
                            <span className="font-bold text-sky-800">
                              잔여 {m.remainingAnnualDays}일 <span className="text-slate-400 font-normal">(사용 {m.usedAnnualDays} / 발생 {m.accruedAnnualDays})</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {m.contractExpiry ? (
                            <span className={`font-bold ${m.dDayContract <= 30 ? 'text-rose-600' : 'text-slate-600'}`}>
                              {m.contractExpiry} ({m.dDayContract < 0 ? '만료' : `D-${m.dDayContract}`})
                            </span>
                          ) : (
                            <span className="text-slate-400">미입력</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 휴가·결근·병가·휴강 기록 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600" />연차 · 월차 · 병가 · 휴강 · 결근 기록
            </h3>
            <form onSubmit={handleAddLeaveRecord} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <select
                value={leaveTeacher || activeTeachersOnly[0]?.name || ''}
                onChange={(e) => setLeaveTeacher(e.target.value)}
                className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
              >
                {activeTeachersOnly.map(p => <option key={`lv_t_${p.name}`} value={p.name}>{p.name}</option>)}
              </select>
              <input
                type="date"
                value={leaveDate}
                onChange={(e) => setLeaveDate(e.target.value)}
                className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
              />
              <select
                value={leaveType}
                onChange={(e) => {
                  const val = e.target.value;
                  setLeaveType(val);
                  const found = LEAVE_TYPES.find(lt => lt.key === val);
                  if (found) setLeaveDays(found.daysDefault);
                }}
                className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
              >
                {LEAVE_TYPES.map(lt => <option key={lt.key} value={lt.key}>{lt.key}</option>)}
              </select>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="30"
                value={leaveDays}
                onChange={(e) => setLeaveDays(e.target.value)}
                className="sm:col-span-1 px-2 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center"
                title="일수"
              />
              <input
                type="text"
                placeholder="사유 / 대강 선생님 메모"
                value={leaveNote}
                onChange={(e) => setLeaveNote(e.target.value)}
                className="sm:col-span-3 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
              />
              <button type="submit" className="sm:col-span-2 bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-3 rounded-lg text-xs">
                + 기록 추가
              </button>
            </form>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {(() => {
                const allLeaves = managedTeachers
                  .flatMap(p => (laborMetricsByTeacher[p.name]?.leaves || []).map(lv => ({ ...lv, teacherName: p.name })))
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
                if (allLeaves.length === 0) {
                  return <p className="text-xs text-slate-400 text-center py-6">등록된 휴가·결근 기록이 없습니다.</p>;
                }
                return allLeaves.map(lv => {
                  const ltStyle = LEAVE_TYPES.find(t => t.key === lv.type)?.badge || 'bg-slate-100 text-slate-700 border-slate-200';
                  return (
                    <div key={`${lv.teacherName}_${lv.id}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900">{lv.teacherName}</span>
                        <span className="text-slate-500 font-semibold">{lv.date}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${ltStyle}`}>
                          {lv.type} ({lv.days}일)
                        </span>
                        {lv.note && <span className="text-slate-600">{lv.note}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLeaveRecord(lv.teacherName, lv.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. 세무 신고 요약 (매월 10일 원천세 신고용) ================= */}
      {sectionTab === 'tax' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-violet-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="text-xs font-extrabold text-violet-900">귀속연월:</label>
              <input
                type="month"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-3 py-1.5 border border-violet-300 rounded-xl text-sm font-extrabold bg-violet-50/50"
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={taxShowFullRrn}
                  onChange={(e) => setTaxShowFullRrn(e.target.checked)}
                  className="rounded accent-violet-600"
                />
                주민번호 전체 표시 (세무사 전달 시)
              </label>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => copyTaxSummaryForAccountant('text')}
                className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Copy className="w-3.5 h-3.5" />세무사 카톡/메일용 복사
              </button>
              <button
                type="button"
                onClick={() => copyTaxSummaryForAccountant('tsv')}
                className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />엑셀 표 복사
              </button>
              <button
                type="button"
                onClick={downloadTaxSummaryCsv}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />엑셀(CSV) 다운로드
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
              <div className="text-[11px] font-bold text-slate-500">전체 인건비 (세전)</div>
              <div className="text-lg font-black text-slate-900 mt-0.5">{fmtWon(monthlyTotals.grossPay)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
              <div className="text-[11px] font-bold text-rose-600">원천세 (소득·지방세)</div>
              <div className="text-lg font-black text-rose-700 mt-0.5">{fmtWon(monthlyTotals.taxTotal)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
              <div className="text-[11px] font-bold text-indigo-600">4대보험 근로자 공제</div>
              <div className="text-lg font-black text-indigo-700 mt-0.5">{fmtWon(monthlyTotals.insuranceTotal)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 p-3.5 bg-emerald-50/30">
              <div className="text-[11px] font-bold text-emerald-700">총 실수령액 (이체 합계)</div>
              <div className="text-lg font-black text-emerald-800 mt-0.5">{fmtWon(monthlyTotals.netPay)}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-4 py-3 bg-violet-50/70 border-b border-violet-200 flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-extrabold text-sm text-violet-950">
                매월 10일 원천세 신고용 요약표 ({payrollMonth})
              </h3>
              <span className="text-[11px] text-violet-700 font-semibold">
                신고 기한: 다음 달 10일까지 · 세무사 사무실에 표 복사 또는 CSV 파일로 바로 전달하세요
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-extrabold">성명</th>
                    <th className="py-2.5 px-3 font-extrabold">주민번호</th>
                    <th className="py-2.5 px-3 font-extrabold">소득구분</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">세전급여</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">비과세식대</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">소득·지방세</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">4대보험</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">총 공제액</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">실수령액</th>
                    <th className="py-2.5 px-3 font-extrabold text-center">이체</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyPayrollRows.map(r => (
                    <tr key={`tx_${r.teacherName}`} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-extrabold text-slate-900 whitespace-nowrap">{r.teacherName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {taxShowFullRrn ? (r.hr.rrn || '미입력') : maskRrn(r.hr.rrn)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-bold text-[11px]">
                          {getTaxTypeLabel(r.data)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold whitespace-nowrap">{fmtNum(r.calc.grossPay)}</td>
                      <td className="py-2.5 px-3 text-right text-sky-700 whitespace-nowrap">{fmtNum(r.calc.nonTaxMeal)}</td>
                      <td className="py-2.5 px-3 text-right text-rose-600 whitespace-nowrap">{fmtNum(r.calc.taxTotal)}</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 whitespace-nowrap">{fmtNum(r.calc.insuranceTotal)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700 whitespace-nowrap">{fmtNum(r.calc.totalDeduction)}</td>
                      <td className="py-2.5 px-3 text-right font-black text-emerald-700 whitespace-nowrap">{fmtNum(r.calc.netPay)}</td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {r.data.paid ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">완료</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold text-[10px]">대기</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-900 text-white font-extrabold">
                  <tr>
                    <td colSpan={3} className="py-3 px-3">합계 ({monthlyPayrollRows.length}명)</td>
                    <td className="py-3 px-3 text-right">{fmtNum(monthlyTotals.grossPay)}</td>
                    <td className="py-3 px-3 text-right">{fmtNum(monthlyTotals.nonTaxMeal)}</td>
                    <td className="py-3 px-3 text-right">{fmtNum(monthlyTotals.taxTotal)}</td>
                    <td className="py-3 px-3 text-right">{fmtNum(monthlyTotals.insuranceTotal)}</td>
                    <td className="py-3 px-3 text-right">{fmtNum(monthlyTotals.totalDeduction)}</td>
                    <td className="py-3 px-3 text-right text-emerald-300">{fmtNum(monthlyTotals.netPay)}</td>
                    <td className="py-3 px-3 text-center text-[11px]">{monthlyTotals.paidCount}/{monthlyPayrollRows.length}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= 5. 계정 · 비밀번호 · 학생 인수인계 ================= */}
      {sectionTab === 'accounts' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setAccountSubTab('active')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold border-b-2 whitespace-nowrap ${
                accountSubTab === 'active' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500'
              }`}
            >
              재직 선생님 계정 ({activeStaffProfiles.length}명)
            </button>
            <button
              type="button"
              onClick={() => setAccountSubTab('handover')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                accountSubTab === 'handover' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'
              }`}
            >
              <ArrowRightCircle className="w-3.5 h-3.5" />학생 일괄 인수인계
              {retiredWithRemaining.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px]">미이관 {retiredWithRemaining.length}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setAccountSubTab('retired')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold border-b-2 whitespace-nowrap ${
                accountSubTab === 'retired' ? 'border-slate-700 text-slate-900' : 'border-transparent text-slate-500'
              }`}
            >
              퇴직 선생님 ({retiredStaffProfiles.length}명)
            </button>
          </div>

          <div className="p-5 space-y-5">
            {accountSubTab === 'active' && (
              <>
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap text-slate-700">
                    <KeyRound className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>원장 PIN: <strong className="text-slate-900">{pins.directorPin}</strong> · 선생님 공용 PIN: <strong className="text-slate-900">{pins.teacherPin}</strong></span>
                    <span className="text-[11px] text-slate-500">(개별 PIN을 비워두면 공용 PIN 적용)</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenPinModal}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-[11px]"
                  >
                    공용/원장 PIN 변경
                  </button>
                </div>

                <form onSubmit={handleAddStaff} className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-indigo-950 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-indigo-600" />신규 선생님 추가
                    </h4>
                    <span className="text-[11px] text-indigo-700 font-semibold">추가 즉시 로그인·시간표·결석보강·명단·인사관리에 반영됩니다</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">선생님 이름 *</label>
                      <input
                        type="text"
                        placeholder="예: 김지현T"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm font-bold focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">개별 비밀번호 (선택)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={`비우면 공용(${pins.teacherPin})`}
                        value={newStaffPin}
                        onChange={(e) => setNewStaffPin(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                    <div className="sm:col-span-4 flex items-end">
                      <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2 px-4 rounded-xl text-sm shadow-xs flex items-center justify-center gap-1.5">
                        <Plus className="w-4 h-4" />선생님 추가
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">테마 색상 선택</label>
                    <div className="flex flex-wrap gap-1.5">
                      {STAFF_COLOR_PALETTES.map(pal => {
                        const isSel = newStaffColor === pal.key;
                        const isUsed = activeUsedColors.has(pal.key);
                        return (
                          <button
                            key={`pg_new_pal_${pal.key}`}
                            type="button"
                            onClick={() => setNewStaffColor(pal.key)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition-all ${
                              isSel ? `${pal.badge} ring-2 ring-indigo-500 shadow-2xs` : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${pal.swatch}`}></span>
                            <span>{pal.label}</span>
                            {isUsed && <span className="text-[10px] text-slate-400 font-normal">사용중</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {prospectiveDraftTeachers.length > 0 && (
                    <div className="pt-2 border-t border-indigo-200/70 flex flex-wrap items-center gap-2">
                      <label className="text-xs font-bold text-violet-800 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />예비 시간표 연결 (선택):
                      </label>
                      <select
                        value={newStaffLinkDraft}
                        onChange={(e) => setNewStaffLinkDraft(e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-violet-300 rounded-lg text-xs font-bold text-violet-900"
                      >
                        <option value="">연결 안 함</option>
                        {prospectiveDraftTeachers.map(pName => (
                          <option key={`pg_link_draft_${pName}`} value={pName}>[{pName}] 예비 시간표를 이 선생님으로 가져오기</option>
                        ))}
                      </select>
                    </div>
                  )}
                </form>

                <div className="space-y-2.5">
                  {activeStaffProfiles.map((profile, idx) => {
                    const isDirProfile = profile.name === '원장';
                    const pal = STAFF_PALETTE_MAP[profile.color] || STAFF_COLOR_PALETTES[0];
                    const stats = staffWorkloadStats[profile.name] || { students: [], pendingMakeups: [], waitlistItems: [], logCount: 0 };
                    const totalAssignedItems = stats.students.length + stats.pendingMakeups.length + stats.waitlistItems.length;
                    const isEditingPin = editingStaffPinName === profile.name;
                    const isEditingColor = editingStaffColorName === profile.name;

                    return (
                      <div key={`pg_staff_row_${profile.name}`} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            {!isDirProfile ? (
                              <div className="flex flex-col gap-0.5">
                                <button type="button" disabled={idx <= 1} onClick={() => handleMoveStaffOrder(profile.name, -1)} className="p-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-600">
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" disabled={idx >= activeStaffProfiles.length - 1} onClick={() => handleMoveStaffOrder(profile.name, 1)} className="p-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-600">
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="w-5 text-center text-xs font-extrabold text-sky-600">★</span>
                            )}
                            <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1.5 ${pal.badge}`}>
                              <span className={`w-2.5 h-2.5 rounded-full ${pal.swatch}`}></span>
                              {profile.name}
                            </span>
                            <span className="text-xs font-bold text-slate-600">담당 {stats.students.length}명</span>
                            {!isDirProfile && (
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${profile.pin ? 'bg-violet-50 text-violet-700 border-violet-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                {profile.pin ? `개별 PIN: ${profile.pin}` : `공용 PIN (${pins.teacherPin})`}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {!isDirProfile && (
                              <button
                                type="button"
                                onClick={() => { setSelectedTeacher(profile.name); setSectionTab('profile'); }}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold"
                              >
                                인사·서류
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => { setEditingStaffColorName(isEditingColor ? '' : profile.name); setEditingStaffPinName(''); }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                            >
                              색상 ({pal.label})
                            </button>
                            {!isDirProfile && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingPin) { setEditingStaffPinName(''); setEditingStaffPinValue(''); }
                                  else { setEditingStaffPinName(profile.name); setEditingStaffPinValue(profile.pin || ''); setEditingStaffColorName(''); }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1"
                              >
                                <KeyRound className="w-3 h-3" />PIN
                              </button>
                            )}
                            {totalAssignedItems > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setHandoverFromTeacher(profile.name);
                                  setHandoverToTeacher(activeStaffNames.find(n => n !== profile.name && n !== '원장') || activeStaffNames.find(n => n !== profile.name) || '');
                                  setAccountSubTab('handover');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1"
                              >
                                <ArrowRightCircle className="w-3 h-3" />인수인계
                              </button>
                            )}
                            {!isDirProfile && (
                              <button
                                type="button"
                                onClick={() => handleRetireStaff(profile.name)}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold transition-colors"
                              >
                                퇴직 처리
                              </button>
                            )}
                          </div>
                        </div>

                        {isEditingColor && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 mr-1">새 색상:</span>
                            {STAFF_COLOR_PALETTES.map(pOpt => (
                              <button
                                key={`pg_chg_${profile.name}_${pOpt.key}`}
                                type="button"
                                onClick={() => handleChangeStaffColor(profile.name, pOpt.key)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${
                                  profile.color === pOpt.key ? `${pOpt.badge} ring-2 ring-indigo-500` : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <span className={`w-2.5 h-2.5 rounded-full ${pOpt.swatch}`}></span>{pOpt.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {isEditingPin && !isDirProfile && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 bg-violet-50/60 p-2.5 rounded-xl">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="개별 비밀번호 입력 (예: 2468)"
                              value={editingStaffPinValue}
                              onChange={(e) => setEditingStaffPinValue(e.target.value)}
                              className="flex-1 min-w-[150px] px-3 py-1.5 bg-white border border-violet-300 rounded-lg text-xs font-bold"
                              autoFocus
                            />
                            <button type="button" onClick={() => handleSaveStaffPin(profile.name, editingStaffPinValue)} className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold">저장</button>
                            {profile.pin && (
                              <button type="button" onClick={() => handleSaveStaffPin(profile.name, '')} className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-xs font-bold">공용으로 초기화</button>
                            )}
                            <button type="button" onClick={() => { setEditingStaffPinName(''); setEditingStaffPinValue(''); }} className="px-2 py-1.5 text-slate-500 text-xs font-bold">취소</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {accountSubTab === 'handover' && (
              <form onSubmit={handleBulkHandoverStudents} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">1. 보내는 선생님 (기존 담당)</label>
                    <select
                      value={handoverFromTeacher}
                      onChange={(e) => {
                        setHandoverFromTeacher(e.target.value);
                        if (handoverToTeacher === e.target.value) setHandoverToTeacher('');
                      }}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold"
                    >
                      <option value="">선생님 선택...</option>
                      {handoverCandidates.map(c => {
                        const st = staffWorkloadStats[c.name] || { students: [], pendingMakeups: [], waitlistItems: [] };
                        return (
                          <option key={`pg_ho_from_${c.name}`} value={c.name}>
                            {c.name}{c.retired ? ' (퇴직)' : ''} — 담당 {st.students.length}명 / 보강 {st.pendingMakeups.length}건 / 대기 {st.waitlistItems.length}명
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">2. 인수받을 선생님 (새 담당)</label>
                    <select
                      value={handoverToTeacher}
                      onChange={(e) => setHandoverToTeacher(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold"
                    >
                      <option value="">선생님 선택...</option>
                      {activeStaffNames.filter(name => name !== handoverFromTeacher).map(name => (
                        <option key={`pg_ho_to_${name}`} value={name}>
                          {name} (현재 담당 {(staffWorkloadStats[name]?.students || []).length}명)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                  <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" checked={handoverIncludeStudents} onChange={(e) => setHandoverIncludeStudents(e.target.checked)} className="rounded accent-emerald-600 w-4 h-4" />
                    <span>학생 명단 담임 일괄 변경 {handoverFromTeacher && <strong className="text-emerald-700">({selectedFromStats.students.length}명)</strong>}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" checked={handoverIncludeMakeups} onChange={(e) => setHandoverIncludeMakeups(e.target.checked)} className="rounded accent-emerald-600 w-4 h-4" />
                    <span>미완료 결석·보강 담당자 함께 변경 {handoverFromTeacher && <strong className="text-emerald-700">({selectedFromStats.pendingMakeups.length}건)</strong>}</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" checked={handoverIncludeWaitlist} onChange={(e) => setHandoverIncludeWaitlist(e.target.checked)} className="rounded accent-emerald-600 w-4 h-4" />
                    <span>대기학생 희망 담당 선생님 함께 변경 {handoverFromTeacher && <strong className="text-emerald-700">({selectedFromStats.waitlistItems.length}명)</strong>}</span>
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={handoverBusy || !handoverFromTeacher || !handoverToTeacher}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-extrabold text-sm shadow-sm"
                >
                  {handoverBusy ? '인수인계 적용 중...' : '일괄 인수인계 실행'}
                </button>
              </form>
            )}

            {accountSubTab === 'retired' && (
              <div className="space-y-3">
                {retiredStaffProfiles.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                    퇴직 처리된 선생님이 없습니다.
                  </div>
                ) : (
                  retiredStaffProfiles.map(profile => {
                    const pal = STAFF_PALETTE_MAP[profile.color] || STAFF_COLOR_PALETTES[0];
                    const stats = staffWorkloadStats[profile.name] || { students: [], pendingMakeups: [], waitlistItems: [], logCount: 0 };
                    return (
                      <div key={`pg_ret_${profile.name}`} className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold opacity-80 ${pal.badge}`}>{profile.name}</span>
                          <span className="text-xs text-slate-500">보존된 수업일지 {stats.logCount}건</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => { setSelectedTeacher(profile.name); setSectionTab('profile'); }} className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">서류·이력 보기</button>
                          <button type="button" onClick={() => handleRestoreStaff(profile.name)} className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-bold">재직 복구</button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 월별 급여 상세 입력/수정 모달 ================= */}
      {editingPayrollTeacher && payrollDraft && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4" onClick={() => setEditingPayrollTeacher('')}>
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-emerald-950">
                  {editingPayrollTeacher} · {payrollMonth} 급여 정산 입력
                </h3>
                <p className="text-[11px] text-emerald-700">방학 특강비·보강 수당·결근 공제·비과세 식대를 입력하면 세금과 4대보험이 자동 계산됩니다.</p>
              </div>
              <button type="button" onClick={() => setEditingPayrollTeacher('')} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const serviceDays = laborMetricsByTeacher[editingPayrollTeacher]?.serviceDays || 0;
              const calc = computePayrollTotals(payrollDraft, serviceDays);
              return (
                <form onSubmit={handleSavePayroll} className="p-5 overflow-y-auto space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">급여 유형</label>
                      <select
                        value={payrollDraft.payType}
                        onChange={(e) => setPayrollDraft({ ...payrollDraft, payType: e.target.value })}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
                      >
                        {PAY_TYPES.map(pt => <option key={pt.key} value={pt.key}>{pt.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">세금 · 보험 구분</label>
                      <select
                        value={payrollDraft.taxType}
                        onChange={(e) => setPayrollDraft({
                          ...payrollDraft,
                          taxType: e.target.value,
                          customTaxConfig: { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(payrollDraft.customTaxConfig || {}) }
                        })}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
                      >
                        {TAX_TYPES.map(tt => <option key={tt.key} value={tt.key}>{tt.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">지급일</label>
                      <input
                        type="date"
                        value={payrollDraft.payDate || ''}
                        onChange={(e) => setPayrollDraft({ ...payrollDraft, payDate: e.target.value })}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl px-3 py-1.5 text-[11px] text-indigo-900 font-semibold">
                    💡 {TAX_TYPES.find(t => t.key === payrollDraft.taxType)?.hint}
                  </div>

                  {payrollDraft.taxType === 'custom_ins' && (() => {
                    const cfg = { ...DEFAULT_CUSTOM_TAX_CONFIG, ...(payrollDraft.customTaxConfig || {}) };
                    const updateCfg = (patch) => setPayrollDraft({ ...payrollDraft, customTaxConfig: { ...cfg, ...patch } });
                    return (
                      <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-violet-900">소득세 기준:</span>
                          {[
                            { k: 'earned', l: '근로소득' },
                            { k: 'business_33', l: '사업소득 3.3%' },
                            { k: 'none', l: '없음' }
                          ].map(opt => (
                            <button
                              key={`pr_inc_${opt.k}`}
                              type="button"
                              onClick={() => updateCfg({ incomeMode: opt.k })}
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                                cfg.incomeMode === opt.k ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-700 border-violet-200'
                              }`}
                            >
                              {opt.l}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[11px] font-extrabold text-violet-900">가입 보험:</span>
                          {[
                            { k: 'pension', l: '국민(4.5%)' },
                            { k: 'health', l: '건강+장기요양' },
                            { k: 'employment', l: '고용(0.9%)' },
                            { k: 'industrial', l: '산재(학원부담)' }
                          ].map(ins => (
                            <label key={`pr_ins_${ins.k}`} className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(cfg[ins.k])}
                                onChange={(e) => updateCfg({ [ins.k]: e.target.checked })}
                                className="rounded accent-violet-600"
                              />
                              <span>{ins.l}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {payrollDraft.payType === 'hourly' && (
                    <div className="grid grid-cols-3 gap-2 bg-sky-50 p-3 rounded-xl border border-sky-200">
                      <div>
                        <label className="block text-[11px] font-bold text-sky-900 mb-1">시급 (원)</label>
                        <input
                          type="number"
                          value={payrollDraft.hourlyRate ?? 0}
                          onChange={(e) => {
                            const rate = Number(e.target.value) || 0;
                            setPayrollDraft({ ...payrollDraft, hourlyRate: rate, basePay: Math.round(rate * (Number(payrollDraft.workedHours) || 0)) });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-sky-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-sky-900 mb-1">월 근무시간</label>
                        <input
                          type="number"
                          step="0.5"
                          value={payrollDraft.workedHours ?? 0}
                          onChange={(e) => {
                            const hrs = Number(e.target.value) || 0;
                            setPayrollDraft({ ...payrollDraft, workedHours: hrs, basePay: Math.round((Number(payrollDraft.hourlyRate) || 0) * hrs) });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-sky-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <div className="flex flex-col justify-end">
                        <div className="text-[10px] text-sky-700">자동 산출 기본급</div>
                        <div className="text-sm font-black text-sky-900">{fmtWon(payrollDraft.basePay)}</div>
                      </div>
                    </div>
                  )}

                  {payrollDraft.payType === 'ratio' && (
                    <div className="grid grid-cols-3 gap-2 bg-purple-50 p-3 rounded-xl border border-purple-200">
                      <div>
                        <label className="block text-[11px] font-bold text-purple-900 mb-1">월 수강료 총액 (원)</label>
                        <input
                          type="number"
                          step="10000"
                          value={payrollDraft.ratioTotalTuition ?? 0}
                          onChange={(e) => {
                            const tot = Number(e.target.value) || 0;
                            setPayrollDraft({ ...payrollDraft, ratioTotalTuition: tot, basePay: Math.round(tot * ((Number(payrollDraft.ratioPercent) || 0) / 100)) });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-purple-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-purple-900 mb-1">강사 비율 (%)</label>
                        <input
                          type="number"
                          value={payrollDraft.ratioPercent ?? 45}
                          onChange={(e) => {
                            const pct = Number(e.target.value) || 0;
                            setPayrollDraft({ ...payrollDraft, ratioPercent: pct, basePay: Math.round((Number(payrollDraft.ratioTotalTuition) || 0) * (pct / 100)) });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-purple-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <div className="flex flex-col justify-end">
                        <div className="text-[10px] text-purple-700">담당 {(staffWorkloadStats[editingPayrollTeacher]?.students || []).length}명 · 산출 기본급</div>
                        <div className="text-sm font-black text-purple-900">{fmtWon(payrollDraft.basePay)}</div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">기본급 (원)</label>
                      <input type="number" step="10000" value={payrollDraft.basePay ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, basePay: e.target.value })} className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-extrabold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">방학 특강비 (+)</label>
                      <input type="number" step="10000" value={payrollDraft.vacationSpecialPay ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, vacationSpecialPay: e.target.value })} className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">보강 · 대강 수당 (+)</label>
                      <input type="number" step="10000" value={payrollDraft.makeupSubPay ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, makeupSubPay: e.target.value })} className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">기타 수당 (+)</label>
                      <input type="number" step="10000" value={payrollDraft.otherAllowance ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, otherAllowance: e.target.value })} className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-sky-700 mb-1">비과세 식대 (최대 20만)</label>
                      <input type="number" step="10000" max="200000" value={payrollDraft.nonTaxMeal ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, nonTaxMeal: e.target.value })} className="w-full px-2.5 py-2 border border-sky-300 rounded-xl text-xs font-bold" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-rose-600 mb-1">결근 · 조퇴 공제 (-)</label>
                      <input type="number" step="10000" value={payrollDraft.absenceDeduction ?? 0} onChange={(e) => setPayrollDraft({ ...payrollDraft, absenceDeduction: e.target.value })} className="w-full px-2.5 py-2 border border-rose-300 rounded-xl text-xs font-bold" />
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-extrabold text-slate-800">세금 · 4대보험 공제 내역</span>
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={payrollDraft.autoCalcTax !== false}
                          onChange={(e) => {
                            const nextAuto = e.target.checked;
                            setPayrollDraft({
                              ...payrollDraft,
                              autoCalcTax: nextAuto,
                              incomeTax: calc.incomeTax,
                              localTax: calc.localTax,
                              nationalPension: calc.nationalPension,
                              healthInsurance: calc.healthInsurance,
                              longTermCare: calc.longTermCare,
                              employmentInsurance: calc.employmentInsurance
                            });
                          }}
                          className="rounded accent-indigo-600"
                        />
                        자동 계산 (해제 시 세무사 확정액 직접 입력)
                      </label>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {[
                        { key: 'incomeTax', label: '소득세', val: calc.incomeTax },
                        { key: 'localTax', label: '지방소득세', val: calc.localTax },
                        { key: 'nationalPension', label: '국민연금(4.5%)', val: calc.nationalPension },
                        { key: 'healthInsurance', label: '건강보험(3.545%)', val: calc.healthInsurance },
                        { key: 'longTermCare', label: '장기요양', val: calc.longTermCare },
                        { key: 'employmentInsurance', label: '고용보험(0.9%)', val: calc.employmentInsurance },
                        { key: 'otherDeduction', label: '기타 공제', val: payrollDraft.otherDeduction ?? 0, alwaysEditable: true }
                      ].map(f => (
                        <div key={f.key}>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">{f.label}</label>
                          <input
                            type="number"
                            disabled={!f.alwaysEditable && payrollDraft.autoCalcTax !== false}
                            value={f.alwaysEditable ? (payrollDraft[f.key] ?? 0) : (payrollDraft.autoCalcTax !== false ? f.val : (payrollDraft[f.key] ?? 0))}
                            onChange={(e) => setPayrollDraft({ ...payrollDraft, [f.key]: e.target.value })}
                            className="w-full px-2 py-1.5 bg-white disabled:bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 text-xs">
                      <div>세전 지급 합계: <strong>{fmtWon(calc.grossPay)}</strong></div>
                      <div>총 공제 합계: <strong className="text-rose-600">-{fmtWon(calc.totalDeduction)}</strong></div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold text-emerald-800">최종 실수령액</div>
                      <div className="text-2xl font-black text-emerald-700">{fmtWon(calc.netPay)}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      placeholder="급여 메모 (예: 겨울방학 특강 6회 포함)"
                      value={payrollDraft.memo || ''}
                      onChange={(e) => setPayrollDraft({ ...payrollDraft, memo: e.target.value })}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(payrollDraft.paid)}
                        onChange={(e) => setPayrollDraft({ ...payrollDraft, paid: e.target.checked })}
                        className="rounded accent-emerald-600 w-4 h-4"
                      />
                      이체 완료
                    </label>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button type="submit" className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-sm">
                      {payrollMonth} 급여 정산 저장하기
                    </button>
                    <button type="button" onClick={() => setEditingPayrollTeacher('')} className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm">
                      닫기
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
