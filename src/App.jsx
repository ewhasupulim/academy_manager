import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, doc, getDoc, setDoc, updateDoc, deleteDoc,
  onSnapshot, writeBatch
} from 'firebase/firestore';
import {
  BookOpen, CheckCircle2, Clock, Copy, Plus, Search,
  Users, FileSpreadsheet, Trash2, X, Check, RefreshCw, CheckSquare,
  ChevronDown, ChevronUp, Lock, LogOut, ClipboardList, FileText,
  KeyRound, Edit3, Calendar, UserCheck, UserPlus, UserMinus, Layers, Sparkles,
  Megaphone, Pin, Send, UserX, MessageSquare, CornerDownRight,
  CalendarDays, Printer, Wand2, Hourglass, Phone, School, ArrowRightCircle, Download,
  PauseCircle, RotateCcw, Paperclip, Upload, ExternalLink, FolderOpen, Award
} from 'lucide-react';
import StaffHrPage from './components/StaffHrPage';
import AcademyExpensePage from './components/AcademyExpensePage';
import ExamManagementPage from './components/ExamManagementPage';

const firebaseConfig = {
  apiKey: "AIzaSyCcI1KhNNNAIPOkcbz9xw_WgATMgFPPTjw",
  authDomain: "ewhasu.firebaseapp.com",
  projectId: "ewhasu",
  storageBucket: "ewhasu.firebasestorage.app",
  messagingSenderId: "676545546772",
  appId: "1:676545546772:web:c54ba12c926bf87896b501",
  measurementId: "G-RNVTEBYLD1"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const COLLECTION_NAME = 'academy_textbooks_v1';
const LOGS_COLLECTION = 'academy_daily_logs_v1';
const REPORTS_COLLECTION = 'academy_monthly_reports_v1';
const STUDENT_TEACHER_COLLECTION = 'academy_student_teachers_v1';
const NOTICES_COLLECTION = 'academy_notices_v1';
const NOTICE_FILES_COLLECTION = 'academy_notice_files_v1';
const STAFF_CHAT_COLLECTION = 'academy_staff_chat_v1';
const CHAT_FILES_COLLECTION = 'academy_chat_files_v1';
const MAKEUPS_COLLECTION = 'academy_makeups_v1';
const TIMETABLE_COLLECTION = 'academy_timetables_v1';
const DRAFT_TIMETABLE_COLLECTION = 'academy_draft_timetables_v1';
const CUSTOM_TIMETABLE_SETS_COLLECTION = 'academy_custom_timetable_sets_v1';
const WAITLIST_COLLECTION = 'academy_waitlist_v1';
const DIRECTOR_CALENDAR_COLLECTION = 'academy_director_calendar_v1';
const SETTINGS_DOC = doc(db, 'academy_settings', 'auth_v1');

const DIRECTOR_EVENT_CATEGORIES = [
  {
    key: 'level_consult',
    label: '레벨테스트 및 상담',
    directorOnly: true,
    dot: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-900 border-violet-300',
    activeBtn: 'bg-violet-600 text-white border-violet-600 shadow-2xs',
    idleBtn: 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100'
  },
  {
    key: 'supulim',
    label: '수풀림일정',
    directorOnly: true,
    dot: 'bg-indigo-600',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    activeBtn: 'bg-indigo-600 text-white border-indigo-600 shadow-2xs',
    idleBtn: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
  },
  {
    key: 'class_start',
    label: '수업 시작',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    activeBtn: 'bg-emerald-600 text-white border-emerald-600 shadow-2xs',
    idleBtn: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
  },
  {
    key: 'academy',
    label: '학원일정',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    activeBtn: 'bg-sky-600 text-white border-sky-600 shadow-2xs',
    idleBtn: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
  },
  {
    key: 'exam',
    label: '시험기간',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    activeBtn: 'bg-rose-600 text-white border-rose-600 shadow-2xs',
    idleBtn: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
  },
  {
    key: 'etc',
    label: '기타',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    activeBtn: 'bg-amber-500 text-white border-amber-500 shadow-2xs',
    idleBtn: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
  }
];

const DIRECTOR_ONLY_CATEGORY_KEYS = ['level_consult', 'supulim'];

const getDirectorCategory = (key) =>
  DIRECTOR_EVENT_CATEGORIES.find(c => c.key === key) || DIRECTOR_EVENT_CATEGORIES.find(c => c.key === 'etc');

const ACADEMY_PUBLIC_CATEGORIES = DIRECTOR_EVENT_CATEGORIES.filter(c => !DIRECTOR_ONLY_CATEGORY_KEYS.includes(c.key));

const FIXED_KR_HOLIDAYS = {
  '01-01': '신정',
  '03-01': '삼일절',
  '05-05': '어린이날',
  '06-06': '현충일',
  '07-17': '제헌절',
  '08-15': '광복절',
  '10-03': '개천절',
  '10-09': '한글날',
  '12-25': '크리스마스'
};

const KR_HOLIDAYS_BY_DATE = {
  // 2025
  '2025-01-27': '임시공휴일',
  '2025-01-28': '설날 연휴',
  '2025-01-29': '설날',
  '2025-01-30': '설날 연휴',
  '2025-03-03': '대체공휴일',
  '2025-05-05': '어린이날·부처님오신날',
  '2025-05-06': '대체공휴일',
  '2025-06-03': '대통령선거일',
  '2025-10-05': '추석 연휴',
  '2025-10-06': '추석',
  '2025-10-07': '추석 연휴',
  '2025-10-08': '대체공휴일',
  // 2026
  '2026-02-16': '설날 연휴',
  '2026-02-17': '설날',
  '2026-02-18': '설날 연휴',
  '2026-03-02': '대체공휴일',
  '2026-05-24': '부처님오신날',
  '2026-05-25': '대체공휴일',
  '2026-06-03': '지방선거일',
  '2026-08-17': '대체공휴일',
  '2026-09-24': '추석 연휴',
  '2026-09-25': '추석',
  '2026-09-26': '추석 연휴',
  '2026-10-05': '대체공휴일',
  // 2027
  '2027-02-06': '설날 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설날 연휴',
  '2027-02-09': '대체공휴일',
  '2027-05-13': '부처님오신날',
  '2027-07-19': '대체공휴일',
  '2027-08-16': '대체공휴일',
  '2027-09-14': '추석 연휴',
  '2027-09-15': '추석',
  '2027-09-16': '추석 연휴',
  '2027-10-04': '대체공휴일',
  '2027-10-11': '대체공휴일',
  '2027-12-27': '대체공휴일',
  // 2028
  '2028-01-26': '설날 연휴',
  '2028-01-27': '설날',
  '2028-01-28': '설날 연휴',
  '2028-04-12': '국회의원선거일',
  '2028-05-02': '부처님오신날',
  '2028-10-02': '추석 연휴',
  '2028-10-03': '추석·개천절',
  '2028-10-04': '추석 연휴',
  '2028-10-05': '대체공휴일'
};

const getKoreanHoliday = (dateKey) => {
  if (!dateKey || dateKey.length < 10) return '';
  if (KR_HOLIDAYS_BY_DATE[dateKey]) return KR_HOLIDAYS_BY_DATE[dateKey];
  const year = parseInt(dateKey.slice(0, 4), 10);
  const mmdd = dateKey.slice(5);
  if (mmdd === '07-17' && year < 2026) return '';
  return FIXED_KR_HOLIDAYS[mmdd] || '';
};

const parseBirthMonthDay = (raw) => {
  const s = (raw || '').trim();
  if (!s) return '';
  let m = 0, d = 0;
  let match = s.match(/^(\d{4})[-./\s]+(\d{1,2})[-./\s]+(\d{1,2})$/);
  if (match) {
    m = parseInt(match[2], 10);
    d = parseInt(match[3], 10);
  } else if ((match = s.match(/^(\d{2})[-./\s]+(\d{1,2})[-./\s]+(\d{1,2})$/))) {
    m = parseInt(match[2], 10);
    d = parseInt(match[3], 10);
  } else if ((match = s.match(/^(\d{4})(\d{2})(\d{2})$/))) {
    m = parseInt(match[2], 10);
    d = parseInt(match[3], 10);
  } else if ((match = s.match(/^(\d{2})(\d{2})(\d{2})$/))) {
    m = parseInt(match[2], 10);
    d = parseInt(match[3], 10);
  } else if ((match = s.match(/^(\d{1,2})[-./월\s]+(\d{1,2})일?$/))) {
    m = parseInt(match[1], 10);
    d = parseInt(match[2], 10);
  }
  if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
    return `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return '';
};

const formatStudentSchoolGrade = (school, grade) => {
  const sch = (school || '').trim();
  const grd = (grade || '').trim();
  const hasGrade = Boolean(grd && grd !== '미지정');
  if (!sch) return hasGrade ? grd : '';
  if (!hasGrade) return sch;
  const gradeNum = grd.replace(/^[초중고]/, '');
  if ((sch.endsWith('초') && grd.startsWith('초')) ||
      (sch.endsWith('중') && grd.startsWith('중')) ||
      (sch.endsWith('고') && grd.startsWith('고'))) {
    return `${sch}${gradeNum}`;
  }
  if ((sch.endsWith('초등학교') && grd.startsWith('초')) ||
      (sch.endsWith('중학교') && grd.startsWith('중')) ||
      (sch.endsWith('고등학교') && grd.startsWith('고'))) {
    return `${sch.replace(/학교$/, '')}${gradeNum}`;
  }
  return `${sch} ${grd}`;
};

const formatBirthdayLabel = (stu) => {
  const sg = formatStudentSchoolGrade(stu.school, stu.grade);
  return sg ? `${stu.studentName}(${sg})생일` : `${stu.studentName} 생일`;
};

const formatTimetableStudentToken = (studentName, grade) => {
  const name = (studentName || '').trim();
  const num = (grade || '').replace(/[^0-9]/g, '');
  return num ? `${name}${num}` : name;
};

const extractTimetableRawTokens = (text) =>
  (text || '')
    .split(/[,\n]+/)
    .map(t => t.trim())
    .filter(Boolean);

const tokenMatchesTimetableStudent = (token, studentName, grade, hasHomonym = false) => {
  const cleanTok = (token || '').trim();
  const name = (studentName || '').trim();
  if (!cleanTok || !name) return false;
  const num = (grade || '').replace(/[^0-9]/g, '');
  const exactWithNum = num ? `${name}${num}` : name;
  if (cleanTok === exactWithNum) return true;
  if (num && (cleanTok === `${name}(${num})` || cleanTok === `${name}(${grade})`)) return true;
  if (cleanTok === name && (!hasHomonym || !num)) return true;
  return false;
};

const textContainsTimetableStudent = (text, studentName, grade, hasHomonym = false) => {
  const commaTokens = extractTimetableRawTokens(text);
  for (const tok of commaTokens) {
    if (tokenMatchesTimetableStudent(tok, studentName, grade, hasHomonym)) return true;
    if (tok.includes(' ')) {
      const subTokens = tok.split(/\s+/).filter(Boolean);
      if (subTokens.some(st => tokenMatchesTimetableStudent(st, studentName, grade, hasHomonym))) return true;
    }
  }
  return false;
};

const STAFF_COLOR_PALETTES = [
  {
    key: 'sky',
    label: '하늘',
    swatch: 'bg-sky-500',
    bubble: 'bg-sky-200/90 text-slate-900 border-sky-300',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    card: 'bg-sky-50/90 border-sky-300 hover:border-sky-400',
    divider: 'border-sky-200/80',
    activeBtn: 'bg-sky-600 text-white shadow-2xs',
    classIdle: 'bg-sky-100/90 text-sky-900 border-sky-300 hover:bg-sky-200/80',
    classActive: 'bg-sky-600 text-white border-sky-700 ring-2 ring-sky-300 shadow-xs'
  },
  {
    key: 'pink',
    label: '분홍',
    swatch: 'bg-pink-500',
    bubble: 'bg-pink-200/85 text-slate-900 border-pink-300',
    badge: 'bg-pink-100 text-pink-900 border-pink-300',
    card: 'bg-pink-50/90 border-pink-300 hover:border-pink-400',
    divider: 'border-pink-200/80',
    activeBtn: 'bg-pink-600 text-white shadow-2xs',
    classIdle: 'bg-pink-100/90 text-pink-900 border-pink-300 hover:bg-pink-200/80',
    classActive: 'bg-pink-600 text-white border-pink-700 ring-2 ring-pink-300 shadow-xs'
  },
  {
    key: 'purple',
    label: '보라',
    swatch: 'bg-purple-500',
    bubble: 'bg-purple-200/85 text-slate-900 border-purple-300',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    card: 'bg-purple-50/90 border-purple-300 hover:border-purple-400',
    divider: 'border-purple-200/80',
    activeBtn: 'bg-purple-600 text-white shadow-2xs',
    classIdle: 'bg-purple-100/90 text-purple-900 border-purple-300 hover:bg-purple-200/80',
    classActive: 'bg-purple-600 text-white border-purple-700 ring-2 ring-purple-300 shadow-xs'
  },
  {
    key: 'emerald',
    label: '초록',
    swatch: 'bg-emerald-500',
    bubble: 'bg-emerald-200/85 text-slate-900 border-emerald-300',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    card: 'bg-emerald-50/90 border-emerald-300 hover:border-emerald-400',
    divider: 'border-emerald-200/80',
    activeBtn: 'bg-emerald-600 text-white shadow-2xs',
    classIdle: 'bg-emerald-100/90 text-emerald-900 border-emerald-300 hover:bg-emerald-200/80',
    classActive: 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-300 shadow-xs'
  },
  {
    key: 'amber',
    label: '노랑',
    swatch: 'bg-amber-500',
    bubble: 'bg-amber-200/85 text-slate-900 border-amber-300',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    card: 'bg-amber-50/90 border-amber-300 hover:border-amber-400',
    divider: 'border-amber-200/80',
    activeBtn: 'bg-amber-500 text-white shadow-2xs',
    classIdle: 'bg-amber-100/90 text-amber-950 border-amber-300 hover:bg-amber-200/80',
    classActive: 'bg-amber-500 text-white border-amber-600 ring-2 ring-amber-300 shadow-xs'
  },
  {
    key: 'teal',
    label: '민트',
    swatch: 'bg-teal-500',
    bubble: 'bg-teal-200/85 text-slate-900 border-teal-300',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
    card: 'bg-teal-50/90 border-teal-300 hover:border-teal-400',
    divider: 'border-teal-200/80',
    activeBtn: 'bg-teal-600 text-white shadow-2xs',
    classIdle: 'bg-teal-100/90 text-teal-900 border-teal-300 hover:bg-teal-200/80',
    classActive: 'bg-teal-600 text-white border-teal-700 ring-2 ring-teal-300 shadow-xs'
  },
  {
    key: 'orange',
    label: '살구',
    swatch: 'bg-orange-500',
    bubble: 'bg-orange-200/85 text-slate-900 border-orange-300',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    card: 'bg-orange-50/90 border-orange-300 hover:border-orange-400',
    divider: 'border-orange-200/80',
    activeBtn: 'bg-orange-500 text-white shadow-2xs',
    classIdle: 'bg-orange-100/90 text-orange-950 border-orange-300 hover:bg-orange-200/80',
    classActive: 'bg-orange-500 text-white border-orange-600 ring-2 ring-orange-300 shadow-xs'
  },
  {
    key: 'indigo',
    label: '남색',
    swatch: 'bg-indigo-500',
    bubble: 'bg-indigo-200/85 text-slate-900 border-indigo-300',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    card: 'bg-indigo-50/90 border-indigo-300 hover:border-indigo-400',
    divider: 'border-indigo-200/80',
    activeBtn: 'bg-indigo-600 text-white shadow-2xs',
    classIdle: 'bg-indigo-100/90 text-indigo-900 border-indigo-300 hover:bg-indigo-200/80',
    classActive: 'bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-300 shadow-xs'
  },
  {
    key: 'rose',
    label: '코랄',
    swatch: 'bg-rose-500',
    bubble: 'bg-rose-200/85 text-slate-900 border-rose-300',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    card: 'bg-rose-50/90 border-rose-300 hover:border-rose-400',
    divider: 'border-rose-200/80',
    activeBtn: 'bg-rose-600 text-white shadow-2xs',
    classIdle: 'bg-rose-100/90 text-rose-900 border-rose-300 hover:bg-rose-200/80',
    classActive: 'bg-rose-600 text-white border-rose-700 ring-2 ring-rose-300 shadow-xs'
  },
  {
    key: 'lime',
    label: '연두',
    swatch: 'bg-lime-500',
    bubble: 'bg-lime-200/85 text-slate-900 border-lime-300',
    badge: 'bg-lime-100 text-lime-900 border-lime-300',
    card: 'bg-lime-50/90 border-lime-300 hover:border-lime-400',
    divider: 'border-lime-200/80',
    activeBtn: 'bg-lime-600 text-white shadow-2xs',
    classIdle: 'bg-lime-100/90 text-lime-950 border-lime-300 hover:bg-lime-200/80',
    classActive: 'bg-lime-600 text-white border-lime-700 ring-2 ring-lime-300 shadow-xs'
  }
];

const STAFF_PALETTE_MAP = Object.fromEntries(STAFF_COLOR_PALETTES.map(p => [p.key, p]));

const DEFAULT_STAFF_PROFILES = [
  { name: '원장', role: 'director', color: 'sky', active: true, pin: '' },
  { name: '문세영T', role: 'teacher', color: 'pink', active: true, pin: '' },
  { name: '최유민T', role: 'teacher', color: 'purple', active: true, pin: '' },
  { name: '박수민T', role: 'teacher', color: 'emerald', active: true, pin: '' },
  { name: '임옥선T', role: 'teacher', color: 'amber', active: true, pin: '' }
];

const DEFAULT_STAFF_COLOR_BY_NAME = Object.fromEntries(DEFAULT_STAFF_PROFILES.map(p => [p.name, p.color]));

const normalizeStaffProfiles = (rawList) => {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return DEFAULT_STAFF_PROFILES.map(p => ({ ...p }));
  }
  const seen = new Set();
  const normalized = [];
  rawList.forEach((item, idx) => {
    const name = String(item?.name || '').trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    const isDir = name === '원장';
    const rawColor = item?.color;
    const validColor = STAFF_PALETTE_MAP[rawColor]
      ? rawColor
      : (DEFAULT_STAFF_COLOR_BY_NAME[name] || STAFF_COLOR_PALETTES[idx % STAFF_COLOR_PALETTES.length].key);
    normalized.push({
      name,
      role: isDir ? 'director' : 'teacher',
      color: validColor,
      active: isDir ? true : item?.active !== false,
      pin: isDir ? '' : String(item?.pin || '').trim(),
      createdAt: item?.createdAt || 0,
      retiredAt: item?.retiredAt || 0
    });
  });
  const dirIndex = normalized.findIndex(p => p.name === '원장');
  if (dirIndex === -1) {
    normalized.unshift({ name: '원장', role: 'director', color: 'sky', active: true, pin: '' });
  } else if (dirIndex > 0) {
    const [dirItem] = normalized.splice(dirIndex, 1);
    normalized.unshift(dirItem);
  }
  return normalized;
};

const NEUTRAL_STAFF_CHAT_THEME = {
  bubble: 'bg-slate-200/85 text-slate-900 border-slate-300',
  badge: 'bg-slate-100 text-slate-800 border-slate-300'
};

const NEUTRAL_STAFF_CARD_THEME = {
  card: 'bg-white border-slate-200 hover:border-indigo-300',
  divider: 'border-slate-100',
  activeBtn: 'bg-indigo-600 text-white shadow-2xs',
  classIdle: 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100',
  classActive: 'bg-slate-800 text-white border-slate-900 ring-2 ring-slate-300 shadow-xs'
};

const HOMEWORK_MARKS = [
  {
    symbol: '○',
    label: '숙제 완성',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-2xs',
    idleClass: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    symbol: '△',
    label: '마무리 미흡',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-2xs',
    idleClass: 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200'
  },
  {
    symbol: '✕',
    label: '숙제 미수행',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-2xs',
    idleClass: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200'
  }
];

const CLASS_BOX_THEMES = [
  {
    dot: 'bg-sky-500',
    pill: 'bg-sky-100 text-sky-900 border-sky-300',
    card: 'bg-sky-50/90 border-sky-300 hover:border-sky-500',
    divider: 'border-sky-200/80',
    accent: 'text-sky-700'
  },
  {
    dot: 'bg-pink-500',
    pill: 'bg-pink-100 text-pink-900 border-pink-300',
    card: 'bg-pink-50/90 border-pink-300 hover:border-pink-500',
    divider: 'border-pink-200/80',
    accent: 'text-pink-700'
  },
  {
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    card: 'bg-emerald-50/90 border-emerald-300 hover:border-emerald-500',
    divider: 'border-emerald-200/80',
    accent: 'text-emerald-700'
  },
  {
    dot: 'bg-amber-500',
    pill: 'bg-amber-100 text-amber-950 border-amber-300',
    card: 'bg-amber-50/90 border-amber-300 hover:border-amber-500',
    divider: 'border-amber-200/80',
    accent: 'text-amber-800'
  },
  {
    dot: 'bg-purple-500',
    pill: 'bg-purple-100 text-purple-900 border-purple-300',
    card: 'bg-purple-50/90 border-purple-300 hover:border-purple-500',
    divider: 'border-purple-200/80',
    accent: 'text-purple-700'
  },
  {
    dot: 'bg-orange-500',
    pill: 'bg-orange-100 text-orange-900 border-orange-300',
    card: 'bg-orange-50/90 border-orange-300 hover:border-orange-500',
    divider: 'border-orange-200/80',
    accent: 'text-orange-700'
  },
  {
    dot: 'bg-teal-500',
    pill: 'bg-teal-100 text-teal-900 border-teal-300',
    card: 'bg-teal-50/90 border-teal-300 hover:border-teal-500',
    divider: 'border-teal-200/80',
    accent: 'text-teal-700'
  },
  {
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    card: 'bg-indigo-50/90 border-indigo-300 hover:border-indigo-500',
    divider: 'border-indigo-200/80',
    accent: 'text-indigo-700'
  }
];

const NEUTRAL_CLASS_BOX_THEME = {
  dot: 'bg-slate-400',
  pill: 'bg-slate-100 text-slate-700 border-slate-300',
  card: 'bg-white border-slate-200 hover:border-slate-400',
  divider: 'border-slate-100',
  accent: 'text-slate-600'
};

const getClassBoxTheme = (className, index = 0) => {
  if (!className || className === '반 미지정') return NEUTRAL_CLASS_BOX_THEME;
  return CLASS_BOX_THEMES[index % CLASS_BOX_THEMES.length];
};

const WEEKDAYS = [
  { key: 'MON', label: 'MON', ko: '월' },
  { key: 'TUE', label: 'TUE', ko: '화' },
  { key: 'WED', label: 'WED', ko: '수' },
  { key: 'THU', label: 'THU', ko: '목' },
  { key: 'FRI', label: 'FRI', ko: '금' },
  { key: 'SAT', label: 'SAT', ko: '토' }
];

const BLOCK_COLORS = [
  { key: 'pink', label: '분홍', bg: 'bg-rose-200/90', text: 'text-slate-900', border: 'border-rose-300', dot: 'bg-rose-400' },
  { key: 'green', label: '연두', bg: 'bg-emerald-200/80', text: 'text-slate-900', border: 'border-emerald-300', dot: 'bg-emerald-500' },
  { key: 'yellow', label: '연노랑', bg: 'bg-amber-100', text: 'text-slate-900', border: 'border-amber-300', dot: 'bg-amber-400' },
  { key: 'blue', label: '하늘', bg: 'bg-sky-200/90', text: 'text-slate-900', border: 'border-sky-300', dot: 'bg-sky-500' },
  { key: 'gold', label: '진노랑', bg: 'bg-yellow-300/90', text: 'text-slate-900', border: 'border-yellow-400', dot: 'bg-yellow-500' },
  { key: 'purple', label: '연보라', bg: 'bg-purple-200/80', text: 'text-slate-900', border: 'border-purple-300', dot: 'bg-purple-500' }
];

const INITIAL_RAW_DATA = `김윤지\t중1\t\t
손아윤\t중1\t리피트개념1-1\t풍산자유형라이트1-1
김서율\t중1\t리피트개념1-1\t풍산자유형라이트1-1
박세은\t중1\t리피트개념1-1\t풍산자유형라이트1-1
박은비\t중1\t리피트개념1-1\t풍산자유형라이트1-1
유아정\t중1\t리피트개념1-1\t풍산자유형라이트1-1
조수연\t중1\trpm프로중1-1\t
조윤재\t중1\t리피트개념1-1\t풍산자유형라이트1-1
남현우\t중2\t짱수학서술형1-2\t
송지효\t중2\t짱수학서술형1-2\t
박서안\t초2\t사고력노크_규칙,\t사고력노크_입체도형
김시윤\t초3\t\t
김지한\t초3\t\t
서승운\t초3\t\t
김경아\t초4\t\t
김소율\t초4\t\t
김주언\t초4\t\t
심소연\t초4\t\t
김민정\t초4\t\t
김민지\t초4\t\t
박서후\t초4\t수력4-1\t리더기본4-1
양지환\t초4\t\t
오하율\t초4\t\t
조하민\t초4\t\t
김인아\t초4\t수학리더 기본응용(3-2)\t
김찬유\t초4\t\t
이로운\t초4\t\t
조연서\t초4\t\t
권주호\t초5\t\t
김서우\t초5\t\t
김시연\t초5\t\t
남윤성\t초5\t\t
박선재\t초5\t\t
정연우\t초5\t\t
정현우\t초5\t\t
황윤아\t초5\t\t
최하율\t초5\t\t
김서호\t초5\t\t
김정민\t초5\t\t
나은서\t초5\t수력충전5-1\t리더기본5-1
박새봄\t초5\t수력충전5-1\t리더기본5-1
서다연\t초5\t수력충전5-1\t리더기본5-1
서승아\t초5\trpm프로 중1-1\t
이선우\t초5\t수력충전5-1\t리더기본5-1
조서현\t초5\t수력충전5-1\t리더기본5-1
김지유\t초5\t\t
남하윤\t초5\t\t
민시아\t초5\t\t
우채인\t초5\t\t
이지한\t초5\t\t
이하린\t초5\t\t
권주하\t초5\t\t
김서율\t초5\t\t
전한빛\t초5\t수력충전5-1\t리더기본5-1
조희서\t초5\t\t
허주하\t초5\t\t
강소윤\t초6\t\t
강한별\t초6\t\t
김서은\t초6\t\t
복다온\t초6\t\t
서진원\t초6\t\t
오승효\t초6\t\t
오하람\t초6\t\t
이소율\t초6\t\t
이예원\t초6\t\t
진유나\t초6\t수력6-1\t리더기본6-1
고지완\t초6\t수력6-1\t리더기본6-1
곽주하\t초6\t\t
김윤서\t초6\t\t
김정윤\t초6\t수력6-1\t리더기본6-1
김지아\t초6\t\t
박가은\t초6\t\t
이서연\t초6\t\t
김하준\t초6\t수력6-1\t리더기본6-1
노민찬\t초6\t수력6-1\t리더기본6-1
박서아\t초6\t\t
이준서\t초6\t\t
이하준\t초6\t\t
이현준\t초6\t\t`;

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getCurrentMonthStr = () => getTodayStr().slice(0, 7);

const DAY_KO_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

const getDateDayKey = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatDateDividerLabel = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yoil = DAY_KO_NAMES[d.getDay()];
  return `${d.getFullYear()}년 ${mm}월 ${dd}일 (${yoil})`;
};

const formatNoticeTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const renderDateDivider = (ts, keyPrefix) => (
  <div key={`${keyPrefix}_${getDateDayKey(ts)}`} className="flex items-center gap-2.5 my-2.5 py-0.5 select-none">
    <div className="flex-1 h-px bg-slate-300" />
    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-slate-600 border border-slate-300 shadow-2xs shrink-0">
      {formatDateDividerLabel(ts)}
    </span>
    <div className="flex-1 h-px bg-slate-300" />
  </div>
);

const buildBillingMessageText = (items) => {
  const bookLines = items.map((it) => `${it.bookTitle} ${Number(it.price) || 0}`).join('\n');
  const totalAmount = items.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
  return `교재비안내\n\n${bookLines}\nㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡ\n${totalAmount.toLocaleString()}\n\n우리1002 544 722853 임채희 \n\n- 입금은 학생이름 +학년 으로 해주세요.\nex)홍길동6`;
};

const parseTimeRangeMinutes = (timeStr) => {
  if (!timeStr) return null;
  const m = timeStr.match(/(\d{1,2})(?::(\d{2}))?\s*[-~]\s*(\d{1,2})(?::(\d{2}))?/);
  if (!m) return null;
  let sh = parseInt(m[1], 10);
  const sm = parseInt(m[2] || '0', 10);
  let eh = parseInt(m[3], 10);
  const em = parseInt(m[4] || '0', 10);
  if (sh >= 1 && sh <= 8) sh += 12;
  if (eh >= 1 && eh <= 10) eh += 12;
  const startMin = sh * 60 + sm;
  const endMin = Math.max(startMin + 40, eh * 60 + em);
  return { startMin, endMin };
};


const parseMakeupDateInfo = (makeupDateTimeStr, fallbackDateStr) => {
  if (!makeupDateTimeStr || !String(makeupDateTimeStr).trim()) return null;
  const raw = String(makeupDateTimeStr).trim();
  const baseYear = fallbackDateStr && /^\d{4}/.test(fallbackDateStr)
    ? parseInt(fallbackDateStr.slice(0, 4), 10)
    : new Date().getFullYear();
  const baseMonth = fallbackDateStr && /^\d{4}-\d{2}/.test(fallbackDateStr)
    ? parseInt(fallbackDateStr.slice(5, 7), 10)
    : (new Date().getMonth() + 1);

  let year = baseYear;
  let month = null;
  let day = null;
  let rest = raw;

  const ymdMatch = raw.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  const mdMatch = raw.match(/(\d{1,2})\s*[/월.-]\s*(\d{1,2})\s*일?/);

  if (ymdMatch) {
    year = parseInt(ymdMatch[1], 10);
    month = parseInt(ymdMatch[2], 10);
    day = parseInt(ymdMatch[3], 10);
    rest = raw.slice(ymdMatch.index + ymdMatch[0].length);
  } else if (mdMatch) {
    month = parseInt(mdMatch[1], 10);
    day = parseInt(mdMatch[2], 10);
    if (baseMonth >= 11 && month <= 2) year = baseYear + 1;
    else if (baseMonth <= 2 && month >= 11) year = baseYear - 1;
    rest = raw.slice(mdMatch.index + mdMatch[0].length);
  } else {
    return null;
  }

  if (!month || !day || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const timeText = rest.replace(/^\s*\([일월화수목금토]\)\s*/, '').trim();
  return { dateKey, timeText };
};


const parseWaitlistScheduleInfo = (item) => {
  const days = [];
  const rawDays = Array.isArray(item.expectedDays) ? item.expectedDays : [];
  if (rawDays.length > 0) {
    days.push(...rawDays);
  } else {
    const src = `${item.expectedTime || ''} ${item.note || ''}`;
    if (src.includes('월')) days.push('MON');
    if (src.includes('화')) days.push('TUE');
    if (src.includes('수')) days.push('WED');
    if (src.includes('목')) days.push('THU');
    if (src.includes('금')) days.push('FRI');
    if (src.includes('토')) days.push('SAT');
  }

  let timeStr = (item.expectedTime || '').trim();
  if (!timeStr && item.note) {
    const m = item.note.match(/(?:월|화|수|목|금|토){1,3}\s*(\d{1,2}(?::\d{2})?(?:\s*[-~]\s*\d{1,2}(?::\d{2})?)?)/);
    if (m) {
      timeStr = m[1].includes(':') || m[1].includes('-') || m[1].includes('~') ? m[1] : `${m[1]}시`;
    }
  }

  let teacher = (item.expectedTeacher || '').trim();
  if (!teacher && item.note) {
    const tm = item.note.match(/\((원장|박수민T?|최유민T?|임옥선T?|문세영T?|박T|최T|임T|문T)\)/);
    if (tm) {
      const rawT = tm[1];
      if (rawT === '원장') teacher = '원장';
      else if (rawT.startsWith('박')) teacher = '박수민T';
      else if (rawT.startsWith('최')) teacher = '최유민T';
      else if (rawT.startsWith('임')) teacher = '임옥선T';
      else if (rawT.startsWith('문')) teacher = '문세영T';
    }
  }

  return { days, timeStr, teacher };
};


const renderTextWithLinks = (text) => {
  if (!text) return null;
  const str = String(text);
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = str.split(urlRegex);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/.test(part)) {
      return (
        <a
          key={`url_${idx}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="text-blue-600 hover:text-blue-800 underline break-all font-medium"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={`txt_${idx}`}>{part}</React.Fragment>;
  });
};

const normalizeHomeworkMark = (val) => {
  if (!val) return '';
  const trimmed = String(val).trim();
  if (trimmed === '○' || trimmed === 'ㅇ' || trimmed === '원' || trimmed === '완료' || trimmed === '숙제 완성') return '○';
  if (trimmed === '△' || trimmed === '세모' || trimmed === '미흡' || trimmed === '마무리 미흡') return '△';
  if (trimmed === '✕' || trimmed === 'X' || trimmed === 'x' || trimmed === '엑스' || trimmed === '안함' || trimmed === '숙제 미수행') return '✕';
  return trimmed;
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => sessionStorage.getItem('academy_user') || '');
  const [selectedLoginUser, setSelectedLoginUser] = useState('원장');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [pins, setPins] = useState({ directorPin: '0000', teacherPin: '1111' });
  const [staffProfiles, setStaffProfiles] = useState(() => DEFAULT_STAFF_PROFILES.map(p => ({ ...p })));
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [newDirectorPin, setNewDirectorPin] = useState('');
  const [newTeacherPin, setNewTeacherPin] = useState('');
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffModalTab, setStaffModalTab] = useState('active');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffColor, setNewStaffColor] = useState('teal');
  const [newStaffPin, setNewStaffPin] = useState('');
  const [newStaffLinkDraft, setNewStaffLinkDraft] = useState('');
  const [editingStaffPinName, setEditingStaffPinName] = useState('');
  const [editingStaffPinValue, setEditingStaffPinValue] = useState('');
  const [editingStaffColorName, setEditingStaffColorName] = useState('');
  const [handoverFromTeacher, setHandoverFromTeacher] = useState('');
  const [handoverToTeacher, setHandoverToTeacher] = useState('');
  const [handoverIncludeStudents, setHandoverIncludeStudents] = useState(true);
  const [handoverIncludeMakeups, setHandoverIncludeMakeups] = useState(true);
  const [handoverIncludeWaitlist, setHandoverIncludeWaitlist] = useState(true);
  const [handoverBusy, setHandoverBusy] = useState(false);

  const isDirector = currentUser === '원장';

  const activeStaffProfiles = useMemo(
    () => staffProfiles.filter(p => p.active !== false),
    [staffProfiles]
  );
  const retiredStaffProfiles = useMemo(
    () => staffProfiles.filter(p => p.active === false && p.name !== '원장'),
    [staffProfiles]
  );
  const activeStaffNames = useMemo(
    () => activeStaffProfiles.map(p => p.name),
    [activeStaffProfiles]
  );
  const retiredStaffNameSet = useMemo(
    () => new Set(retiredStaffProfiles.map(p => p.name)),
    [retiredStaffProfiles]
  );
  const staffProfileMap = useMemo(() => {
    const map = new Map();
    staffProfiles.forEach(p => map.set(p.name, p));
    return map;
  }, [staffProfiles]);

  const getStaffTheme = (staffName) => {
    const profile = staffProfileMap.get(staffName);
    const colorKey = profile?.color || DEFAULT_STAFF_COLOR_BY_NAME[staffName];
    const pal = STAFF_PALETTE_MAP[colorKey];
    if (pal) return { bubble: pal.bubble, badge: pal.badge };
    return NEUTRAL_STAFF_CHAT_THEME;
  };

  const getStaffCardTheme = (staffName) => {
    const profile = staffProfileMap.get(staffName);
    const colorKey = profile?.color || DEFAULT_STAFF_COLOR_BY_NAME[staffName];
    const pal = STAFF_PALETTE_MAP[colorKey];
    if (pal) {
      return {
        card: pal.card,
        divider: pal.divider,
        activeBtn: pal.activeBtn,
        classIdle: pal.classIdle,
        classActive: pal.classActive
      };
    }
    return NEUTRAL_STAFF_CARD_THEME;
  };

  const [records, setRecords] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [monthlyDrafts, setMonthlyDrafts] = useState({});
  const [studentTeachers, setStudentTeachers] = useState({});
  const [notices, setNotices] = useState([]);
  const [pinnedNoticeFiles, setPinnedNoticeFiles] = useState([]);
  const [showPinnedFileUpload, setShowPinnedFileUpload] = useState(false);
  const [pinnedFileMode, setPinnedFileMode] = useState('file'); // 'file' | 'link'
  const [pinnedFileTitle, setPinnedFileTitle] = useState('');
  const [pinnedFileLinkUrl, setPinnedFileLinkUrl] = useState('');
  const [pinnedFileColor, setPinnedFileColor] = useState('auto');
  const [pinnedFileBusy, setPinnedFileBusy] = useState(false);
  const [staffChats, setStaffChats] = useState([]);
  const [makeups, setMakeups] = useState([]);
  const [timetables, setTimetables] = useState({});
  const [draftTimetables, setDraftTimetables] = useState({});
  const [customTimetableSets, setCustomTimetableSets] = useState([]);
  const [selectedCustomTtSetId, setSelectedCustomTtSetId] = useState(null);
  const [showAddCustomTtSet, setShowAddCustomTtSet] = useState(false);
  const [newCustomTtName, setNewCustomTtName] = useState('');
  const [newCustomTtCopyRegular, setNewCustomTtCopyRegular] = useState(false);
  const [isRenamingCustomTt, setIsRenamingCustomTt] = useState(false);
  const [renameCustomTtName, setRenameCustomTtName] = useState('');
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('notices');
  const [gradeFilter, setGradeFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [showPaidSection, setShowPaidSection] = useState(true);

  const [noticeCategory, setNoticeCategory] = useState('weekly');
  const [noticeText, setNoticeText] = useState('');
  const [noticeFilter, setNoticeFilter] = useState('전체');

  const [chatTag, setChatTag] = useState('전달');
  const [chatText, setChatText] = useState('');
  const [chatAttachment, setChatAttachment] = useState(null); // { fileName, mimeType, sizeBytes, isImage, dataUrl }
  const [chatAttachBusy, setChatAttachBusy] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null); // { src, title, fileName }
  const [chatRecipient, setChatRecipient] = useState('전체');
  const [chatVisibilityFilter, setChatVisibilityFilter] = useState('전체');
  const [chatAuthorFilter, setChatAuthorFilter] = useState('전체');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [openReplyId, setOpenReplyId] = useState(null);
  const [replyInputs, setReplyInputs] = useState({});
  const noticeContainerRef = useRef(null);
  const staffChatContainerRef = useRef(null);

  const [ttTeacher, setTtTeacher] = useState('원장');
  const [ttIsDraftMode, setTtIsDraftMode] = useState(false);
  const [showAddProspectiveTt, setShowAddProspectiveTt] = useState(false);
  const [newProspectiveName, setNewProspectiveName] = useState('');
  const [isRenamingProspectiveTt, setIsRenamingProspectiveTt] = useState(false);
  const [renameProspectiveName, setRenameProspectiveName] = useState('');
  const [ttTitleEdit, setTtTitleEdit] = useState('');
  const [ttShowSat, setTtShowSat] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [blockDays, setBlockDays] = useState(['MON', 'WED', 'FRI']);
  const [blockTimeStr, setBlockTimeStr] = useState('3:00-4:20');
  const [blockLabel, setBlockLabel] = useState('');
  const [blockColor, setBlockColor] = useState('pink');
  const [blockStudentsText, setBlockStudentsText] = useState('');
  const [showBlockStudentPicker, setShowBlockStudentPicker] = useState(true);
  const [blockPickerSearch, setBlockPickerSearch] = useState('');
  const [blockPickerOnlyUnplaced, setBlockPickerOnlyUnplaced] = useState(false);
  const [expandedTtPickerGroups, setExpandedTtPickerGroups] = useState({});
  const [showTtPlacementSummary, setShowTtPlacementSummary] = useState(false);
  const [ttSummaryViewMode, setTtSummaryViewMode] = useState('placed');

  const [waitName, setWaitName] = useState('');
  const [waitSchool, setWaitSchool] = useState('');
  const [waitGrade, setWaitGrade] = useState('초5');
  const [waitPhone, setWaitPhone] = useState('');
  const [waitExpectedDays, setWaitExpectedDays] = useState([]);
  const [waitExpectedTime, setWaitExpectedTime] = useState('');
  const [waitExpectedTeacher, setWaitExpectedTeacher] = useState('');
  const [waitNote, setWaitNote] = useState('');
  const [editingWaitId, setEditingWaitId] = useState(null);
  const [showWaitlistTimetable, setShowWaitlistTimetable] = useState(true);
  const [enrollingWaitItem, setEnrollingWaitItem] = useState(null);
  const [enrollTeacher, setEnrollTeacher] = useState('');
  const [enrollClass, setEnrollClass] = useState('');

  const [absDate, setAbsDate] = useState(getTodayStr());
  const [absGrade, setAbsGrade] = useState('전체');
  const [absStudentName, setAbsStudentName] = useState('');
  const [absReason, setAbsReason] = useState('');
  const [absMakeupTime, setAbsMakeupTime] = useState('');
  const [absMakeupTeacher, setAbsMakeupTeacher] = useState('원장');
  const [absMakeupContent, setAbsMakeupContent] = useState('');
  const [makeupEdits, setMakeupEdits] = useState({});
  const [makeupTeacherFilter, setMakeupTeacherFilter] = useState('전체');
  const [showCompletedMakeups, setShowCompletedMakeups] = useState(false);
  const [selectedMakeup, setSelectedMakeup] = useState(null);
  const [makeupCalMonth, setMakeupCalMonth] = useState(getCurrentMonthStr());
  const [showMakeupCalendar, setShowMakeupCalendar] = useState(true);

  const [directorEvents, setDirectorEvents] = useState([]);
  const [calViewMode, setCalViewMode] = useState('academy');
  const [dirCalMonth, setDirCalMonth] = useState(getCurrentMonthStr());
  const [dirCalCategoryFilter, setDirCalCategoryFilter] = useState('all');
  const [acadCalMonth, setAcadCalMonth] = useState(getCurrentMonthStr());
  const [acadCalCategoryFilter, setAcadCalCategoryFilter] = useState('all');
  const [selectedPublicEvent, setSelectedPublicEvent] = useState(null);
  const [showBirthdayPopup, setShowBirthdayPopup] = useState(false);
  const birthdayPopupShownRef = useRef('');
  const [showDirEventModal, setShowDirEventModal] = useState(false);
  const [editingDirEventId, setEditingDirEventId] = useState(null);
  const [dirEventTitle, setDirEventTitle] = useState('');
  const [dirEventCategory, setDirEventCategory] = useState('level_consult');
  const [dirEventStartDate, setDirEventStartDate] = useState(getTodayStr());
  const [dirEventEndDate, setDirEventEndDate] = useState(getTodayStr());
  const [dirEventTime, setDirEventTime] = useState('');
  const [dirEventMemo, setDirEventMemo] = useState('');

  const [newStudentName, setNewStudentName] = useState('');
  const [newGrade, setNewGrade] = useState('초5');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [showExcelBookImport, setShowExcelBookImport] = useState(false);

  const [regStudentName, setRegStudentName] = useState('');
  const [regStudentSchool, setRegStudentSchool] = useState('');
  const [regStudentGrade, setRegStudentGrade] = useState('초5');
  const [regStudentTeacher, setRegStudentTeacher] = useState('');
  const [regStudentClass, setRegStudentClass] = useState('');
  const [regStudentBirthDate, setRegStudentBirthDate] = useState('');
  const [regStudentPhone, setRegStudentPhone] = useState('');
  const [regStudentMemo, setRegStudentMemo] = useState('');

  const [logEntryMode, setLogEntryMode] = useState('batch');
  const [showLogInputForm, setShowLogInputForm] = useState(true);
  const [logViewMode, setLogViewMode] = useState('student');
  const [expandedLogTeachers, setExpandedLogTeachers] = useState({});
  const [selectedLogStudent, setSelectedLogStudent] = useState(null);
  const [collapsedLogClasses, setCollapsedLogClasses] = useState({});
  const [collapsedLogDates, setCollapsedLogDates] = useState({});
  const [logDate, setLogDate] = useState(getTodayStr());
  const [logTeacher, setLogTeacher] = useState('원장');
  const [logClassTime, setLogClassTime] = useState('');
  const [logGrade, setLogGrade] = useState('전체');
  const [logStudentName, setLogStudentName] = useState('');
  const [logProgress, setLogProgress] = useState('');
  const [logAttitude, setLogAttitude] = useState('');
  const [logHomework, setLogHomework] = useState('');
  const [logHomeworkNote, setLogHomeworkNote] = useState('');
  const [logAttendance, setLogAttendance] = useState('present');
  const [logAbsenceReason, setLogAbsenceReason] = useState('');
  const [logSyncMakeup, setLogSyncMakeup] = useState(true);
  const [editingLogId, setEditingLogId] = useState(null);
  const [showAllStudentsInLog, setShowAllStudentsInLog] = useState(false);

  const [selectedBatchClass, setSelectedBatchClass] = useState('');
  const [newBatchClassInput, setNewBatchClassInput] = useState('');
  const [batchEntries, setBatchEntries] = useState({});
  const [commonProgress, setCommonProgress] = useState('');
  const [commonHomework, setCommonHomework] = useState('');
  const [commonHomeworkNote, setCommonHomeworkNote] = useState('');
  const [showClassRosterPicker, setShowClassRosterPicker] = useState(false);
  const [classPickerSearch, setClassPickerSearch] = useState('');

  const [filterLogDate, setFilterLogDate] = useState('');
  const [filterLogTeacher, setFilterLogTeacher] = useState('전체');

  const [reportMonth, setReportMonth] = useState(getCurrentMonthStr());
  const [reportTeacherFilter, setReportTeacherFilter] = useState('전체');
  const [reportSentFilter, setReportSentFilter] = useState('전체');
  const [editedMessages, setEditedMessages] = useState({});

  const [assignTeacherFilter, setAssignTeacherFilter] = useState('전체');
  const [assignSchoolFilter, setAssignSchoolFilter] = useState('전체');
  const [assignSortBy, setAssignSortBy] = useState('name');
  const [assignPasteText, setAssignPasteText] = useState('');
  const [rosterStatusTab, setRosterStatusTab] = useState('active'); // 'active' | 'paused' | 'withdrawn'
  const [pausedSearchQuery, setPausedSearchQuery] = useState('');
  const [pauseModalStudent, setPauseModalStudent] = useState(null);
  const [pauseDateInput, setPauseDateInput] = useState(getTodayStr());
  const [pauseReturnDateInput, setPauseReturnDateInput] = useState('');
  const [pauseReasonInput, setPauseReasonInput] = useState('');
  const [withdrawnSearchQuery, setWithdrawnSearchQuery] = useState('');
  const [withdrawModalStudent, setWithdrawModalStudent] = useState(null);
  const [withdrawDateInput, setWithdrawDateInput] = useState(getTodayStr());
  const [withdrawReasonInput, setWithdrawReasonInput] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  useEffect(() => {
    const unsub = onSnapshot(SETTINGS_DOC, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setPins({
          directorPin: data.directorPin || '0000',
          teacherPin: data.teacherPin || '1111'
        });
        setStaffProfiles(normalizeStaffProfiles(data.staffProfiles));
      } else {
        setStaffProfiles(DEFAULT_STAFF_PROFILES.map(p => ({ ...p })));
      }
      setSettingsLoaded(true);
    }, () => setSettingsLoaded(true));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!activeStaffNames.includes(selectedLoginUser)) {
      setSelectedLoginUser('원장');
    }
  }, [activeStaffNames, selectedLoginUser]);

  useEffect(() => {
    if (!settingsLoaded || !currentUser || currentUser === '원장') return;
    if (!activeStaffNames.includes(currentUser)) {
      sessionStorage.removeItem('academy_user');
      setCurrentUser('');
      setPinInput('');
      setLoginError('퇴직(비활성) 처리된 계정입니다. 원장님께 문의해 주세요.');
    }
  }, [settingsLoaded, currentUser, activeStaffNames]);

  useEffect(() => {
    if (currentUser) {
      setLogTeacher(currentUser);
      setAbsMakeupTeacher(currentUser);
      setTtTeacher(currentUser);
      setRegStudentTeacher(currentUser === '원장' ? '' : currentUser);
      setActiveTab('notices');
      if (currentUser === '원장') {
        setFilterLogTeacher('전체');
        setReportTeacherFilter('전체');
        setMakeupTeacherFilter('전체');
        setShowAllStudentsInLog(false);
      } else {
        setFilterLogTeacher('전체');
        setReportTeacherFilter(currentUser);
        setMakeupTeacherFilter('전체');
        setShowAllStudentsInLog(false);
      }
      setExpandedLogTeachers({ [currentUser]: true });
      setChatRecipient('전체');
      setChatVisibilityFilter('전체');
      setChatAuthorFilter('전체');
      setChatSearchQuery('');
      setCalViewMode('academy');
      setTtIsDraftMode(false);
      setShowTtPlacementSummary(false);
    }
  }, [currentUser]);

  useEffect(() => {
    const unsubBooks = onSnapshot(collection(db, COLLECTION_NAME), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
      setRecords(list);
      const validSet = new Set(list.map(item => item.id));
      setSelectedIds(prev => prev.filter(id => validSet.has(id)));
      setLoading(false);
    }, () => setLoading(false));

    const unsubLogs = onSnapshot(collection(db, LOGS_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => {
        const dateCmp = (b.date || '').localeCompare(a.date || '');
        if (dateCmp !== 0) return dateCmp;
        const timeB = b.updatedAt || b.createdAt || 0;
        const timeA = a.updatedAt || a.createdAt || 0;
        return timeB - timeA;
      });
      setDailyLogs(list);
    }, () => {});

    const unsubReports = onSnapshot(collection(db, REPORTS_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => { map[docSnap.id] = docSnap.data(); });
      setMonthlyDrafts(map);
    }, () => {});

    const unsubAssign = onSnapshot(collection(db, STUDENT_TEACHER_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => { map[docSnap.id] = docSnap.data(); });
      setStudentTeachers(map);
    }, () => {});

    const unsubNotices = onSnapshot(collection(db, NOTICES_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      setNotices(list);
    }, () => {});

    const unsubNoticeFiles = onSnapshot(collection(db, NOTICE_FILES_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      setPinnedNoticeFiles(list);
    }, () => {});

    const unsubStaffChats = onSnapshot(collection(db, STAFF_CHAT_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      setStaffChats(list);
    }, () => {});

    const unsubMakeups = onSnapshot(collection(db, MAKEUPS_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMakeups(list);
    }, () => {});

    const unsubTimetables = onSnapshot(collection(db, TIMETABLE_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => { map[docSnap.id] = docSnap.data(); });
      setTimetables(map);
    }, () => {});

    const unsubCustomTtSets = onSnapshot(collection(db, CUSTOM_TIMETABLE_SETS_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => { list.push({ id: docSnap.id, ...docSnap.data() }); });
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      setCustomTimetableSets(list);
    }, () => {});

    const unsubWaitlist = onSnapshot(collection(db, WAITLIST_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setWaitlist(list);
    }, () => {});

    return () => {
      unsubBooks();
      unsubLogs();
      unsubReports();
      unsubAssign();
      unsubNotices();
      unsubNoticeFiles();
      unsubStaffChats();
      unsubMakeups();
      unsubTimetables();
      unsubCustomTtSets();
      unsubWaitlist();
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setDirectorEvents([]);
      return;
    }
    const unsubDirCal = onSnapshot(collection(db, DIRECTOR_CALENDAR_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!isDirector && DIRECTOR_ONLY_CATEGORY_KEYS.includes(data.category)) return;
        list.push({ id: docSnap.id, ...data });
      });
      list.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || '') || (a.timeText || '').localeCompare(b.timeText || '') || (a.createdAt || 0) - (b.createdAt || 0));
      setDirectorEvents(list);
    }, () => {});
    return () => unsubDirCal();
  }, [currentUser, isDirector]);

  useEffect(() => {
    if (!isDirector) {
      setDraftTimetables({});
      setTtIsDraftMode(false);
      return;
    }
    const unsubDraftTt = onSnapshot(collection(db, DRAFT_TIMETABLE_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => { map[docSnap.id] = docSnap.data(); });
      setDraftTimetables(map);
    }, () => {});
    return () => unsubDraftTt();
  }, [isDirector]);

  useEffect(() => {
    if (activeTab === 'notices' && !loading && currentUser) {
      const scrollBothToBottom = () => {
        if (noticeContainerRef.current) {
          noticeContainerRef.current.scrollTop = noticeContainerRef.current.scrollHeight;
        }
        if (staffChatContainerRef.current) {
          staffChatContainerRef.current.scrollTop = staffChatContainerRef.current.scrollHeight;
        }
      };
      scrollBothToBottom();
      const rafId = requestAnimationFrame(scrollBothToBottom);
      const timerId = setTimeout(scrollBothToBottom, 120);
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
      };
    }
  }, [notices, staffChats, noticeFilter, chatVisibilityFilter, chatAuthorFilter, chatSearchQuery, activeTab, currentUser, loading]);

  const isDraftTimetableActive = isDirector && ttIsDraftMode;
  const activeTimetableCollection = isDraftTimetableActive ? DRAFT_TIMETABLE_COLLECTION : TIMETABLE_COLLECTION;

  const activeCustomTtSet = useMemo(() => {
    if (isDraftTimetableActive || !selectedCustomTtSetId) return null;
    return customTimetableSets.find(s => s.id === selectedCustomTtSetId) || null;
  }, [isDraftTimetableActive, selectedCustomTtSetId, customTimetableSets]);

  const prospectiveDraftTeachers = useMemo(() => {
    return Object.entries(draftTimetables)
      .filter(([key]) => !activeStaffNames.includes(key) && !retiredStaffNameSet.has(key))
      .sort((a, b) => (a[1]?.createdAt || 0) - (b[1]?.createdAt || 0) || a[0].localeCompare(b[0], 'ko'))
      .map(([key]) => key);
  }, [draftTimetables, activeStaffNames, retiredStaffNameSet]);

  const isProspectiveTtSelected = isDraftTimetableActive && !activeStaffNames.includes(ttTeacher);

  const defaultTimetableTitle = useMemo(() => {
    const yy = String(new Date().getFullYear()).slice(2);
    const mm = new Date().getMonth() + 1;
    if (isDraftTimetableActive) return `${yy}년 ${mm}월 예비 (${ttTeacher})`;
    if (activeCustomTtSet) return `${activeCustomTtSet.name} (${ttTeacher})`;
    return `${yy}년 ${mm}월 (${ttTeacher})`;
  }, [ttTeacher, isDraftTimetableActive, activeCustomTtSet]);

  const currentTimetableDoc = useMemo(() => {
    if (isDraftTimetableActive) {
      return draftTimetables[ttTeacher] || { title: defaultTimetableTitle, blocks: [] };
    }
    if (activeCustomTtSet) {
      return (activeCustomTtSet.teachers && activeCustomTtSet.teachers[ttTeacher]) || { title: defaultTimetableTitle, blocks: [] };
    }
    return timetables[ttTeacher] || { title: defaultTimetableTitle, blocks: [] };
  }, [isDraftTimetableActive, activeCustomTtSet, draftTimetables, timetables, ttTeacher, defaultTimetableTitle]);

  useEffect(() => {
    setTtTitleEdit(currentTimetableDoc.title || defaultTimetableTitle);
  }, [ttTeacher, isDraftTimetableActive, activeCustomTtSet?.id, currentTimetableDoc.title, defaultTimetableTitle]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!activeStaffNames.includes(selectedLoginUser)) {
      setLoginError('비활성(퇴직) 계정은 접속할 수 없습니다.');
      return;
    }
    const profile = staffProfileMap.get(selectedLoginUser);
    const expectedPin = selectedLoginUser === '원장'
      ? pins.directorPin
      : ((profile?.pin || '').trim() || pins.teacherPin);
    if (pinInput.trim() === expectedPin) {
      sessionStorage.setItem('academy_user', selectedLoginUser);
      setCurrentUser(selectedLoginUser);
      setPinInput('');
      setLoginError('');
    } else {
      setLoginError('비밀번호가 일치하지 않습니다.');
    }
  };

  const handleLogout = () => {
    birthdayPopupShownRef.current = '';
    setShowBirthdayPopup(false);
    setCalViewMode('academy');
    setShowStaffModal(false);
    setTtIsDraftMode(false);
    setShowTtPlacementSummary(false);
    setActiveTab('notices');
    sessionStorage.removeItem('academy_user');
    setCurrentUser('');
    setPinInput('');
  };

  const handleSavePins = async (e) => {
    e.preventDefault();
    await setDoc(SETTINGS_DOC, {
      directorPin: newDirectorPin.trim() || pins.directorPin,
      teacherPin: newTeacherPin.trim() || pins.teacherPin
    }, { merge: true });
    setShowPinModal(false);
    setNewDirectorPin('');
    setNewTeacherPin('');
    showToast('비밀번호가 변경되었습니다.');
  };

  const saveStaffProfilesToDb = async (nextProfiles) => {
    const cleaned = normalizeStaffProfiles(nextProfiles).map(p => ({
      name: p.name,
      role: p.role,
      color: p.color,
      active: p.active,
      pin: p.pin || '',
      createdAt: p.createdAt || 0,
      retiredAt: p.retiredAt || 0
    }));
    await setDoc(SETTINGS_DOC, { staffProfiles: cleaned }, { merge: true });
  };

  const pickNextUnusedStaffColor = (profiles) => {
    const used = new Set(profiles.filter(p => p.active !== false).map(p => p.color));
    const unused = STAFF_COLOR_PALETTES.find(pal => !used.has(pal.key));
    return unused ? unused.key : STAFF_COLOR_PALETTES[profiles.length % STAFF_COLOR_PALETTES.length].key;
  };

  const [prevTabBeforeStaffHr, setPrevTabBeforeStaffHr] = useState('notices');

  const openStaffManageModal = (initialTab = 'active') => {
    if (!isDirector) return;
    if (activeTab !== 'staff_hr' && activeTab !== 'academy_expenses') {
      setPrevTabBeforeStaffHr(activeTab);
    }
    setStaffModalTab(initialTab);
    setNewStaffName('');
    setNewStaffColor(pickNextUnusedStaffColor(staffProfiles));
    setNewStaffPin('');
    setNewStaffLinkDraft('');
    setEditingStaffPinName('');
    setEditingStaffPinValue('');
    setEditingStaffColorName('');
    setActiveTab('staff_hr');
  };

  const openAcademyExpensesPage = () => {
    if (!isDirector) return;
    if (activeTab !== 'staff_hr' && activeTab !== 'academy_expenses') {
      setPrevTabBeforeStaffHr(activeTab);
    }
    setActiveTab('academy_expenses');
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = newStaffName.trim().replace(/[\/]/g, '');
    if (!cleanName) {
      alert('선생님 이름을 입력해 주세요. (예: 김지현T)');
      return;
    }
    const existing = staffProfiles.find(p => p.name === cleanName);
    if (existing) {
      if (existing.active === false) {
        alert(`'${cleanName}' 선생님은 퇴직 목록에 있습니다. '퇴직 선생님' 탭에서 [재직 복구]를 눌러 주세요.`);
      } else {
        alert(`'${cleanName}' 선생님이 이미 등록되어 있습니다.`);
      }
      return;
    }
    const newProfile = {
      name: cleanName,
      role: 'teacher',
      color: STAFF_PALETTE_MAP[newStaffColor] ? newStaffColor : 'teal',
      active: true,
      pin: newStaffPin.trim(),
      createdAt: Date.now(),
      retiredAt: 0
    };
    const nextProfiles = [...staffProfiles, newProfile];
    await saveStaffProfilesToDb(nextProfiles);

    if (newStaffLinkDraft && draftTimetables[newStaffLinkDraft]) {
      const oldDoc = draftTimetables[newStaffLinkDraft];
      const nextTitle = (oldDoc.title || '').includes(newStaffLinkDraft)
        ? oldDoc.title.replace(newStaffLinkDraft, cleanName)
        : (oldDoc.title || `예비 (${cleanName})`);
      await setDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, cleanName), {
        ...oldDoc,
        title: nextTitle,
        isProspective: false,
        updatedAt: Date.now()
      });
      await deleteDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, newStaffLinkDraft));
    }

    setNewStaffName('');
    setNewStaffPin('');
    setNewStaffLinkDraft('');
    setNewStaffColor(pickNextUnusedStaffColor(nextProfiles));
    showToast(
      newStaffLinkDraft
        ? `[${cleanName}] 선생님이 추가되고 [${newStaffLinkDraft}] 예비 시간표가 연결되었습니다.`
        : `[${cleanName}] 선생님이 추가되었습니다.`
    );
  };

  const handleMoveStaffOrder = async (staffName, direction) => {
    if (!isDirector || staffName === '원장') return;
    const activeList = staffProfiles.filter(p => p.active !== false);
    const retiredList = staffProfiles.filter(p => p.active === false);
    const idx = activeList.findIndex(p => p.name === staffName);
    if (idx <= 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 1 || targetIdx >= activeList.length) return;
    const reordered = [...activeList];
    [reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]];
    await saveStaffProfilesToDb([...reordered, ...retiredList]);
    showToast(`[${staffName}] 표시 순서가 변경되었습니다.`);
  };

  const handleChangeStaffColor = async (staffName, colorKey) => {
    if (!isDirector || !STAFF_PALETTE_MAP[colorKey]) return;
    const nextProfiles = staffProfiles.map(p =>
      p.name === staffName ? { ...p, color: colorKey } : p
    );
    await saveStaffProfilesToDb(nextProfiles);
    setEditingStaffColorName('');
    showToast(`[${staffName}] 색상이 '${STAFF_PALETTE_MAP[colorKey].label}'으로 변경되었습니다.`);
  };

  const handleSaveStaffPin = async (staffName, pinVal) => {
    if (!isDirector || staffName === '원장') return;
    const cleanedPin = String(pinVal || '').trim();
    const nextProfiles = staffProfiles.map(p =>
      p.name === staffName ? { ...p, pin: cleanedPin } : p
    );
    await saveStaffProfilesToDb(nextProfiles);
    setEditingStaffPinName('');
    setEditingStaffPinValue('');
    showToast(
      cleanedPin
        ? `[${staffName}] 개별 비밀번호가 설정되었습니다.`
        : `[${staffName}] 공용 비밀번호 사용으로 전환되었습니다.`
    );
  };

  const handleRestoreStaff = async (staffName) => {
    if (!isDirector || staffName === '원장') return;
    const nextProfiles = staffProfiles.map(p =>
      p.name === staffName ? { ...p, active: true, retiredAt: 0 } : p
    );
    await saveStaffProfilesToDb(nextProfiles);
    showToast(`[${staffName}] 선생님이 재직 상태로 복구되었습니다.`);
  };

  const handleSaveWaitlistStudent = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = waitName.trim();
    if (!cleanName) return;

    const payload = {
      studentName: cleanName,
      school: waitSchool.trim(),
      grade: waitGrade,
      parentPhone: waitPhone.trim(),
      expectedDays: waitExpectedDays,
      expectedTime: waitExpectedTime.trim(),
      expectedTeacher: waitExpectedTeacher,
      note: waitNote.trim(),
      updatedAt: Date.now()
    };

    if (editingWaitId) {
      await updateDoc(doc(db, WAITLIST_COLLECTION, editingWaitId), payload);
      setEditingWaitId(null);
      showToast(`${cleanName} 대기학생 정보가 수정되었습니다.`);
    } else {
      await setDoc(doc(db, WAITLIST_COLLECTION, `wait_${Date.now()}`), {
        ...payload,
        createdAt: Date.now()
      });
      showToast(`${cleanName} 학생이 대기학생 목록에 추가되었습니다.`);
    }

    setWaitName('');
    setWaitSchool('');
    setWaitPhone('');
    setWaitExpectedDays([]);
    setWaitExpectedTime('');
    setWaitExpectedTeacher('');
    setWaitNote('');
  };

  const handleEditWaitlistStudent = (item) => {
    if (!isDirector) return;
    const parsed = parseWaitlistScheduleInfo(item);
    setEditingWaitId(item.id);
    setWaitName(item.studentName || '');
    setWaitSchool(item.school || '');
    setWaitGrade(item.grade || '초5');
    setWaitPhone(item.parentPhone || '');
    setWaitExpectedDays(Array.isArray(item.expectedDays) && item.expectedDays.length > 0 ? item.expectedDays : parsed.days);
    setWaitExpectedTime(item.expectedTime || parsed.timeStr || '');
    setWaitExpectedTeacher(item.expectedTeacher || parsed.teacher || '');
    setWaitNote(item.note || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteWaitlistStudent = async (item) => {
    if (!isDirector || !item?.id) return;
    if (!window.confirm(`[${item.studentName || '대기학생'}] 대기학생 기록을 삭제하시겠습니까?`)) return;
    try {
      await deleteDoc(doc(db, WAITLIST_COLLECTION, item.id));
      if (editingWaitId === item.id) {
        setEditingWaitId(null);
        setWaitName('');
        setWaitSchool('');
        setWaitPhone('');
        setWaitExpectedDays([]);
        setWaitExpectedTime('');
        setWaitExpectedTeacher('');
        setWaitNote('');
      }
      showToast(`${item.studentName} 대기학생이 삭제되었습니다.`);
    } catch (err) {
      alert('대기학생 삭제 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const openEnrollModal = (item) => {
    if (!isDirector) return;
    const parsed = parseWaitlistScheduleInfo(item);
    const dayKoMap = { MON: '월', TUE: '화', WED: '수', THU: '목', FRI: '금', SAT: '토' };
    const daysKoStr = parsed.days.map(d => dayKoMap[d] || '').join('');
    const tShort = parsed.teacher ? parsed.teacher.replace('수민T', 'T').replace('유민T', 'T').replace('옥선T', 'T').replace('세영T', 'T') : '';
    const autoClass = daysKoStr && parsed.timeStr
      ? `${tShort ? `${tShort}_` : ''}${daysKoStr}${parsed.timeStr.replace(/시$/, '')}`
      : '';
    setEnrollingWaitItem(item);
    setEnrollTeacher(parsed.teacher || '');
    setEnrollClass(autoClass);
  };

  const handleConfirmEnrollStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !enrollingWaitItem) return;

    const target = enrollingWaitItem;
    const docId = `${target.studentName}_${target.grade}`;

    try {
      const existing = studentTeachers[docId] || {};
      const incomingNote = (target.note || '').trim();
      const mergedMemo = existing.memo && incomingNote && !existing.memo.includes(incomingNote)
        ? `${existing.memo}\n${incomingNote}`
        : (incomingNote || existing.memo || '');
      const batch = writeBatch(db);
      batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
        studentName: target.studentName,
        grade: target.grade,
        school: target.school || existing.school || '',
        parentPhone: (target.parentPhone || '').trim() || existing.parentPhone || '',
        memo: mergedMemo,
        teacher: enrollTeacher || '',
        classTime: enrollClass.trim() || '',
        status: 'active',
        createdAt: existing.createdAt || Date.now(),
        updatedAt: Date.now()
      }, { merge: true });
      batch.delete(doc(db, WAITLIST_COLLECTION, target.id));
      await batch.commit();

      setEnrollingWaitItem(null);
      setEnrollTeacher('');
      setEnrollClass('');
      setGradeFilter('전체');
      setSearchQuery('');
      setActiveTab('assign');
      showToast(`${target.studentName}(${target.grade}) 학생이 정식 등록되어 학생 명단으로 이동했습니다.`);
    } catch (err) {
      alert('정식 등록 처리 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const saveActiveTimetableForTeacher = async (teacherKey, { title, blocks }) => {
    const now = Date.now();
    if (activeCustomTtSet) {
      const nextTeachers = {
        ...(activeCustomTtSet.teachers || {}),
        [teacherKey]: {
          title,
          blocks,
          updatedAt: now
        }
      };
      await setDoc(doc(db, CUSTOM_TIMETABLE_SETS_COLLECTION, activeCustomTtSet.id), {
        teachers: nextTeachers,
        updatedAt: now
      }, { merge: true });
      return;
    }
    await setDoc(doc(db, activeTimetableCollection, teacherKey), {
      title,
      blocks,
      updatedAt: now
    }, { merge: true });
  };

  const handleCreateCustomTimetableSet = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = newCustomTtName.trim();
    if (!cleanName) {
      alert('새 시간표 이름을 입력해 주세요. (예: 2027 겨울방학 시간표)');
      return;
    }
    if (customTimetableSets.some(s => s.name === cleanName)) {
      alert(`'${cleanName}' 시간표가 이미 있습니다. 다른 이름을 입력해 주세요.`);
      return;
    }
    const now = Date.now();
    const newId = `ttset_${now}_${Math.random().toString(36).slice(2, 6)}`;
    const initialTeachers = {};
    if (newCustomTtCopyRegular) {
      activeStaffNames.forEach(staff => {
        const regDoc = timetables[staff];
        initialTeachers[staff] = {
          title: `${cleanName} (${staff})`,
          blocks: (regDoc?.blocks || []).map(b => ({ ...b })),
          updatedAt: now
        };
      });
    }
    await setDoc(doc(db, CUSTOM_TIMETABLE_SETS_COLLECTION, newId), {
      name: cleanName,
      teachers: initialTeachers,
      createdAt: now,
      updatedAt: now
    });
    setTtIsDraftMode(false);
    setSelectedCustomTtSetId(newId);
    setNewCustomTtName('');
    setNewCustomTtCopyRegular(false);
    setShowAddCustomTtSet(false);
    showToast(`특정 시간표 [${cleanName}]이(가) 생성되었습니다!`);
  };

  const handleRenameCustomTimetableSet = async (e) => {
    e.preventDefault();
    if (!isDirector || !activeCustomTtSet) return;
    const cleanName = renameCustomTtName.trim();
    if (!cleanName || cleanName === activeCustomTtSet.name) {
      setIsRenamingCustomTt(false);
      return;
    }
    const oldName = activeCustomTtSet.name;
    const updatedTeachers = { ...(activeCustomTtSet.teachers || {}) };
    Object.keys(updatedTeachers).forEach(tKey => {
      const tDoc = updatedTeachers[tKey];
      if (tDoc && typeof tDoc.title === 'string' && tDoc.title.includes(oldName)) {
        updatedTeachers[tKey] = { ...tDoc, title: tDoc.title.replace(oldName, cleanName) };
      }
    });
    await setDoc(doc(db, CUSTOM_TIMETABLE_SETS_COLLECTION, activeCustomTtSet.id), {
      name: cleanName,
      teachers: updatedTeachers,
      updatedAt: Date.now()
    }, { merge: true });
    setIsRenamingCustomTt(false);
    showToast(`시간표 이름이 [${cleanName}](으)로 변경되었습니다.`);
  };

  const handleCopyRegularToCustomTeacher = async () => {
    if (!isDirector || !activeCustomTtSet) return;
    const regDoc = timetables[ttTeacher];
    if (!regDoc || !(regDoc.blocks || []).length) {
      alert(`현재 정규 ${ttTeacher} 시간표에 복사할 수업 블록이 없습니다.`);
      return;
    }
    if ((currentTimetableDoc.blocks || []).length > 0) {
      if (!window.confirm(`[${activeCustomTtSet.name}]의 기존 ${ttTeacher} 시간표를 덮어쓰고 정규 시간표를 복사해 올까요?`)) return;
    }
    await saveActiveTimetableForTeacher(ttTeacher, {
      title: `${activeCustomTtSet.name} (${ttTeacher})`,
      blocks: (regDoc.blocks || []).map(b => ({ ...b }))
    });
    showToast(`정규 ${ttTeacher} 시간표를 [${activeCustomTtSet.name}]으로 복사했습니다.`);
  };

  const handleDeleteCustomTimetableSet = async () => {
    if (!isDirector || !activeCustomTtSet) return;
    const targetName = activeCustomTtSet.name;
    if (!window.confirm(`[${targetName}] 시간표를 완전히 삭제하시겠습니까?\n(기존 정규 시간표는 그대로 유지됩니다.)`)) return;
    await deleteDoc(doc(db, CUSTOM_TIMETABLE_SETS_COLLECTION, activeCustomTtSet.id));
    setSelectedCustomTtSetId(null);
    setIsRenamingCustomTt(false);
    showToast(`[${targetName}] 시간표가 삭제되었습니다.`);
  };

  const handleSaveTimetableTitle = async () => {
    if (!isDirector) return;
    await saveActiveTimetableForTeacher(ttTeacher, {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: currentTimetableDoc.blocks || []
    });
    showToast(`${ttTeacher} ${isDraftTimetableActive ? '예비 ' : activeCustomTtSet ? `[${activeCustomTtSet.name}] ` : ''}시간표 제목이 저장되었습니다.`);
  };

  const handleCopyLiveToDraft = async () => {
    if (!isDirector) return;
    const liveDoc = timetables[ttTeacher];
    if (!liveDoc || !(liveDoc.blocks || []).length) {
      alert(`현재 운영 중인 ${ttTeacher} 시간표에 복사할 수업 블록이 없습니다.`);
      return;
    }
    if ((draftTimetables[ttTeacher]?.blocks || []).length > 0) {
      if (!window.confirm(`기존 ${ttTeacher} 예비 시간표를 덮어쓰고 현재 운영 시간표를 복사해 올까요?`)) return;
    }
    await setDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, ttTeacher), {
      title: `${(liveDoc.title || ttTeacher).replace(/\s*\(예비\)$/, '')} (예비)`,
      blocks: liveDoc.blocks || [],
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${ttTeacher} 운영 시간표를 예비 시간표로 복사했습니다.`);
  };

  const handlePublishDraftToLive = async () => {
    if (!isDirector) return;
    const draftDoc = draftTimetables[ttTeacher];
    if (!draftDoc || !(draftDoc.blocks || []).length) {
      alert(`${ttTeacher} 예비 시간표에 반영할 수업 블록이 없습니다.`);
      return;
    }
    if (!window.confirm(`[${ttTeacher}] 예비 시간표를 실제 운영 시간표(선생님 공개)에 반영할까요?\n기존 ${ttTeacher} 운영 시간표가 교체됩니다.`)) return;
    const cleanTitle = (draftDoc.title || defaultTimetableTitle).replace(/\s*\(예비\)$/, '').replace(/\s*예비\s*/, ' ').trim();
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), {
      title: cleanTitle || `${ttTeacher} 시간표`,
      blocks: draftDoc.blocks || [],
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${ttTeacher} 예비 시간표가 실제 운영 시간표에 반영되었습니다!`);
  };

  const handleAddProspectiveDraftTeacher = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = newProspectiveName.trim().replace(/[\/]/g, '');
    if (!cleanName) {
      alert('예정 선생님 이름을 입력해 주세요.');
      return;
    }
    if (activeStaffNames.includes(cleanName) || draftTimetables[cleanName]) {
      alert(`'${cleanName}' 시간표가 이미 존재합니다. 다른 이름을 입력해 주세요.`);
      return;
    }
    const yy = String(new Date().getFullYear()).slice(2);
    const mm = new Date().getMonth() + 1;
    await setDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, cleanName), {
      title: `${yy}년 ${mm}월 예비 (${cleanName})`,
      blocks: [],
      isProspective: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    setTtTeacher(cleanName);
    setNewProspectiveName('');
    setShowAddProspectiveTt(false);
    showToast(`예정 선생님 [${cleanName}] 예비 시간표가 추가되었습니다.`);
  };

  const handleRenameProspectiveDraftTeacher = async (e) => {
    e.preventDefault();
    if (!isDirector || !isProspectiveTtSelected) return;
    const oldName = ttTeacher;
    const newName = renameProspectiveName.trim().replace(/[\/]/g, '');
    if (!newName || newName === oldName) {
      setIsRenamingProspectiveTt(false);
      return;
    }
    if (activeStaffNames.includes(newName) || draftTimetables[newName]) {
      alert(`'${newName}' 시간표가 이미 존재합니다.`);
      return;
    }
    const oldDoc = draftTimetables[oldName] || { title: defaultTimetableTitle, blocks: [] };
    const nextTitle = (oldDoc.title || '').includes(oldName)
      ? oldDoc.title.replace(oldName, newName)
      : (oldDoc.title || `예비 (${newName})`);
    await setDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, newName), {
      ...oldDoc,
      title: nextTitle,
      isProspective: true,
      updatedAt: Date.now()
    });
    await deleteDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, oldName));
    setTtTeacher(newName);
    setIsRenamingProspectiveTt(false);
    setRenameProspectiveName('');
    showToast(`예정 선생님 이름이 [${newName}]으로 변경되었습니다.`);
  };

  const handleDeleteProspectiveDraftTeacher = async () => {
    if (!isDirector || !isProspectiveTtSelected) return;
    const targetName = ttTeacher;
    if (!window.confirm(`예정 선생님 [${targetName}]의 예비 시간표를 완전히 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, DRAFT_TIMETABLE_COLLECTION, targetName));
    setTtTeacher('원장');
    setIsRenamingProspectiveTt(false);
    showToast(`[${targetName}] 예비 시간표가 삭제되었습니다.`);
  };

  const openNewBlockModal = (dayKey = 'MON') => {
    if (!isDirector) return;
    setEditingBlockId(null);
    setBlockDays([dayKey]);
    setBlockTimeStr('3:00-4:20');
    setBlockLabel('');
    setBlockColor('pink');
    setBlockStudentsText('');
    setShowBlockStudentPicker(true);
    setBlockPickerSearch('');
    setBlockPickerOnlyUnplaced(false);
    setExpandedTtPickerGroups(activeStaffNames.includes(ttTeacher) ? { [ttTeacher]: true } : { '대기학생': true });
    setShowBlockModal(true);
  };

  const openEditBlockModal = (block) => {
    if (!isDirector) return;
    setEditingBlockId(block.id);
    setBlockDays(block.days && block.days.length > 0 ? block.days : [block.day || 'MON']);
    setBlockTimeStr(block.timeStr || '');
    setBlockLabel(block.label || '');
    setBlockColor(block.color || 'pink');
    setBlockStudentsText(block.studentsText || '');
    setShowBlockStudentPicker(true);
    setBlockPickerSearch('');
    setBlockPickerOnlyUnplaced(false);
    setExpandedTtPickerGroups(activeStaffNames.includes(ttTeacher) ? { [ttTeacher]: true } : { '대기학생': true });
    setShowBlockModal(true);
  };

  const handleSaveTimetableBlock = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    if (blockDays.length === 0) {
      alert('최소 1개 이상의 요일을 선택해 주세요.');
      return;
    }

    const existingBlocks = currentTimetableDoc.blocks || [];
    const newBlockObj = {
      id: editingBlockId || `blk_${Date.now()}`,
      days: blockDays,
      timeStr: blockTimeStr.trim(),
      label: blockLabel.trim(),
      color: blockColor,
      studentsText: blockStudentsText.trim()
    };

    const nextBlocks = editingBlockId
      ? existingBlocks.map(b => (b.id === editingBlockId ? newBlockObj : b))
      : [...existingBlocks, newBlockObj];

    await saveActiveTimetableForTeacher(ttTeacher, {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: nextBlocks
    });

    setShowBlockModal(false);
    showToast(editingBlockId ? `${isDraftTimetableActive ? '예비 ' : ''}시간표 블록이 수정되었습니다.` : `새 ${isDraftTimetableActive ? '예비 ' : ''}수업 블록이 추가되었습니다.`);
  };

  const handleDeleteTimetableBlock = async (blockId) => {
    if (!isDirector) return;
    if (!window.confirm('이 수업 블록을 시간표에서 삭제하시겠습니까?')) return;
    const nextBlocks = (currentTimetableDoc.blocks || []).filter(b => b.id !== blockId);
    await saveActiveTimetableForTeacher(ttTeacher, {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: nextBlocks
    });
    setShowBlockModal(false);
    showToast('수업 블록이 삭제되었습니다.');
  };

  const handleSyncTimetableFromRoster = async () => {
    if (!isDirector) return;
    const teacherStudents = allRosterStudents.filter(s => s.assignedTeacher === ttTeacher && s.classTime);
    if (teacherStudents.length === 0) {
      alert(`${ttTeacher} 담당으로 반(예: 월수금3)이 배정된 학생이 없습니다.\n[학생 명단] 탭에서 먼저 반을 입력해 주세요.`);
      return;
    }
    if ((currentTimetableDoc.blocks || []).length > 0) {
      if (!window.confirm(`현재 ${ttTeacher} 시간표 블록을 배정 명단 기준으로 새로 채우시겠습니까?`)) return;
    }

    const classGroups = new Map();
    teacherStudents.forEach(stu => {
      if (!classGroups.has(stu.classTime)) classGroups.set(stu.classTime, []);
      classGroups.get(stu.classTime).push(stu);
    });

    const colorKeys = ['pink', 'green', 'yellow', 'blue', 'gold', 'purple'];
    const generatedBlocks = [];
    let colorIdx = 0;

    classGroups.forEach((stuList, className) => {
      const days = [];
      if (className.includes('월')) days.push('MON');
      if (className.includes('화')) days.push('TUE');
      if (className.includes('수')) days.push('WED');
      if (className.includes('목')) days.push('THU');
      if (className.includes('금')) days.push('FRI');
      if (className.includes('토')) days.push('SAT');
      if (days.length === 0) days.push('MON');

      const timeMatch = className.match(/(\d{1,2}(?::\d{2})?(?:\s*[-~]\s*\d{1,2}(?::\d{2})?)?)/);
      const timeStr = timeMatch ? (timeMatch[1].includes('-') || timeMatch[1].includes('~') ? timeMatch[1] : `${timeMatch[1]}시`) : className;

      const gradesInClass = Array.from(new Set(stuList.map(s => s.grade).filter(g => g && g !== '미지정')));
      const label = gradesInClass.length === 1 ? gradesInClass[0] : '';

      const formattedNames = stuList
        .map(s => (gradesInClass.length > 1 && s.grade ? `${s.studentName}(${s.grade.replace(/[^0-9]/g, '')})` : s.studentName))
        .join(', ');

      generatedBlocks.push({
        id: `auto_${Date.now()}_${colorIdx}`,
        days,
        timeStr,
        label,
        color: colorKeys[colorIdx % colorKeys.length],
        studentsText: formattedNames
      });
      colorIdx++;
    });

    await saveActiveTimetableForTeacher(ttTeacher, {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: generatedBlocks
    });

    showToast(`${ttTeacher} 담당 ${generatedBlocks.length}개 반 ${isDraftTimetableActive ? '예비 ' : activeCustomTtSet ? `[${activeCustomTtSet.name}] ` : ''}시간표를 자동으로 생성했습니다!`);
  };

  const handleSendNotice = async (e) => {
    e.preventDefault();
    if (!isDirector || !noticeText.trim()) return;
    await setDoc(doc(db, NOTICES_COLLECTION, `notice_${Date.now()}`), {
      category: noticeCategory,
      isPinned: noticeCategory === 'pinned',
      content: noticeText.trim(),
      author: currentUser,
      checkedBy: [],
      createdAt: Date.now()
    });
    setNoticeText('');
    showToast('원장 공지가 등록되었습니다.');
  };

  const handleToggleNoticeReadCheck = async (notice) => {
    if (!currentUser) return;
    const currentChecked = Array.isArray(notice.checkedBy) ? notice.checkedBy : [];
    const alreadyChecked = currentChecked.includes(currentUser);
    const nextChecked = alreadyChecked
      ? currentChecked.filter((name) => name !== currentUser)
      : [...currentChecked, currentUser];

    await updateDoc(doc(db, NOTICES_COLLECTION, notice.id), {
      checkedBy: nextChecked
    });
    showToast(
      alreadyChecked
        ? '공지 확인 표시가 취소되었습니다.'
        : `🟥 ${currentUser} 공지 확인 표시되었습니다.`
    );
  };

  const handleToggleNoticePin = async (notice) => {
    if (!isDirector) return;
    const nextPinned = !notice.isPinned;
    await updateDoc(doc(db, NOTICES_COLLECTION, notice.id), { isPinned: nextPinned });
    showToast(nextPinned ? '상단 고정 공지로 설정되었습니다.' : '상단 고정이 해제되었습니다.');
  };

  const handleDeleteNotice = async (id) => {
    if (!isDirector || !window.confirm('이 공지를 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, NOTICES_COLLECTION, id));
    showToast('공지가 삭제되었습니다.');
  };

  const dataUrlToBlobUrl = (dataUrl) => {
    const [meta, b64] = String(dataUrl || '').split(',');
    const mimeMatch = meta.match(/data:([^;]+);base64/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binStr = atob(b64 || '');
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    const blob = new Blob([bytes], { type: mime });
    return { url: URL.createObjectURL(blob), mime };
  };

  const openPinnedNoticeFile = (fileDoc) => {
    if (fileDoc.externalUrl) {
      window.open(fileDoc.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!fileDoc.dataUrl) return;
    const isImg = (fileDoc.mimeType || '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(fileDoc.fileName || '');
    if (isImg) {
      setLightboxImage({
        src: fileDoc.dataUrl,
        title: fileDoc.title || fileDoc.fileName,
        fileName: fileDoc.fileName || `${fileDoc.title || 'image'}.jpg`
      });
      return;
    }
    const { url, mime } = dataUrlToBlobUrl(fileDoc.dataUrl);
    const isPreviewable = mime === 'application/pdf' || /\.pdf$/i.test(fileDoc.fileName || '');
    if (isPreviewable) {
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileDoc.fileName || `${fileDoc.title || '파일'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };

  const downloadPinnedNoticeFile = (fileDoc) => {
    if (fileDoc.externalUrl) {
      window.open(fileDoc.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!fileDoc.dataUrl) return;
    const { url } = dataUrlToBlobUrl(fileDoc.dataUrl);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileDoc.fileName || `${fileDoc.title || '파일'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleUploadPinnedNoticeFile = async (file) => {
    if (!isDirector || !file) return;
    setPinnedFileBusy(true);
    try {
      let dataUrl = '';
      if (file.type.startsWith('image/')) {
        dataUrl = await new Promise((resolve, reject) => {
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
              canvas.getContext('2d').drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = reject;
            img.src = reader.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } else {
        if (file.size > 720 * 1024) {
          alert('직접 업로드는 720KB 이하 파일(PDF·Word·엑셀 등)만 가능합니다.\n용량이 큰 파일은 구글 드라이브에 올린 뒤 [구글 드라이브 링크] 탭으로 등록해 주세요!');
          return;
        }
        dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      if (dataUrl.length > 980000) {
        alert('파일 용량이 저장 한도를 초과했습니다. [구글 드라이브 링크]로 등록해 주세요.');
        return;
      }
      const displayTitle = pinnedFileTitle.trim() || file.name.replace(/\.[^.]+$/, '');
      const fileId = `nf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, NOTICE_FILES_COLLECTION, fileId), {
        title: displayTitle,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
        externalUrl: '',
        colorKey: pinnedFileColor !== 'auto' ? pinnedFileColor : '',
        uploadedBy: currentUser || '원장',
        createdAt: Date.now()
      });
      setPinnedFileTitle('');
      setPinnedFileColor('auto');
      setShowPinnedFileUpload(false);
      showToast(`상단 고정 자료 '${displayTitle}' 파일이 올라갔습니다.`);
    } finally {
      setPinnedFileBusy(false);
    }
  };

  const handleSavePinnedNoticeLink = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanUrl = pinnedFileLinkUrl.trim();
    const cleanTitle = pinnedFileTitle.trim();
    if (!cleanUrl || !cleanTitle) {
      alert('자료 제목과 구글 드라이브(또는 웹) 링크를 모두 입력해 주세요.');
      return;
    }
    const fileId = `nf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(doc(db, NOTICE_FILES_COLLECTION, fileId), {
      title: cleanTitle,
      fileName: cleanTitle,
      mimeType: 'text/url',
      sizeBytes: 0,
      dataUrl: '',
      externalUrl: cleanUrl,
      colorKey: pinnedFileColor !== 'auto' ? pinnedFileColor : '',
      uploadedBy: currentUser || '원장',
      createdAt: Date.now()
    });
    setPinnedFileTitle('');
    setPinnedFileLinkUrl('');
    setPinnedFileColor('auto');
    setShowPinnedFileUpload(false);
    showToast(`상단 고정 자료 '${cleanTitle}' 링크가 등록되었습니다.`);
  };

  const PINNED_FILE_COLOR_OPTIONS = [
    { key: 'auto', label: '자동', dotCls: 'bg-gradient-to-tr from-violet-500 via-sky-500 to-rose-500' },
    { key: 'rose', label: '빨강', dotCls: 'bg-rose-500', badgeCls: 'bg-rose-600 text-white', cardCls: 'bg-rose-100/95 border-2 border-rose-400 hover:bg-rose-200/80 text-rose-950', dlCls: 'text-rose-700 hover:bg-rose-300/60' },
    { key: 'violet', label: '보라', dotCls: 'bg-violet-500', badgeCls: 'bg-violet-600 text-white', cardCls: 'bg-violet-100/95 border-2 border-violet-400 hover:bg-violet-200/80 text-violet-950', dlCls: 'text-violet-700 hover:bg-violet-300/60' },
    { key: 'sky', label: '파랑', dotCls: 'bg-sky-500', badgeCls: 'bg-sky-600 text-white', cardCls: 'bg-sky-100/95 border-2 border-sky-400 hover:bg-sky-200/80 text-sky-950', dlCls: 'text-sky-700 hover:bg-sky-300/60' },
    { key: 'emerald', label: '초록', dotCls: 'bg-emerald-500', badgeCls: 'bg-emerald-600 text-white', cardCls: 'bg-emerald-100/95 border-2 border-emerald-400 hover:bg-emerald-200/80 text-emerald-950', dlCls: 'text-emerald-700 hover:bg-emerald-300/60' },
    { key: 'amber', label: '노랑', dotCls: 'bg-amber-400', badgeCls: 'bg-amber-500 text-white', cardCls: 'bg-amber-100/95 border-2 border-amber-400 hover:bg-amber-200/80 text-amber-950', dlCls: 'text-amber-700 hover:bg-amber-300/60' },
    { key: 'orange', label: '주황', dotCls: 'bg-orange-500', badgeCls: 'bg-orange-500 text-white', cardCls: 'bg-orange-100/95 border-2 border-orange-400 hover:bg-orange-200/80 text-orange-950', dlCls: 'text-orange-700 hover:bg-orange-300/60' },
    { key: 'slate', label: '차콜', dotCls: 'bg-slate-600', badgeCls: 'bg-slate-700 text-white', cardCls: 'bg-slate-100/95 border-2 border-slate-400 hover:bg-slate-200/80 text-slate-900', dlCls: 'text-slate-700 hover:bg-slate-300/60' }
  ];

  const handleCyclePinnedFileColor = async (fileDoc, currentColorKey) => {
    if (!isDirector) return;
    const palette = PINNED_FILE_COLOR_OPTIONS.filter(c => c.key !== 'auto');
    const curIdx = palette.findIndex(c => c.key === currentColorKey);
    const nextColor = palette[(curIdx + 1) % palette.length];
    await setDoc(doc(db, NOTICE_FILES_COLLECTION, fileDoc.id), {
      colorKey: nextColor.key
    }, { merge: true });
    showToast(`'${fileDoc.title || fileDoc.fileName}' 색상이 [${nextColor.label}]으로 변경되었습니다.`);
  };

  const handleDeletePinnedNoticeFile = async (fileDoc) => {
    if (!isDirector) return;
    if (!window.confirm(`상단 고정 자료 '${fileDoc.title || fileDoc.fileName}'을(를) 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, NOTICE_FILES_COLLECTION, fileDoc.id));
    showToast('상단 고정 자료가 삭제되었습니다.');
  };

  const prepareChatAttachmentFile = async (file) => {
    if (!file) return;
    setChatAttachBusy(true);
    try {
      const isImage = (file.type || '').startsWith('image/');
      let dataUrl = '';
      if (isImage) {
        dataUrl = await new Promise((resolve, reject) => {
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
              canvas.getContext('2d').drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = reject;
            img.src = reader.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } else {
        if (file.size > 720 * 1024) {
          alert('소통방 파일 첨부는 720KB 이하 파일(PDF·Word·엑셀 등)만 가능합니다.\n용량이 큰 파일은 구글 드라이브 링크를 메시지로 공유해 주세요.');
          return;
        }
        dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      if (dataUrl.length > 950000) {
        alert('압축 후 용량이 초과되었습니다. 더 작은 파일을 선택해 주세요.');
        return;
      }
      setChatAttachment({
        fileName: file.name || (isImage ? `스크린샷_${Date.now()}.jpg` : '첨부파일'),
        mimeType: isImage ? 'image/jpeg' : (file.type || 'application/octet-stream'),
        sizeBytes: file.size || 0,
        isImage,
        dataUrl
      });
    } finally {
      setChatAttachBusy(false);
    }
  };

  const handleOpenChatAttachment = async (att, forceDownload = false) => {
    if (!att) return;
    if (att.isImage && att.previewDataUrl) {
      if (forceDownload) {
        const { url } = dataUrlToBlobUrl(att.previewDataUrl);
        const a = document.createElement('a');
        a.href = url;
        a.download = att.fileName || 'image.jpg';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } else {
        setLightboxImage({
          src: att.previewDataUrl,
          title: att.fileName || '첨부 사진',
          fileName: att.fileName || 'image.jpg'
        });
      }
      return;
    }
    let dataUrl = att.previewDataUrl || '';
    if (!dataUrl && att.fileId) {
      const snap = await getDoc(doc(db, CHAT_FILES_COLLECTION, att.fileId));
      if (!snap.exists()) {
        alert('첨부 파일을 찾을 수 없습니다.');
        return;
      }
      dataUrl = snap.data()?.dataUrl || '';
    }
    if (!dataUrl) return;
    const { url, mime } = dataUrlToBlobUrl(dataUrl);
    const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(att.fileName || '');
    if (!forceDownload && isPdf) {
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = att.fileName || '첨부파일';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };

  const handleSendStaffChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim() && !chatAttachment) return;
    const resolvedRecipient = chatRecipient === '전체'
      ? ''
      : isDirector
        ? (chatRecipient !== '원장' ? chatRecipient : '')
        : '원장';

    const now = Date.now();
    let attachmentPayload = null;
    if (chatAttachment) {
      if (chatAttachment.isImage) {
        attachmentPayload = {
          fileId: '',
          fileName: chatAttachment.fileName,
          mimeType: chatAttachment.mimeType,
          sizeBytes: chatAttachment.sizeBytes,
          isImage: true,
          previewDataUrl: chatAttachment.dataUrl
        };
      } else {
        const fileId = `cf_${now}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(doc(db, CHAT_FILES_COLLECTION, fileId), {
          fileName: chatAttachment.fileName,
          mimeType: chatAttachment.mimeType,
          sizeBytes: chatAttachment.sizeBytes,
          dataUrl: chatAttachment.dataUrl,
          uploadedBy: currentUser,
          createdAt: now
        });
        attachmentPayload = {
          fileId,
          fileName: chatAttachment.fileName,
          mimeType: chatAttachment.mimeType,
          sizeBytes: chatAttachment.sizeBytes,
          isImage: false,
          previewDataUrl: ''
        };
      }
    }

    await setDoc(doc(db, STAFF_CHAT_COLLECTION, `chat_${now}`), {
      tag: chatTag,
      content: chatText.trim(),
      author: currentUser,
      recipient: resolvedRecipient,
      isPrivate: Boolean(resolvedRecipient),
      attachment: attachmentPayload,
      checkedBy: [],
      replies: [],
      createdAt: now
    });
    setChatText('');
    setChatAttachment(null);
  };

  const handleToggleStaffChatReadCheck = async (msg) => {
    if (!currentUser) return;
    const currentChecked = Array.isArray(msg.checkedBy) ? msg.checkedBy : [];
    const alreadyChecked = currentChecked.includes(currentUser);
    const nextChecked = alreadyChecked
      ? currentChecked.filter((name) => name !== currentUser)
      : [...currentChecked, currentUser];

    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), {
      checkedBy: nextChecked
    });
    showToast(
      alreadyChecked
        ? '전달사항 확인 표시가 취소되었습니다.'
        : `🟥 ${currentUser} 전달사항 확인 표시되었습니다.`
    );
  };

  const handleSendChatReply = async (e, msg) => {
    e.preventDefault();
    const replyText = (replyInputs[msg.id] || '').trim();
    if (!replyText) return;
    const nextReplies = [
      ...(msg.replies || []),
      { id: `rep_${Date.now()}`, author: currentUser, content: replyText, createdAt: Date.now() }
    ];
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), { replies: nextReplies });
    setReplyInputs(prev => ({ ...prev, [msg.id]: '' }));
    setOpenReplyId(null);
    showToast('답글이 등록되었습니다.');
  };

  const handleDeleteChatReply = async (msg, reply) => {
    if (!isDirector && reply.author !== currentUser) return;
    if (!window.confirm('이 답글을 삭제하시겠습니까?')) return;
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), {
      replies: (msg.replies || []).filter(r => r.id !== reply.id)
    });
    showToast('답글이 삭제되었습니다.');
  };

  const handleDeleteStaffChat = async (item) => {
    if (!isDirector && item.author !== currentUser) return;
    if (!window.confirm('이 메시지를 삭제하시겠습니까?')) return;
    if (item.attachment?.fileId) {
      try {
        await deleteDoc(doc(db, CHAT_FILES_COLLECTION, item.attachment.fileId));
      } catch {}
    }
    await deleteDoc(doc(db, STAFF_CHAT_COLLECTION, item.id));
    showToast('메시지가 삭제되었습니다.');
  };

  const handleAddAbsenceMakeup = async (e) => {
    e.preventDefault();
    const cleanName = absStudentName.trim();
    if (!cleanName) { alert('결석한 학생 이름을 선택하거나 입력해 주세요.'); return; }
    const matchedStu = allRosterStudents.find(
      s => s.studentName === cleanName && (absGrade === '전체' || s.grade === absGrade)
    );
    const resolvedGrade = absGrade !== '전체' ? absGrade : (matchedStu?.grade || '미지정');
    await setDoc(doc(db, MAKEUPS_COLLECTION, `makeup_${Date.now()}`), {
      studentName: cleanName,
      grade: resolvedGrade,
      absenceDate: absDate,
      absenceReason: absReason.trim(),
      makeupDateTime: absMakeupTime.trim(),
      makeupTeacher: absMakeupTeacher || matchedStu?.assignedTeacher || '원장',
      makeupContent: absMakeupContent.trim(),
      status: 'pending',
      createdAt: Date.now()
    });
    setAbsStudentName('');
    setAbsReason('');
    setAbsMakeupTime('');
    setAbsMakeupContent('');
    showToast(`${cleanName}(${resolvedGrade}) 학생이 결석·보강 목록에 등록되었습니다.`);
  };

  const getMakeupDraftFields = (item) => makeupEdits[item.id] || {
    makeupDateTime: item.makeupDateTime || '',
    makeupTeacher: item.makeupTeacher || '원장',
    makeupContent: item.makeupContent || ''
  };

  const handleMakeupFieldChange = (id, item, field, value) => {
    const current = getMakeupDraftFields(item);
    setMakeupEdits(prev => ({ ...prev, [id]: { ...current, [field]: value } }));
  };

  const handleSaveMakeupSchedule = async (item) => {
    const draft = getMakeupDraftFields(item);
    await updateDoc(doc(db, MAKEUPS_COLLECTION, item.id), {
      makeupDateTime: draft.makeupDateTime.trim(),
      makeupTeacher: draft.makeupTeacher,
      makeupContent: draft.makeupContent.trim(),
      updatedAt: Date.now()
    });
    setSelectedMakeup(null);
    showToast(`${item.studentName} 학생 보강 일정이 저장되었습니다.`);
  };

  const handleCompleteMakeup = async (item) => {
    const draft = getMakeupDraftFields(item);
    await updateDoc(doc(db, MAKEUPS_COLLECTION, item.id), {
      makeupDateTime: draft.makeupDateTime.trim(),
      makeupTeacher: draft.makeupTeacher,
      makeupContent: draft.makeupContent.trim(),
      status: 'completed',
      completedAt: Date.now()
    });
    if (selectedMakeup?.id === item.id) setSelectedMakeup(null);
    showToast(`${item.studentName} 학생 보강이 완료 처리되어 목록에서 정리되었습니다.`);
  };

  const handleRestoreMakeup = async (item) => {
    await updateDoc(doc(db, MAKEUPS_COLLECTION, item.id), { status: 'pending' });
    showToast(`${item.studentName} 학생이 보강 예정 목록으로 복구되었습니다.`);
  };

  const handleDeleteMakeup = async (id) => {
    if (!window.confirm('이 결석·보강 기록을 완전히 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, MAKEUPS_COLLECTION, id));
    if (selectedMakeup?.id === id) setSelectedMakeup(null);
    showToast('삭제되었습니다.');
  };

  const allStudentsRaw = useMemo(() => {
    const latestClassFromLogs = {};
    dailyLogs.forEach(l => {
      if (l.studentName && l.classTime) {
        const key = `${l.studentName}_${l.grade || '미지정'}`;
        if (!latestClassFromLogs[key]) latestClassFromLogs[key] = l.classTime;
      }
    });

    const earliestTsByKey = {};
    const recordTs = (key, ts) => {
      if (!ts || Number.isNaN(ts)) return;
      if (!earliestTsByKey[key] || ts < earliestTsByKey[key]) earliestTsByKey[key] = ts;
    };
    const parseDateTs = (d) => {
      if (!d) return 0;
      const t = Date.parse(String(d).slice(0, 10));
      return Number.isNaN(t) ? 0 : t;
    };
    records.forEach(r => {
      const key = `${r.studentName}_${r.grade}`;
      recordTs(key, r.createdAt || parseDateTs(r.date));
    });
    dailyLogs.forEach(l => {
      if (!l.studentName) return;
      const key = `${l.studentName}_${l.grade || '미지정'}`;
      recordTs(key, l.createdAt || parseDateTs(l.date));
    });

    const buildEntry = (key, studentName, grade, fallbackClass = '') => {
      const st = studentTeachers[key] || {};
      const registeredAt = st.createdAt || earliestTsByKey[key] || st.updatedAt || 0;
      return {
        key,
        studentName,
        grade: grade || '미지정',
        items: [],
        assignedTeacher: st.teacher || '',
        classTime: st.classTime || fallbackClass || latestClassFromLogs[key] || '',
        school: st.school || '',
        birthDate: st.birthDate || '',
        memo: st.memo || '',
        parentPhone: st.parentPhone || '',
        status: st.status || 'active',
        pauseDate: st.pauseDate || '',
        expectedReturnDate: st.expectedReturnDate || '',
        pauseReason: st.pauseReason || '',
        pausedAt: st.pausedAt || 0,
        withdrawDate: st.withdrawDate || '',
        withdrawReason: st.withdrawReason || '',
        withdrawnAt: st.withdrawnAt || 0,
        registeredAt
      };
    };

    const map = new Map();
    records.forEach(r => {
      const key = `${r.studentName}_${r.grade}`;
      if (!map.has(key)) {
        map.set(key, buildEntry(key, r.studentName, r.grade));
      }
      if (r.bookTitle && r.paymentStatus !== 'none') map.get(key).items.push(r);
    });
    dailyLogs.forEach(l => {
      const key = `${l.studentName}_${l.grade}`;
      if (!map.has(key) && l.studentName) {
        map.set(key, buildEntry(key, l.studentName, l.grade || '미지정', l.classTime || ''));
      }
    });
    Object.values(studentTeachers).forEach(st => {
      const key = `${st.studentName}_${st.grade}`;
      if (!map.has(key) && st.studentName) {
        map.set(key, buildEntry(key, st.studentName, st.grade || '미지정'));
      }
    });
    return Array.from(map.values()).sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
  }, [records, dailyLogs, studentTeachers]);

  const allRosterStudents = useMemo(
    () => allStudentsRaw.filter(s => s.status !== 'paused' && s.status !== 'withdrawn'),
    [allStudentsRaw]
  );

  const pausedRosterStudents = useMemo(
    () => allStudentsRaw
      .filter(s => s.status === 'paused')
      .sort((a, b) => (b.pausedAt || 0) - (a.pausedAt || 0) || (b.pauseDate || '').localeCompare(a.pauseDate || '') || a.studentName.localeCompare(b.studentName, 'ko')),
    [allStudentsRaw]
  );

  const filteredPausedStudents = useMemo(() => {
    const q = pausedSearchQuery.trim().toLowerCase();
    if (!q) return pausedRosterStudents;
    return pausedRosterStudents.filter(s => {
      const hay = `${s.studentName || ''} ${s.school || ''} ${s.grade || ''} ${s.assignedTeacher || ''} ${s.classTime || ''} ${s.pauseReason || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [pausedRosterStudents, pausedSearchQuery]);

  const withdrawnRosterStudents = useMemo(
    () => allStudentsRaw
      .filter(s => s.status === 'withdrawn')
      .sort((a, b) => (b.withdrawnAt || 0) - (a.withdrawnAt || 0) || (b.withdrawDate || '').localeCompare(a.withdrawDate || '') || a.studentName.localeCompare(b.studentName, 'ko')),
    [allStudentsRaw]
  );

  const filteredWithdrawnStudents = useMemo(() => {
    const q = withdrawnSearchQuery.trim().toLowerCase();
    if (!q) return withdrawnRosterStudents;
    return withdrawnRosterStudents.filter(s => {
      const hay = `${s.studentName || ''} ${s.school || ''} ${s.grade || ''} ${s.assignedTeacher || ''} ${s.classTime || ''} ${s.withdrawReason || ''} ${s.parentPhone || ''} ${s.memo || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [withdrawnRosterStudents, withdrawnSearchQuery]);

  const staffWorkloadStats = useMemo(() => {
    const map = {};
    const ensure = (name) => {
      if (!name) return null;
      if (!map[name]) {
        map[name] = { students: [], pendingMakeups: [], waitlistItems: [], logCount: 0 };
      }
      return map[name];
    };
    staffProfiles.forEach(p => ensure(p.name));
    allRosterStudents.forEach(stu => {
      if (stu.assignedTeacher) {
        ensure(stu.assignedTeacher).students.push(stu);
      }
    });
    makeups.forEach(m => {
      if (m.status !== 'completed' && m.makeupTeacher) {
        ensure(m.makeupTeacher).pendingMakeups.push(m);
      }
    });
    waitlist.forEach(w => {
      if (w.expectedTeacher) {
        ensure(w.expectedTeacher).waitlistItems.push(w);
      }
    });
    dailyLogs.forEach(l => {
      if (l.teacher) {
        ensure(l.teacher).logCount += 1;
      }
    });
    return map;
  }, [staffProfiles, allRosterStudents, makeups, waitlist, dailyLogs]);

  const handleRetireStaff = async (staffName) => {
    if (!isDirector || staffName === '원장') return;
    const stats = staffWorkloadStats[staffName] || { students: [], pendingMakeups: [], waitlistItems: [] };
    const stuCnt = stats.students.length;
    const mkCnt = stats.pendingMakeups.length;
    const wlCnt = stats.waitlistItems.length;
    const remainSummary = (stuCnt + mkCnt + wlCnt) > 0
      ? `\n\n⚠️ 현재 담당 학생 ${stuCnt}명 / 미완료 보강 ${mkCnt}건 / 대기학생 ${wlCnt}명이 연결되어 있습니다.\n퇴직 처리 후 바로 '학생 일괄 인수인계' 탭에서 다른 선생님께 한 번에 옮기실 수 있습니다.`
      : '';
    const ok = window.confirm(
      `[${staffName}] 선생님을 퇴직 처리하시겠습니까?\n\n• 로그인 화면, 시간표, 결석·보강, 담임 선택 목록에서 즉시 숨겨집니다.\n• 과거 수업일지·채팅 기록은 삭제되지 않고 안전하게 보존됩니다.${remainSummary}`
    );
    if (!ok) return;

    const nextProfiles = staffProfiles.map(p =>
      p.name === staffName ? { ...p, active: false, retiredAt: Date.now() } : p
    );
    await saveStaffProfilesToDb(nextProfiles);

    if (ttTeacher === staffName) setTtTeacher('원장');
    if (logTeacher === staffName) setLogTeacher('원장');
    if (absMakeupTeacher === staffName) setAbsMakeupTeacher('원장');
    if (chatRecipient === staffName) setChatRecipient('전체');
    if (makeupTeacherFilter === staffName) setMakeupTeacherFilter('전체');

    if (stuCnt + mkCnt + wlCnt > 0) {
      setHandoverFromTeacher(staffName);
      const nextActiveTarget = nextProfiles.find(p => p.active !== false && p.name !== staffName && p.name !== '원장')?.name || '원장';
      setHandoverToTeacher(nextActiveTarget);
      setStaffModalTab('handover');
      showToast(`[${staffName}] 퇴직 처리 완료 · 학생 일괄 인수인계 탭으로 이동했습니다.`);
    } else {
      showToast(`[${staffName}] 선생님이 퇴직 처리되었습니다. (과거 기록은 보존됩니다)`);
    }
  };

  const handleBulkHandoverStudents = async (e) => {
    e.preventDefault();
    if (!isDirector || handoverBusy) return;
    const fromT = handoverFromTeacher;
    const toT = handoverToTeacher;
    if (!fromT || !toT) {
      alert('보내는 선생님과 인수받을 선생님을 모두 선택해 주세요.');
      return;
    }
    if (fromT === toT) {
      alert('보내는 선생님과 인수받을 선생님이 같습니다.');
      return;
    }
    const stats = staffWorkloadStats[fromT] || { students: [], pendingMakeups: [], waitlistItems: [] };
    const targetStudents = handoverIncludeStudents ? stats.students : [];
    const targetMakeups = handoverIncludeMakeups ? stats.pendingMakeups : [];
    const targetWaitlist = handoverIncludeWaitlist ? stats.waitlistItems : [];
    const totalOps = targetStudents.length + targetMakeups.length + targetWaitlist.length;
    if (totalOps === 0) {
      alert(`[${fromT}] 선생님에게 선택한 항목에 해당하는 이동 대상이 없습니다.`);
      return;
    }
    const summaryParts = [];
    if (targetStudents.length > 0) summaryParts.push(`담당 학생 ${targetStudents.length}명`);
    if (targetMakeups.length > 0) summaryParts.push(`미완료 보강 ${targetMakeups.length}건`);
    if (targetWaitlist.length > 0) summaryParts.push(`대기학생 ${targetWaitlist.length}명`);

    if (!window.confirm(`[${fromT}] → [${toT}] 선생님으로\n${summaryParts.join(', ')}을(를) 일괄 인수인계하시겠습니까?`)) {
      return;
    }

    setHandoverBusy(true);
    try {
      const ops = [];
      const now = Date.now();
      targetStudents.forEach(stu => {
        const docId = `${stu.studentName}_${stu.grade}`;
        const existing = studentTeachers[docId] || {};
        ops.push({
          type: 'set',
          ref: doc(db, STUDENT_TEACHER_COLLECTION, docId),
          data: {
            studentName: stu.studentName,
            grade: stu.grade,
            teacher: toT,
            classTime: existing.classTime ?? stu.classTime ?? '',
            school: existing.school ?? stu.school ?? '',
            birthDate: existing.birthDate ?? stu.birthDate ?? '',
            updatedAt: now
          }
        });
      });
      targetMakeups.forEach(mk => {
        ops.push({
          type: 'update',
          ref: doc(db, MAKEUPS_COLLECTION, mk.id),
          data: { makeupTeacher: toT, updatedAt: now }
        });
      });
      targetWaitlist.forEach(w => {
        ops.push({
          type: 'update',
          ref: doc(db, WAITLIST_COLLECTION, w.id),
          data: { expectedTeacher: toT, updatedAt: now }
        });
      });

      for (let i = 0; i < ops.length; i += 400) {
        const chunk = ops.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(op => {
          if (op.type === 'set') batch.set(op.ref, op.data, { merge: true });
          else batch.update(op.ref, op.data);
        });
        await batch.commit();
      }
      showToast(`[${fromT}] → [${toT}] 일괄 인수인계 완료 (${summaryParts.join(', ')})`);
    } finally {
      setHandoverBusy(false);
    }
  };

  const availableClasses = useMemo(() => {
    const classMap = new Map();
    const teacherVotes = new Map();

    const addVote = (clsName, teacherName, weight = 1) => {
      if (!clsName || !teacherName) return;
      if (!teacherVotes.has(clsName)) teacherVotes.set(clsName, new Map());
      const vMap = teacherVotes.get(clsName);
      vMap.set(teacherName, (vMap.get(teacherName) || 0) + weight);
    };

    allRosterStudents.forEach(stu => {
      if (stu.classTime) {
        classMap.set(stu.classTime, (classMap.get(stu.classTime) || 0) + 1);
        if (stu.assignedTeacher) addVote(stu.classTime, stu.assignedTeacher, 10);
      }
    });
    dailyLogs.forEach(l => {
      if (l.classTime) {
        if (!classMap.has(l.classTime)) classMap.set(l.classTime, 0);
        if (l.teacher) addVote(l.classTime, l.teacher, 1);
      }
    });

    const inferTeacher = (clsName) => {
      const nameMatched = activeStaffNames.find(t =>
        clsName.includes(t) || clsName.includes(t.replace('T', ''))
      );
      const votes = teacherVotes.get(clsName);
      if (votes && votes.size > 0) {
        let bestTeacher = '';
        let bestScore = -1;
        votes.forEach((score, tName) => {
          if (score > bestScore) { bestScore = score; bestTeacher = tName; }
        });
        if (bestTeacher) return bestTeacher;
      }
      return nameMatched || '미배정';
    };

    return Array.from(classMap.entries())
      .map(([name, count]) => ({ name, count, teacher: inferTeacher(name) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  }, [allRosterStudents, dailyLogs, activeStaffNames]);

  const availableClassesByTeacher = useMemo(() => {
    const map = new Map();
    availableClasses.forEach(cls => {
      const key = cls.teacher || '미배정';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(cls);
    });

    const baseOrder = currentUser && activeStaffNames.includes(currentUser)
      ? [currentUser, ...activeStaffNames.filter(t => t !== currentUser)]
      : [...activeStaffNames];

    const extraKeys = Array.from(map.keys()).filter(k => !baseOrder.includes(k));
    return [...baseOrder, ...extraKeys]
      .filter(t => (map.get(t) || []).length > 0)
      .map(teacher => ({ teacher, classes: map.get(teacher) || [] }));
  }, [availableClasses, currentUser, activeStaffNames]);

  const studentsInBatchClass = useMemo(() => selectedBatchClass ? allRosterStudents.filter(s => s.classTime === selectedBatchClass) : [], [allRosterStudents, selectedBatchClass]);

  const handleRegisterNewStudent = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = regStudentName.trim();
    if (!cleanName) return;
    const cleanSchool = regStudentSchool.trim();
    const docId = `${cleanName}_${regStudentGrade}`;
    if (allRosterStudents.some(s => s.key === docId)) {
      alert(`${cleanName}(${regStudentGrade}) 학생은 이미 명단에 등록되어 있습니다.`);
      return;
    }
    if (pausedRosterStudents.some(s => s.key === docId)) {
      alert(`${cleanName}(${regStudentGrade}) 학생은 현재 [휴원생 관리] 목록에 있습니다.\n휴원생 관리에서 [재원 복원] 버튼을 눌러 복원해 주세요.`);
      return;
    }
    if (withdrawnRosterStudents.some(s => s.key === docId)) {
      alert(`${cleanName}(${regStudentGrade}) 학생은 현재 [퇴원생 관리] 목록에 있습니다.\n퇴원생 관리에서 [재원 복원] 버튼을 눌러 복원해 주세요.`);
      return;
    }
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: cleanName,
      school: cleanSchool,
      grade: regStudentGrade,
      teacher: regStudentTeacher || '',
      classTime: regStudentClass.trim() || '',
      birthDate: regStudentBirthDate.trim() || '',
      parentPhone: regStudentPhone.trim() || '',
      memo: regStudentMemo.trim() || '',
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    setRegStudentName('');
    setRegStudentSchool('');
    setRegStudentBirthDate('');
    setRegStudentPhone('');
    setRegStudentMemo('');
    showToast(`신규 학생 ${cleanName}(${regStudentGrade})이 등록되었습니다.`);
  };

  const openPauseStudentModal = (stu) => {
    if (!isDirector) return;
    setPauseModalStudent(stu);
    setPauseDateInput(stu.pauseDate || getTodayStr());
    setPauseReturnDateInput(stu.expectedReturnDate || '');
    setPauseReasonInput(stu.pauseReason || '');
  };

  const handleConfirmPauseStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !pauseModalStudent) return;
    const stu = pauseModalStudent;
    const docId = `${stu.studentName}_${stu.grade}`;
    const existing = studentTeachers[docId] || {};
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: stu.studentName,
      grade: stu.grade,
      teacher: existing.teacher ?? stu.assignedTeacher ?? '',
      classTime: existing.classTime ?? stu.classTime ?? '',
      school: existing.school ?? stu.school ?? '',
      birthDate: existing.birthDate ?? stu.birthDate ?? '',
      parentPhone: existing.parentPhone ?? stu.parentPhone ?? '',
      memo: existing.memo ?? stu.memo ?? '',
      status: 'paused',
      pauseDate: pauseDateInput || getTodayStr(),
      expectedReturnDate: pauseReturnDateInput.trim(),
      pauseReason: pauseReasonInput.trim(),
      pausedAt: Date.now(),
      updatedAt: Date.now()
    }, { merge: true });
    setPauseModalStudent(null);
    showToast(`${stu.studentName}(${stu.grade}) 학생이 휴원생 관리로 이동되었습니다.`);
  };

  const handleRestorePausedStudent = async (stu) => {
    if (!isDirector) return;
    if (!window.confirm(`[${stu.studentName} (${stu.grade})] 학생을 다시 재원생 명단으로 복원하시겠습니까?\n(기존 담당선생님·반·교재·수업일지 기록이 그대로 유지됩니다.)`)) return;
    const docId = `${stu.studentName}_${stu.grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: stu.studentName,
      grade: stu.grade,
      status: 'active',
      restoredAt: Date.now(),
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${stu.studentName}(${stu.grade}) 학생이 재원생 명단으로 복원되었습니다.`);
  };

  const handleUpdatePausedStudentInfo = async (stu, patch) => {
    if (!isDirector) return;
    const docId = `${stu.studentName}_${stu.grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: stu.studentName,
      grade: stu.grade,
      status: 'paused',
      ...patch,
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${stu.studentName}(${stu.grade}) 휴원 정보가 저장되었습니다.`);
  };

  const handleDownloadPausedExcel = () => {
    if (filteredPausedStudents.length === 0) {
      alert('다운로드할 휴원생 명단이 없습니다.');
      return;
    }
    const header = ['번호', '학생이름', '학교', '학년', '기존담당교사', '기존수업반', '생년월일', '휴원일', '복원예정일', '휴원사유'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredPausedStudents.map((stu, idx) => [
      idx + 1,
      stu.studentName || '',
      stu.school || '',
      stu.grade || '',
      stu.assignedTeacher || '미배정',
      stu.classTime || '',
      stu.birthDate || '',
      stu.pauseDate || '',
      stu.expectedReturnDate || '',
      stu.pauseReason || ''
    ].map(esc).join(','));
    const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `이화수풀림수학학원_휴원생명단_${getTodayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`휴원생 명단 ${filteredPausedStudents.length}명이 엑셀(CSV) 파일로 다운로드되었습니다.`);
  };

  const openWithdrawStudentModal = (stu) => {
    if (!isDirector) return;
    setWithdrawModalStudent(stu);
    setWithdrawDateInput(stu.withdrawDate || getTodayStr());
    setWithdrawReasonInput(stu.withdrawReason || '');
  };

  const handleConfirmWithdrawStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !withdrawModalStudent) return;
    const stu = withdrawModalStudent;
    const docId = `${stu.studentName}_${stu.grade}`;
    const existing = studentTeachers[docId] || {};
    try {
      await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
        studentName: stu.studentName,
        grade: stu.grade,
        teacher: existing.teacher ?? stu.assignedTeacher ?? '',
        classTime: existing.classTime ?? stu.classTime ?? '',
        school: existing.school ?? stu.school ?? '',
        birthDate: existing.birthDate ?? stu.birthDate ?? '',
        parentPhone: existing.parentPhone ?? stu.parentPhone ?? '',
        memo: existing.memo ?? stu.memo ?? '',
        status: 'withdrawn',
        withdrawDate: withdrawDateInput || getTodayStr(),
        withdrawReason: withdrawReasonInput.trim(),
        withdrawnAt: Date.now(),
        updatedAt: Date.now()
      }, { merge: true });
      setWithdrawModalStudent(null);
      showToast(`${stu.studentName}(${stu.grade}) 학생이 퇴원생 관리로 이동되었습니다.`);
    } catch (err) {
      alert('퇴원 처리 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const handleRestoreWithdrawnStudent = async (stu) => {
    if (!isDirector) return;
    if (!window.confirm(`[${stu.studentName} (${stu.grade})] 학생을 다시 재원생 명단으로 복원하시겠습니까?\n(기존 담당선생님·반·교재·수업일지 기록이 그대로 유지됩니다.)`)) return;
    const docId = `${stu.studentName}_${stu.grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: stu.studentName,
      grade: stu.grade,
      status: 'active',
      restoredAt: Date.now(),
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${stu.studentName}(${stu.grade}) 학생이 재원생 명단으로 복원되었습니다.`);
  };

  const handleUpdateWithdrawnStudentInfo = async (stu, patch) => {
    if (!isDirector) return;
    const docId = `${stu.studentName}_${stu.grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: stu.studentName,
      grade: stu.grade,
      status: 'withdrawn',
      ...patch,
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${stu.studentName}(${stu.grade}) 퇴원 정보가 저장되었습니다.`);
  };

  const handleDownloadWithdrawnExcel = () => {
    if (filteredWithdrawnStudents.length === 0) {
      alert('다운로드할 퇴원생 명단이 없습니다.');
      return;
    }
    const header = ['번호', '학생이름', '학교', '학년', '기존담당교사', '기존수업반', '학부모연락처', '생년월일', '퇴원일', '퇴원사유', '메모'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredWithdrawnStudents.map((stu, idx) => [
      idx + 1,
      stu.studentName || '',
      stu.school || '',
      stu.grade || '',
      stu.assignedTeacher || '미배정',
      stu.classTime || '',
      stu.parentPhone || '',
      stu.birthDate || '',
      stu.withdrawDate || '',
      stu.withdrawReason || '',
      stu.memo || ''
    ].map(esc).join(','));
    const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `이화수풀림수학학원_퇴원생명단_${getTodayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`퇴원생 명단 ${filteredWithdrawnStudents.length}명이 엑셀(CSV) 파일로 다운로드되었습니다.`);
  };

  const handlePermanentDeleteStudent = async (studentName, grade) => {
    if (!isDirector || !window.confirm(`[${studentName} (${grade})] 학생의 모든 기록(명단·교재·수업일지·월간보고서)을 영구 삭제하시겠습니까?\n영구 삭제 후에는 복구할 수 없습니다.`)) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, STUDENT_TEACHER_COLLECTION, `${studentName}_${grade}`));
      records.filter(r => r.studentName === studentName && r.grade === grade).forEach(r => batch.delete(doc(db, COLLECTION_NAME, r.id)));
      dailyLogs.filter(l => l.studentName === studentName && l.grade === grade).forEach(l => batch.delete(doc(db, LOGS_COLLECTION, l.id)));
      Object.keys(monthlyDrafts).filter(id => id.endsWith(`_${studentName}_${grade}`)).forEach(id => batch.delete(doc(db, REPORTS_COLLECTION, id)));
      await batch.commit();
      showToast(`${studentName}(${grade}) 학생 기록이 영구 삭제되었습니다.`);
    } catch (err) {
      alert('영구 삭제 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const handleAssignTeacher = async (studentName, grade, teacherName) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName, grade, teacher: teacherName || '', classTime: studentTeachers[docId]?.classTime || '', updatedAt: Date.now()
    }, { merge: true });
    showToast(!teacherName ? `${studentName}(${grade}) 담당 해제됨` : `${studentName}(${grade}) → ${teacherName} 담당 배정됨`);
  };

  const handleUpdateStudentClass = async (studentName, grade, newClassVal) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName, grade, teacher: studentTeachers[docId]?.teacher || '', classTime: newClassVal.trim(), updatedAt: Date.now()
    }, { merge: true });
    showToast(newClassVal.trim() ? `${studentName}(${grade}) → [${newClassVal.trim()}] 반 설정됨` : `${studentName}(${grade}) 반 해제됨`);
  };

  const handleUpdateStudentSchool = async (studentName, grade, newSchoolVal) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      school: newSchoolVal.trim(),
      teacher: studentTeachers[docId]?.teacher || '',
      classTime: studentTeachers[docId]?.classTime || '',
      updatedAt: Date.now()
    }, { merge: true });
    showToast(newSchoolVal.trim() ? `${studentName}(${grade}) 학교가 [${newSchoolVal.trim()}]로 저장되었습니다.` : `${studentName}(${grade}) 학교 정보가 해제되었습니다.`);
  };

  const handleUpdateStudentBirthDate = async (studentName, grade, newBirthVal) => {
    if (!currentUser) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      birthDate: newBirthVal.trim(),
      teacher: studentTeachers[docId]?.teacher || '',
      classTime: studentTeachers[docId]?.classTime || '',
      updatedAt: Date.now()
    }, { merge: true });
    showToast(newBirthVal.trim() ? `${studentName}(${grade}) 생년월일이 [${newBirthVal.trim()}]로 저장되었습니다.` : `${studentName}(${grade}) 생년월일이 해제되었습니다.`);
  };

  const handleUpdateStudentMemo = async (studentName, grade, newMemoVal) => {
    if (!currentUser) return;
    const docId = `${studentName}_${grade}`;
    const trimmed = newMemoVal.trim();
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      memo: trimmed,
      teacher: studentTeachers[docId]?.teacher || '',
      classTime: studentTeachers[docId]?.classTime || '',
      updatedAt: Date.now()
    }, { merge: true });
    showToast(trimmed ? `${studentName}(${grade}) 메모가 저장되었습니다.` : `${studentName}(${grade}) 메모가 삭제되었습니다.`);
  };

  const handleUpdateStudentParentPhone = async (studentName, grade, newPhoneVal) => {
    if (!currentUser) return;
    const docId = `${studentName}_${grade}`;
    const trimmed = newPhoneVal.trim();
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      parentPhone: trimmed,
      teacher: studentTeachers[docId]?.teacher || '',
      classTime: studentTeachers[docId]?.classTime || '',
      updatedAt: Date.now()
    }, { merge: true });
    showToast(trimmed ? `${studentName}(${grade}) 학부모 연락처가 저장되었습니다.` : `${studentName}(${grade}) 학부모 연락처가 삭제되었습니다.`);
  };

  const handleBulkAssignPaste = async () => {
    if (!isDirector || !assignPasteText.trim()) return;
    const batch = writeBatch(db);
    let count = 0;
    assignPasteText.trim().split('\n').forEach((line) => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length < 2) return;
      const studentName = cols[0];
      if (!studentName || studentName === '학생명' || studentName === '이름') return;
      let grade = '미지정', teacherRaw = '', classRaw = '', schoolRaw = '', birthRaw = '';
      if (cols.length >= 3 && /^(초|중|고)\d/.test(cols[1])) {
        grade = cols[1];
        teacherRaw = cols[2] || '';
        classRaw = cols[3] || '';
        schoolRaw = cols[4] || '';
        birthRaw = cols[5] || '';
      } else {
        const matched = allRosterStudents.find(s => s.studentName === studentName);
        if (matched) grade = matched.grade;
        teacherRaw = cols[1] || '';
        classRaw = cols[2] || '';
        schoolRaw = cols[3] || '';
        birthRaw = cols[4] || '';
      }
      const matchedStaff = activeStaffNames.find(st => st === teacherRaw || st.replace('T', '') === teacherRaw.replace('T', ''));
      if (matchedStaff || classRaw || schoolRaw || birthRaw) {
        const docId = `${studentName}_${grade}`;
        const existing = studentTeachers[docId] || {};
        batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
          studentName,
          grade,
          teacher: matchedStaff || existing.teacher || '',
          classTime: classRaw || existing.classTime || '',
          school: schoolRaw || existing.school || '',
          birthDate: birthRaw || existing.birthDate || '',
          updatedAt: Date.now()
        }, { merge: true });
        count++;
      }
    });
    if (count > 0) {
      await batch.commit();
      setAssignPasteText('');
      showToast(`총 ${count}명의 담당 선생님·반·학교·생년월일 정보가 일괄 적용되었습니다.`);
    } else {
      alert('인식된 데이터가 없습니다. 엑셀에서 [학생명 / 학년 / 담당선생님 / 반 / 학교 / 생년월일] 열을 복사해 붙여넣어 주세요.');
    }
  };

  const handleSeedInitialData = async () => {
    if (!window.confirm('초기 79명 학생 및 교재 명단을 불러오시겠습니까?')) return;
    try {
      const batch = writeBatch(db);
      INITIAL_RAW_DATA.trim().split('\n').forEach((line, idx) => {
        const cols = line.split('\t').map(c => c.trim());
        const studentName = cols[0];
        const grade = cols[1] || '미지정';
        const books = cols.slice(2).filter(b => b && b.length > 0).map(b => b.replace(/,$/, ''));
        if (!studentName) return;
        if (books.length === 0) {
          batch.set(doc(db, COLLECTION_NAME, `init_${idx}_empty`), {
            studentName, grade, bookTitle: '', price: 0, paymentStatus: 'none', studyStatus: 'none', createdAt: Date.now() + idx
          });
        } else {
          books.forEach((bookTitle, bIdx) => {
            batch.set(doc(db, COLLECTION_NAME, `init_${idx}_${bIdx}`), {
              studentName, grade, bookTitle, price: 15000, paymentStatus: 'pending', studyStatus: 'using', createdAt: Date.now() + idx * 10 + bIdx
            });
          });
        }
      });
      await batch.commit();
      showToast('79명 명단 불러오기 완료!');
    } catch (err) {
      alert('데이터 저장 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const togglePaymentStatus = async (item) => {
    if (!isDirector || item.paymentStatus === 'none') return;
    const nextStatus = item.paymentStatus === 'pending' ? 'paid' : 'pending';
    await updateDoc(doc(db, COLLECTION_NAME, item.id), { paymentStatus: nextStatus });
    showToast(nextStatus === 'paid' ? '노란색(입금완료) 구역으로 이동했습니다.' : '주황색(입금대기) 구역으로 이동했습니다.');
  };

  const toggleStudyStatus = async (item) => {
    const nextStudy = item.studyStatus === 'using' ? 'completed' : 'using';
    await updateDoc(doc(db, COLLECTION_NAME, item.id), { studyStatus: nextStudy });
    showToast(nextStudy === 'completed' ? '사용 완료 교재로 이동했습니다.' : '사용 중인 교재로 변경했습니다.');
  };

  const handlePriceChange = async (id, newPriceVal) => {
    if (!isDirector) return;
    await updateDoc(doc(db, COLLECTION_NAME, id), { price: parseInt(newPriceVal.replace(/[^0-9]/g, ''), 10) || 0 });
  };

  const handleBulkPaid = async () => {
    const validIds = selectedIds.filter(id => records.some(r => r.id === id));
    if (validIds.length === 0) { setSelectedIds([]); return; }
    await Promise.all(validIds.map(id => updateDoc(doc(db, COLLECTION_NAME, id), { paymentStatus: 'paid' })));
    setSelectedIds([]);
    showToast(`${validIds.length}건 일괄 입금완료 처리되었습니다.`);
  };

  const handleBulkDelete = async () => {
    const validIds = selectedIds.filter(id => records.some(r => r.id === id));
    if (validIds.length === 0) { setSelectedIds([]); return; }
    if (!window.confirm(`선택한 ${validIds.length}건의 교재 내역을 삭제하시겠습니까?`)) return;
    await Promise.all(validIds.map(id => deleteDoc(doc(db, COLLECTION_NAME, id))));
    setSelectedIds([]);
    showToast(`${validIds.length}건이 일괄 삭제되었습니다.`);
  };

  const copyBillingMessage = (item) => {
    let targetItems = [item];
    if (selectedIds.includes(item.id) && selectedIds.length > 1) {
      const sameStudentSelected = records.filter(r => selectedIds.includes(r.id) && r.studentName === item.studentName && r.grade === item.grade && r.bookTitle);
      if (sameStudentSelected.length > 1) targetItems = sameStudentSelected;
    }
    navigator.clipboard.writeText(buildBillingMessageText(targetItems));
    showToast(targetItems.length > 1 ? `${item.studentName} 학생 교재 ${targetItems.length}권 합산 청구 문자가 복사되었습니다.` : `${item.studentName} 학부모님 청구 문자가 복사되었습니다.`);
  };

  const copySelectedBillingMessages = () => {
    const selectedItems = records.filter(r => selectedIds.includes(r.id) && r.bookTitle);
    if (selectedItems.length === 0) { alert('청구 문자를 복사할 교재를 먼저 체크해 주세요.'); return; }
    const groupedByStudent = new Map();
    selectedItems.forEach((item) => {
      const key = `${item.studentName}_${item.grade}`;
      if (!groupedByStudent.has(key)) groupedByStudent.set(key, []);
      groupedByStudent.get(key).push(item);
    });
    const groups = Array.from(groupedByStudent.values());
    navigator.clipboard.writeText(groups.map(studentItems => buildBillingMessageText(studentItems)).join('\n\n--------------------\n\n'));
    showToast(groups.length === 1 ? `${groups[0][0].studentName} 학생 교재 ${groups[0].length}권 합산 청구 문자가 복사되었습니다.` : `총 ${groups.length}명 (${selectedItems.length}권) 학생별 청구 문자가 복사되었습니다.`);
  };

  const makeDuplicateKey = (name, grade, book) =>
    `${(name || '').replace(/\s+/g, '')}|${(grade || '').replace(/\s+/g, '')}|${(book || '').replace(/\s+/g, '').toLowerCase()}`;

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newBookTitle.trim()) return;
    const targetKey = makeDuplicateKey(newStudentName, newGrade, newBookTitle);
    const isDuplicate = records.some(r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using' && makeDuplicateKey(r.studentName, r.grade, r.bookTitle) === targetKey);
    if (isDuplicate && !window.confirm(`${newStudentName.trim()}(${newGrade}) 학생에게 <${newBookTitle.trim()}> 교재가 이미 사용 중입니다. 추가 등록하시겠습니까?`)) return;
    await setDoc(doc(db, COLLECTION_NAME, `rec_${Date.now()}`), {
      studentName: newStudentName.trim(), grade: newGrade, bookTitle: newBookTitle.trim(),
      price: parseInt(newPrice, 10) || 15000, paymentStatus: 'pending', studyStatus: 'using', createdAt: Date.now()
    });
    setNewBookTitle('');
    showToast('새 교재가 주황색(입금대기)으로 등록되었습니다.');
    setActiveTab('dashboard');
  };

  const handlePasteImport = async () => {
    if (!pasteText.trim()) return;
    const existingKeys = new Set(records.filter(r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using').map(r => makeDuplicateKey(r.studentName, r.grade, r.bookTitle)));
    const batch = writeBatch(db);
    let addedCount = 0, skippedCount = 0;

    pasteText.trim().split('\n').forEach((line, idx) => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length < 2) return;
      const studentName = cols[0];
      if (!studentName || studentName === '학생명' || studentName === '이름') return;
      const isGradeCol = /^(초|중|고)\d/.test(cols[1]);
      const grade = isGradeCol ? cols[1] : '미지정';
      const restCols = isGradeCol ? cols.slice(2) : cols.slice(1);
      let i = 0, bIdx = 0;
      while (i < restCols.length) {
        const currentCell = restCols[i];
        if (!currentCell) { i++; continue; }
        const bookTitle = currentCell.replace(/,$/, '');
        let parsedPrice = 15000;
        if (i + 1 < restCols.length) {
          const digitsOnly = restCols[i + 1].replace(/[,원\s]/g, '');
          if (digitsOnly.length > 0 && /^\d+$/.test(digitsOnly)) { parsedPrice = parseInt(digitsOnly, 10); i += 2; }
          else { i += 1; }
        } else { i += 1; }

        const dupKey = makeDuplicateKey(studentName, grade, bookTitle);
        if (existingKeys.has(dupKey)) { skippedCount++; bIdx++; continue; }
        existingKeys.add(dupKey);
        batch.set(doc(db, COLLECTION_NAME, `paste_${Date.now()}_${idx}_${bIdx}`), {
          studentName, grade, bookTitle, price: parsedPrice, paymentStatus: 'pending', studyStatus: 'using', createdAt: Date.now() + addedCount
        });
        addedCount++; bIdx++;
      }
    });

    if (addedCount > 0) {
      await batch.commit();
      setPasteText('');
      showToast(skippedCount > 0 ? `새 교재 ${addedCount}건 등록 완료! (중복 ${skippedCount}건 제외)` : `총 ${addedCount}건의 교재 내역이 일괄 등록되었습니다.`);
      setActiveTab('dashboard');
    } else if (skippedCount > 0) {
      setPasteText('');
      showToast(`붙여넣은 ${skippedCount}건이 모두 이미 등록된 교재여서 건너뛰었습니다.`);
    } else {
      alert('인식된 교재 데이터가 없습니다.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('이 내역을 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, COLLECTION_NAME, id));
    setSelectedIds(prev => prev.filter(item => item !== id));
    showToast('삭제되었습니다.');
  };

  const handleBatchFieldChange = (studentKey, field, value) => {
    setBatchEntries(prev => ({
      ...prev,
      [studentKey]: {
        ...(prev[studentKey] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' }),
        [field]: value
      }
    }));
  };

  const handleToggleBatchAttendance = (studentKey) => {
    setBatchEntries(prev => {
      const cur = prev[studentKey] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' };
      const nextAttendance = cur.attendance === 'absent' ? 'present' : 'absent';
      return {
        ...prev,
        [studentKey]: {
          ...cur,
          attendance: nextAttendance,
          syncMakeup: cur.syncMakeup !== false
        }
      };
    });
  };

  const handleToggleBatchHomework = (studentKey, markSymbol) => {
    setBatchEntries(prev => {
      const cur = prev[studentKey] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' };
      const currentMark = normalizeHomeworkMark(cur.homework);
      const nextMark = currentMark === markSymbol ? '' : markSymbol;
      return {
        ...prev,
        [studentKey]: { ...cur, homework: nextMark }
      };
    });
  };

  const handleApplyCommonToBatch = () => {
    const normalizedCommonHw = normalizeHomeworkMark(commonHomework);
    if (!commonProgress.trim() && !normalizedCommonHw && !commonHomeworkNote.trim()) {
      alert('공통으로 채울 진도, 숙제 기호(○, △, ✕) 또는 오늘의 숙제를 입력·선택해 주세요.');
      return;
    }
    if (studentsInBatchClass.length === 0) return;
    let appliedCount = 0;
    setBatchEntries(prev => {
      const next = { ...prev };
      studentsInBatchClass.forEach(stu => {
        const cur = next[stu.key] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' };
        if (cur.attendance === 'absent') return;
        appliedCount++;
        next[stu.key] = {
          ...cur,
          progress: commonProgress.trim() || cur.progress,
          homework: normalizedCommonHw || cur.homework,
          homeworkNote: commonHomeworkNote.trim() || cur.homeworkNote || ''
        };
      });
      return next;
    });
    showToast(`[${selectedBatchClass}] 반 출석 학생 칸에 공통 내용이 채워졌습니다. (결석 체크 학생 제외)`);
  };

  const handleFillPreviousLog = (stu) => {
    const prevLog = dailyLogs.find(l => l.studentName === stu.studentName && l.grade === stu.grade);
    if (!prevLog) { showToast(`${stu.studentName} 학생의 이전 일지가 없습니다.`); return; }
    setBatchEntries(prev => ({
      ...prev,
      [stu.key]: {
        progress: prevLog.progress || '',
        attitude: '',
        homework: normalizeHomeworkMark(prevLog.homework),
        homeworkNote: prevLog.homeworkNote || ''
      }
    }));
    showToast(`${stu.studentName} 직전 수업(${prevLog.date}) 불러오기 완료`);
  };

  const handleSaveBatchLogs = async (e) => {
    e.preventDefault();
    if (!selectedBatchClass) { alert('먼저 위에서 반을 선택해 주세요.'); return; }
    const validItems = studentsInBatchClass
      .map(stu => ({
        stu,
        entry: batchEntries[stu.key] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' }
      }))
      .filter(({ entry }) =>
        entry.attendance === 'absent' ||
        (entry.progress || '').trim() ||
        (entry.attitude || '').trim() ||
        normalizeHomeworkMark(entry.homework) ||
        (entry.homeworkNote || '').trim()
      );
    if (validItems.length === 0) { alert('입력된 내용이나 결석 체크가 없습니다.'); return; }

    const batch = writeBatch(db);
    const now = Date.now();
    let syncedMakeupCount = 0;

    validItems.forEach(({ stu, entry }, idx) => {
      const isAbsent = entry.attendance === 'absent';
      const reason = (entry.absenceReason || '').trim();
      batch.set(doc(db, LOGS_COLLECTION, `log_${now}_${idx}`), {
        date: logDate,
        teacher: logTeacher,
        classTime: selectedBatchClass,
        grade: stu.grade || '미지정',
        studentName: stu.studentName,
        attendance: isAbsent ? 'absent' : 'present',
        absenceReason: isAbsent ? reason : '',
        progress: isAbsent ? '' : (entry.progress || '').trim(),
        attitude: (entry.attitude || '').trim(),
        homework: isAbsent ? '' : normalizeHomeworkMark(entry.homework),
        homeworkNote: isAbsent ? '' : (entry.homeworkNote || '').trim(),
        createdAt: now + idx,
        updatedAt: now + idx
      });

      if (isAbsent && entry.syncMakeup !== false) {
        const alreadyExists = makeups.some(m =>
          m.studentName === stu.studentName &&
          m.absenceDate === logDate &&
          (!stu.grade || stu.grade === '미지정' || m.grade === stu.grade)
        );
        if (!alreadyExists) {
          batch.set(doc(db, MAKEUPS_COLLECTION, `makeup_${now}_${idx}`), {
            studentName: stu.studentName,
            grade: stu.grade || '미지정',
            absenceDate: logDate,
            absenceReason: reason || (entry.attitude || '').trim(),
            makeupDateTime: '',
            makeupTeacher: stu.assignedTeacher || logTeacher || '원장',
            makeupContent: '',
            status: 'pending',
            createdAt: now + idx
          });
          syncedMakeupCount++;
        }
      }
    });
    await batch.commit();
    setBatchEntries(prev => {
      const next = { ...prev };
      validItems.forEach(({ stu }) => delete next[stu.key]);
      return next;
    });
    setCommonProgress('');
    setCommonHomework('');
    setCommonHomeworkNote('');
    showToast(
      syncedMakeupCount > 0
        ? `[${selectedBatchClass}] 반 ${validItems.length}명 저장 완료! (결석 ${syncedMakeupCount}명 결석·보강 자동 등록)`
        : `[${selectedBatchClass}] 반 ${validItems.length}명의 수업 일지가 저장되었습니다!`
    );
  };

  const handleCreateNewBatchClass = () => {
    if (!isDirector || !newBatchClassInput.trim()) return;
    setSelectedBatchClass(newBatchClassInput.trim());
    setNewBatchClassInput('');
    setShowClassRosterPicker(true);
  };

  const handleSaveDailyLog = async (e) => {
    e.preventDefault();
    if (!logStudentName.trim()) { alert('학생 이름을 입력해 주세요.'); return; }
    const isAbsent = logAttendance === 'absent';
    const normalizedHw = isAbsent ? '' : normalizeHomeworkMark(logHomework);
    const trimmedHwNote = isAbsent ? '' : logHomeworkNote.trim();
    const trimmedReason = isAbsent ? logAbsenceReason.trim() : '';
    if (!isAbsent && !logProgress.trim() && !logAttitude.trim() && !normalizedHw && !trimmedHwNote) {
      alert('진도, 태도, 숙제 기호(○, △, ✕) 또는 오늘의 숙제를 입력·선택해 주세요. (결석인 경우 결석 버튼을 눌러주세요)');
      return;
    }
    const resolvedGrade = logGrade === '전체' ? '미지정' : logGrade;
    const trimmedClass = logClassTime.trim();
    const cleanName = logStudentName.trim();
    const payload = {
      date: logDate,
      teacher: logTeacher,
      classTime: trimmedClass,
      grade: resolvedGrade,
      studentName: cleanName,
      attendance: isAbsent ? 'absent' : 'present',
      absenceReason: trimmedReason,
      progress: isAbsent ? '' : logProgress.trim(),
      attitude: logAttitude.trim(),
      homework: normalizedHw,
      homeworkNote: trimmedHwNote,
      updatedAt: Date.now()
    };

    let syncedMakeup = false;
    if (editingLogId) {
      await updateDoc(doc(db, LOGS_COLLECTION, editingLogId), payload);
      setEditingLogId(null);
      showToast(`${cleanName} 학생 일지가 수정되었습니다.`);
    } else {
      const now = Date.now();
      await setDoc(doc(db, LOGS_COLLECTION, `log_${now}`), { ...payload, createdAt: now });
      if (isAbsent && logSyncMakeup) {
        const alreadyExists = makeups.some(m =>
          m.studentName === cleanName &&
          m.absenceDate === logDate &&
          (resolvedGrade === '미지정' || m.grade === resolvedGrade)
        );
        if (!alreadyExists) {
          const matchedStu = allRosterStudents.find(s => s.studentName === cleanName && (resolvedGrade === '미지정' || s.grade === resolvedGrade));
          await setDoc(doc(db, MAKEUPS_COLLECTION, `makeup_${now}`), {
            studentName: cleanName,
            grade: resolvedGrade,
            absenceDate: logDate,
            absenceReason: trimmedReason || logAttitude.trim(),
            makeupDateTime: '',
            makeupTeacher: matchedStu?.assignedTeacher || logTeacher || '원장',
            makeupContent: '',
            status: 'pending',
            createdAt: now
          });
          syncedMakeup = true;
        }
      }
      if (isDirector && resolvedGrade !== '미지정') {
        const assignKey = `${cleanName}_${resolvedGrade}`;
        const existing = studentTeachers[assignKey] || {};
        await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, assignKey), {
          studentName: cleanName, grade: resolvedGrade,
          teacher: existing.teacher || logTeacher, classTime: trimmedClass || existing.classTime || '',
          updatedAt: Date.now()
        }, { merge: true });
      }
      showToast(
        syncedMakeup
          ? `${cleanName} 학생 결석이 저장되고 결석·보강 목록에도 자동 등록되었습니다.`
          : `${cleanName} 학생 일일 일지가 저장되었습니다.`
      );
    }
    setLogStudentName('');
    setLogProgress('');
    setLogAttitude('');
    setLogHomework('');
    setLogHomeworkNote('');
    setLogAttendance('present');
    setLogAbsenceReason('');
    setLogSyncMakeup(true);
  };

  const handleEditDailyLog = (log) => {
    setShowLogInputForm(true);
    setLogEntryMode('single');
    setEditingLogId(log.id);
    setLogDate(log.date || getTodayStr());
    setLogTeacher(log.teacher || currentUser);
    setLogClassTime(log.classTime || '');
    setLogGrade(log.grade || '초5');
    setLogStudentName(log.studentName || '');
    setLogAttendance(log.attendance === 'absent' ? 'absent' : 'present');
    setLogAbsenceReason(log.absenceReason || '');
    setLogSyncMakeup(false);
    setLogProgress(log.progress || '');
    setLogAttitude(log.attitude || '');
    setLogHomework(normalizeHomeworkMark(log.homework));
    setLogHomeworkNote(log.homeworkNote || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteDailyLog = async (id) => {
    if (!window.confirm('이 수업 일지를 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, LOGS_COLLECTION, id));
    if (editingLogId === id) setEditingLogId(null);
    showToast('수업 일지가 삭제되었습니다.');
  };

  const textbookRecords = useMemo(() => records.filter(r => r.bookTitle && r.paymentStatus !== 'none'), [records]);

  const filteredRecords = useMemo(() => textbookRecords.filter(r => {
    if (gradeFilter !== '전체' && r.grade !== gradeFilter) return false;
    if (statusFilter === '대기' && r.paymentStatus !== 'pending') return false;
    if (statusFilter === '완료' && r.paymentStatus !== 'paid') return false;
    if (searchQuery && !r.studentName.includes(searchQuery) && !r.bookTitle.includes(searchQuery)) return false;
    return true;
  }), [textbookRecords, gradeFilter, statusFilter, searchQuery]);

  const pendingList = useMemo(() => filteredRecords.filter(r => r.paymentStatus === 'pending'), [filteredRecords]);
  const paidList = useMemo(() => filteredRecords.filter(r => r.paymentStatus === 'paid'), [filteredRecords]);

  const handleToggleGradeSelect = (targetGrade) => {
    const pendingTargetIds = textbookRecords.filter(r => r.paymentStatus === 'pending' && (targetGrade === '전체' || r.grade === targetGrade)).map(r => r.id);
    const targetIds = pendingTargetIds.length > 0 ? pendingTargetIds : textbookRecords.filter(r => targetGrade === '전체' || r.grade === targetGrade).map(r => r.id);
    if (targetIds.length === 0) { showToast(`${targetGrade} 학년 교재가 없습니다.`); return; }
    const isAllSelected = targetIds.every(id => selectedIds.includes(id));
    if (isAllSelected) {
      setSelectedIds(selectedIds.filter(id => !targetIds.includes(id)));
      showToast(`${targetGrade} 학년 선택 해제됨`);
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...targetIds])));
      setGradeFilter(targetGrade);
      showToast(`${targetGrade} 학년 ${targetIds.length}건 선택됨`);
    }
  };

  const uniqueStudents = useMemo(() => allRosterStudents.filter(s =>
    (gradeFilter === '전체' || s.grade === gradeFilter) && (!searchQuery || s.studentName.includes(searchQuery))
  ), [allRosterStudents, gradeFilter, searchQuery]);

  const quickSelectStudentsForLog = useMemo(() => {
    const baseList = showAllStudentsInLog ? allRosterStudents : allRosterStudents.filter(s => s.assignedTeacher === logTeacher);
    return logGrade === '전체' ? baseList : baseList.filter(s => s.grade === logGrade);
  }, [allRosterStudents, showAllStudentsInLog, logTeacher, logGrade]);

  const myAssignedCount = useMemo(() => allRosterStudents.filter(s => s.assignedTeacher === logTeacher).length, [allRosterStudents, logTeacher]);

  const getLogGroupTeacher = (log) => {
    const cleanName = (log.studentName || '').trim();
    const hasSpecificGrade = Boolean(log.grade && log.grade !== '미지정');
    if (hasSpecificGrade) {
      const exactRoster = allRosterStudents.find(s => s.studentName === cleanName && s.grade === log.grade);
      if (exactRoster?.assignedTeacher) return exactRoster.assignedTeacher;
    }
    const fallbackRoster = allRosterStudents.find(s => s.studentName === cleanName && s.assignedTeacher);
    return fallbackRoster?.assignedTeacher || log.teacher || '미지정';
  };

  const filteredDailyLogs = useMemo(() => dailyLogs.filter(l => {
    if (filterLogDate && l.date !== filterLogDate) return false;
    if (filterLogTeacher !== '전체') {
      const groupTeacher = getLogGroupTeacher(l);
      if (groupTeacher !== filterLogTeacher && l.teacher !== filterLogTeacher) return false;
    }
    if (gradeFilter !== '전체' && l.grade !== gradeFilter) return false;
    if (searchQuery && !(l.studentName || '').includes(searchQuery) && !(l.progress || '').includes(searchQuery) && !(l.homeworkNote || '').includes(searchQuery)) return false;
    return true;
  }), [dailyLogs, allRosterStudents, filterLogDate, filterLogTeacher, gradeFilter, searchQuery]);

  const groupedDailyLogsByTeacher = useMemo(() => {
    const teacherMap = new Map();

    filteredDailyLogs.forEach(log => {
      const teacherName = getLogGroupTeacher(log);
      const studentName = (log.studentName || '').trim() || '이름 미지정';
      const grade = (log.grade || '').trim() || '미지정';
      const stuKey = `${studentName}_${grade}`;

      if (!teacherMap.has(teacherName)) teacherMap.set(teacherName, new Map());
      const stuMap = teacherMap.get(teacherName);

      if (!stuMap.has(stuKey)) {
        const matchedRoster = allRosterStudents.find(s => s.studentName === studentName && s.grade === grade);
        stuMap.set(stuKey, {
          key: stuKey,
          studentName,
          grade,
          teacher: teacherName,
          className: (matchedRoster?.classTime || log.classTime || '').trim() || '반 미지정',
          logs: []
        });
      }
      const entry = stuMap.get(stuKey);
      entry.logs.push(log);
      if (entry.className === '반 미지정' && (log.classTime || '').trim()) {
        entry.className = log.classTime.trim();
      }
    });

    const baseOrder = currentUser && activeStaffNames.includes(currentUser)
      ? [currentUser, ...activeStaffNames.filter(t => t !== currentUser)]
      : [...activeStaffNames];

    const extraTeachers = Array.from(teacherMap.keys()).filter(t => !baseOrder.includes(t));
    const orderedTeachers = filterLogTeacher !== '전체'
      ? [filterLogTeacher]
      : [...baseOrder, ...extraTeachers];

    return orderedTeachers.map(teacher => {
      const stuMap = teacherMap.get(teacher) || new Map();
      const students = Array.from(stuMap.values()).map(stu => {
        const sortedLogs = [...stu.logs].sort((a, b) => {
          const dateCmp = (b.date || '').localeCompare(a.date || '');
          if (dateCmp !== 0) return dateCmp;
          return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
        });
        return {
          ...stu,
          logs: sortedLogs,
          latestLog: sortedLogs[0] || null
        };
      });

      const classGroupMap = new Map();
      students.forEach(stu => {
        const cls = stu.className || '반 미지정';
        if (!classGroupMap.has(cls)) classGroupMap.set(cls, []);
        classGroupMap.get(cls).push(stu);
      });

      const classGroups = Array.from(classGroupMap.entries())
        .map(([className, list]) => ({
          className,
          students: [...list].sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName))
        }))
        .sort((a, b) => {
          if (a.className === '반 미지정') return 1;
          if (b.className === '반 미지정') return -1;
          return a.className.localeCompare(b.className);
        });

      const totalLogs = students.reduce((acc, s) => acc + s.logs.length, 0);
      return {
        teacher,
        classGroups,
        studentCount: students.length,
        totalLogs
      };
    }).filter(section => filterLogTeacher !== '전체' || activeStaffNames.includes(section.teacher) || section.totalLogs > 0);
  }, [filteredDailyLogs, allRosterStudents, currentUser, filterLogTeacher, activeStaffNames]);

  const toggleExpandLogTeacher = (teacherName) => {
    setExpandedLogTeachers(prev => ({ ...prev, [teacherName]: !prev[teacherName] }));
  };

  const handleSetAllLogTeachersExpanded = (mode) => {
    if (mode === 'none') {
      setExpandedLogTeachers({});
    } else if (mode === 'mine') {
      setExpandedLogTeachers(currentUser ? { [currentUser]: true } : {});
    } else {
      const next = {};
      groupedDailyLogsByTeacher.forEach(g => { next[g.teacher] = true; });
      setExpandedLogTeachers(next);
    }
  };

  const groupedDailyLogsByClass = useMemo(() => {
    const classMap = new Map();
    filteredDailyLogs.forEach(log => {
      const className = (log.classTime || '').trim() || '반 미지정';
      const dateKey = (log.date || '').trim() || '날짜 미지정';
      if (!classMap.has(className)) classMap.set(className, new Map());
      const dateMap = classMap.get(className);
      if (!dateMap.has(dateKey)) dateMap.set(dateKey, []);
      dateMap.get(dateKey).push(log);
    });

    return Array.from(classMap.entries())
      .map(([className, dateMap]) => {
        const dateGroups = Array.from(dateMap.entries())
          .map(([dateKey, logs]) => ({
            dateKey,
            shortDate: dateKey.length >= 10 ? dateKey.slice(5) : dateKey,
            logs: [...logs].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
          }))
          .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

        const allLogs = dateGroups.flatMap(dg => dg.logs);
        return { className, dateGroups, logs: allLogs };
      })
      .sort((a, b) => {
        const latestA = a.logs[0];
        const latestB = b.logs[0];
        const dateCmp = (latestB?.date || '').localeCompare(latestA?.date || '');
        if (dateCmp !== 0) return dateCmp;
        const timeB = latestB?.updatedAt || latestB?.createdAt || 0;
        const timeA = latestA?.updatedAt || latestA?.createdAt || 0;
        if (timeB !== timeA) return timeB - timeA;
        return a.className.localeCompare(b.className);
      });
  }, [filteredDailyLogs]);

  const toggleCollapseLogClass = (className) => setCollapsedLogClasses(prev => ({ ...prev, [className]: !prev[className] }));

  const toggleCollapseLogDate = (className, dateKey) => {
    const key = `${className}__${dateKey}`;
    setCollapsedLogDates(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSetAllLogClassesCollapsed = (shouldCollapse) => {
    const next = {};
    groupedDailyLogsByClass.forEach(g => { next[g.className] = shouldCollapse; });
    setCollapsedLogClasses(next);
  };

  const baseMonthlyReportList = useMemo(() => {
    const monthLogs = dailyLogs.filter(l => (l.date || '').startsWith(reportMonth));
    const logsByStudent = new Map();
    monthLogs.forEach(l => {
      const key = `${l.studentName}_${l.grade}`;
      if (!logsByStudent.has(key)) logsByStudent.set(key, []);
      logsByStudent.get(key).push(l);
    });
    logsByStudent.forEach(arr => arr.sort((a, b) => (a.date || '').localeCompare(b.date || '')));

    return allRosterStudents
      .filter(stu => {
        if (gradeFilter !== '전체' && stu.grade !== gradeFilter) return false;
        if (searchQuery && !stu.studentName.includes(searchQuery)) return false;
        const stuLogs = logsByStudent.get(stu.key) || [];
        if (reportTeacherFilter !== '전체') {
          if (reportTeacherFilter === '미배정') return !stu.assignedTeacher;
          return stu.assignedTeacher === reportTeacherFilter || stuLogs.some(l => l.teacher === reportTeacherFilter);
        }
        return true;
      })
      .map(stu => {
        const stuLogs = logsByStudent.get(stu.key) || [];
        const usingBooks = stu.items.filter(i => i.studyStatus === 'using').map(i => i.bookTitle);
        const completedBooks = stu.items.filter(i => i.studyStatus === 'completed').map(i => i.bookTitle);
        const monthNum = parseInt(reportMonth.split('-')[1], 10);
        const draftId = `${reportMonth}_${stu.studentName}_${stu.grade}`;
        const savedDraft = monthlyDrafts[draftId];
        const progressLines = stuLogs.filter(l => l.progress).map(l => `• ${l.date.slice(5).replace('-', '/')}: ${l.progress}`).join('\n');
        const attitudeLines = stuLogs.filter(l => l.attitude).map(l => `• ${l.date.slice(5).replace('-', '/')}: ${l.attitude}`).join('\n');

        const hwMarksInMonth = stuLogs
          .map(l => ({ mark: normalizeHomeworkMark(l.homework), shortDate: (l.date || '').slice(5).replace('-', '/') }))
          .filter(x => ['○', '△', '✕'].includes(x.mark));

        const doneCount = hwMarksInMonth.filter(x => x.mark === '○').length;
        const partialItems = hwMarksInMonth.filter(x => x.mark === '△');
        const missingItems = hwMarksInMonth.filter(x => x.mark === '✕');

        let homeworkSummaryLine = '• 숙제 완성도: 해당 월 숙제 체크 기록이 없습니다.';
        if (hwMarksInMonth.length > 0) {
          const parts = [];
          if (doneCount > 0) parts.push(`완료 ${doneCount}회`);
          if (partialItems.length > 0) {
            const datesStr = partialItems.map(x => x.shortDate).filter(Boolean).join(', ');
            parts.push(`일부 미완료 ${partialItems.length}회${datesStr ? `(${datesStr})` : ''}`);
          }
          if (missingItems.length > 0) {
            const datesStr = missingItems.map(x => x.shortDate).filter(Boolean).join(', ');
            parts.push(`미제출 ${missingItems.length}회${datesStr ? `(${datesStr})` : ''}`);
          }
          homeworkSummaryLine = `• 숙제 완성도: ${parts.join(' / ')}`;
        }

        const autoMessage = `[이화수풀림수학학원 ${monthNum}월 학습 안내]\n안녕하세요, ${stu.studentName} 학생 학부모님. ${monthNum}월 한 달간 학습 현황을 안내해 드립니다.\n\n■ 사용 교재\n• 진행 중: ${usingBooks.length > 0 ? usingBooks.join(', ') : '교재 확인 중'}\n${completedBooks.length > 0 ? `• 학습 완료: ${completedBooks.join(', ')}\n` : ''}\n■ ${monthNum}월 수업 진도\n${progressLines || '• 수업 진도 기록을 입력해 주세요.'}\n\n■ 숙제 완성도 및 수업 태도\n${homeworkSummaryLine}\n${attitudeLines || '• 성실하게 수업에 참여하고 있습니다.'}\n\n궁금하신 점은 언제든 편하게 연락 주세요. 감사합니다.`;
        return {
          ...stu, draftId, logs: stuLogs, usingBooks, completedBooks,
          defaultMessage: savedDraft?.message || autoMessage,
          isSaved: Boolean(savedDraft?.message),
          isSent: Boolean(savedDraft?.isSent)
        };
      })
      .sort((a, b) => (b.logs.length > 0 ? 1 : 0) - (a.logs.length > 0 ? 1 : 0) || a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
  }, [allRosterStudents, dailyLogs, reportMonth, gradeFilter, searchQuery, reportTeacherFilter, monthlyDrafts]);

  const monthlyReportList = useMemo(() => {
    if (reportSentFilter === '미발송') return baseMonthlyReportList.filter(s => !s.isSent);
    if (reportSentFilter === '발송완료') return baseMonthlyReportList.filter(s => s.isSent);
    return baseMonthlyReportList;
  }, [baseMonthlyReportList, reportSentFilter]);

  const sentReportCount = useMemo(() => baseMonthlyReportList.filter(s => s.isSent).length, [baseMonthlyReportList]);
  const unsentReportCount = baseMonthlyReportList.length - sentReportCount;

  const availableSchools = useMemo(() => {
    const map = new Map();
    let emptyCount = 0;
    allRosterStudents.forEach(stu => {
      const sch = (stu.school || '').trim();
      if (sch) {
        map.set(sch, (map.get(sch) || 0) + 1);
      } else {
        emptyCount += 1;
      }
    });
    const list = Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    if (emptyCount > 0) list.push({ name: '미입력', count: emptyCount });
    return list;
  }, [allRosterStudents]);

  const sortRosterList = (list, sortMode) => {
    const arr = [...list];
    if (sortMode === 'name') {
      return arr.sort((a, b) =>
        (a.studentName || '').localeCompare(b.studentName || '', 'ko') ||
        (a.grade || '').localeCompare(b.grade || '', 'ko')
      );
    }
    if (sortMode === 'registered') {
      return arr.sort((a, b) =>
        (b.registeredAt || 0) - (a.registeredAt || 0) ||
        (a.studentName || '').localeCompare(b.studentName || '', 'ko')
      );
    }
    if (sortMode === 'school') {
      return arr.sort((a, b) => {
        const schA = (a.school || '').trim();
        const schB = (b.school || '').trim();
        if (!schA && schB) return 1;
        if (schA && !schB) return -1;
        const schCmp = schA.localeCompare(schB, 'ko');
        if (schCmp !== 0) return schCmp;
        return (a.grade || '').localeCompare(b.grade || '', 'ko') || (a.studentName || '').localeCompare(b.studentName || '', 'ko');
      });
    }
    return arr.sort((a, b) =>
      (a.grade || '').localeCompare(b.grade || '', 'ko') ||
      (a.studentName || '').localeCompare(b.studentName || '', 'ko')
    );
  };

  const filteredAssignStudents = useMemo(() => {
    const list = allRosterStudents.filter(stu => {
      if (gradeFilter !== '전체' && stu.grade !== gradeFilter) return false;
      if (searchQuery && !stu.studentName.includes(searchQuery) && !(stu.school || '').includes(searchQuery) && !(stu.parentPhone || '').includes(searchQuery) && !(stu.memo || '').includes(searchQuery)) return false;
      if (assignTeacherFilter === '미배정' && stu.assignedTeacher) return false;
      if (assignTeacherFilter !== '전체' && assignTeacherFilter !== '미배정' && stu.assignedTeacher !== assignTeacherFilter) return false;
      const stuSchool = (stu.school || '').trim();
      if (assignSchoolFilter === '미입력' && stuSchool) return false;
      if (assignSchoolFilter !== '전체' && assignSchoolFilter !== '미입력' && stuSchool !== assignSchoolFilter) return false;
      return true;
    });

    return sortRosterList(list, assignSortBy);
  }, [allRosterStudents, gradeFilter, searchQuery, assignTeacherFilter, assignSchoolFilter, assignSortBy]);

  const handleDownloadRosterExcel = (exportAll = false) => {
    const targetList = exportAll ? allRosterStudents : filteredAssignStudents;
    if (targetList.length === 0) {
      alert('다운로드할 학생 명단이 없습니다.');
      return;
    }
    const sorted = sortRosterList(targetList, assignSortBy);

    const header = ['번호', '학생이름', '학교', '학년', '담당교사', '수업반', '학부모연락처', '생년월일', '메모'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = sorted.map((stu, idx) => [
      idx + 1,
      stu.studentName || '',
      stu.school || '',
      stu.grade || '',
      stu.assignedTeacher || '미배정',
      stu.classTime || '',
      stu.parentPhone || '',
      stu.birthDate || '',
      stu.memo || ''
    ].map(esc).join(','));

    const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filterTags = [];
    if (!exportAll) {
      if (assignTeacherFilter !== '전체') filterTags.push(assignTeacherFilter);
      if (assignSchoolFilter !== '전체') filterTags.push(assignSchoolFilter);
      if (gradeFilter !== '전체') filterTags.push(gradeFilter);
    }
    const suffix = filterTags.length > 0 ? `_${filterTags.join('_')}` : '';
    a.href = url;
    a.download = `이화수풀림수학학원_학생명단${suffix}_${getTodayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`학생 명단 ${sorted.length}명이 엑셀(CSV) 파일로 다운로드되었습니다.`);
  };

  const filteredWaitlist = useMemo(() => waitlist.filter(w => {
    if (gradeFilter !== '전체' && w.grade !== gradeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.trim();
      if (!(w.studentName || '').includes(q) && !(w.school || '').includes(q) && !(w.note || '').includes(q) && !(w.parentPhone || '').includes(q)) return false;
    }
    return true;
  }), [waitlist, gradeFilter, searchQuery]);

  const timetablePickerData = useMemo(() => {
    const combined = [];
    const seenKeys = new Set();

    allRosterStudents.forEach(stu => {
      const key = `roster_${stu.key}`;
      seenKeys.add(`${stu.studentName}_${stu.grade}`);
      combined.push({
        id: key,
        studentName: stu.studentName,
        grade: stu.grade || '미지정',
        token: formatTimetableStudentToken(stu.studentName, stu.grade),
        group: stu.assignedTeacher || '미배정',
        isWaitlist: false
      });
    });

    waitlist.forEach(w => {
      const name = (w.studentName || '').trim();
      const grade = (w.grade || '미지정').trim();
      if (!name) return;
      combined.push({
        id: `wait_${w.id}`,
        studentName: name,
        grade,
        token: formatTimetableStudentToken(name, grade),
        group: '대기학생',
        isWaitlist: true
      });
    });

    const nameCountMap = {};
    combined.forEach(s => {
      nameCountMap[s.studentName] = (nameCountMap[s.studentName] || 0) + 1;
    });

    const activeSource = isDraftTimetableActive
      ? draftTimetables
      : activeCustomTtSet
      ? (activeCustomTtSet.teachers || {})
      : timetables;
    const dayKoMap = { MON: '월', TUE: '화', WED: '수', THU: '목', FRI: '금', SAT: '토' };

    const enriched = combined.map(stu => {
      const hasHomonym = (nameCountMap[stu.studentName] || 0) > 1;
      const inCurrentBlock = showBlockModal
        ? textContainsTimetableStudent(blockStudentsText, stu.studentName, stu.grade, hasHomonym)
        : false;

      const placements = [];
      Object.entries(activeSource || {}).forEach(([tKey, tDoc]) => {
        if (!isDraftTimetableActive && !activeStaffNames.includes(tKey)) return;
        if (isDraftTimetableActive && retiredStaffNameSet.has(tKey)) return;
        (tDoc?.blocks || []).forEach(blk => {
          const isEditingThisExactBlock = showBlockModal && tKey === ttTeacher && editingBlockId && blk.id === editingBlockId;
          if (isEditingThisExactBlock) return;
          if (textContainsTimetableStudent(blk.studentsText, stu.studentName, stu.grade, hasHomonym)) {
            const dStr = (blk.days || [blk.day]).map(d => dayKoMap[d] || '').join('');
            placements.push({
              teacher: tKey,
              isSameTeacher: tKey === ttTeacher,
              label: `${tKey} ${dStr} ${blk.timeStr || ''}`.trim()
            });
          }
        });
      });

      const otherTeacherPlacements = placements.filter(p => !p.isSameTeacher);
      const sameTeacherPlacements = placements.filter(p => p.isSameTeacher);
      const totalPlacements = placements.length + (inCurrentBlock ? 1 : 0);
      const placedTeachersSet = new Set(placements.map(p => p.teacher));
      if (inCurrentBlock) placedTeachersSet.add(ttTeacher);
      const placedTeachers = Array.from(placedTeachersSet);
      const hasMultiTeacherDuplicate = placedTeachers.length > 1;

      return {
        ...stu,
        hasHomonym,
        inCurrentBlock,
        placements,
        sameTeacherPlacements,
        otherTeacherPlacements,
        placedTeachers,
        totalPlacements,
        isPlacedAnywhere: totalPlacements > 0,
        hasOtherTeacherOverlap: hasMultiTeacherDuplicate
      };
    });

    const extraGroupTeachers = Array.from(new Set(enriched.map(s => s.group)))
      .filter(g => !activeStaffNames.includes(g) && g !== '미배정' && g !== '대기학생');
    const groupOrder = [...activeStaffNames, ...extraGroupTeachers, '미배정', '대기학생'];
    const groups = groupOrder
      .map(groupName => {
        const items = enriched
          .filter(s => s.group === groupName)
          .sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName, 'ko'));
        const placedCount = items.filter(s => s.isPlacedAnywhere).length;
        return {
          groupName,
          items,
          placedCount,
          unplacedCount: items.length - placedCount
        };
      })
      .filter(g => g.items.length > 0);

    const summaryTeacherOrder = isDraftTimetableActive
      ? [...activeStaffNames, ...prospectiveDraftTeachers]
      : [...activeStaffNames];

    const placedByTeacher = summaryTeacherOrder.map(tKey => {
      const items = enriched
        .filter(s => s.placedTeachers.includes(tKey))
        .sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName, 'ko'));
      return {
        teacher: tKey,
        isProspective: !activeStaffNames.includes(tKey),
        items
      };
    });

    const unplacedStudents = enriched
      .filter(s => !s.isPlacedAnywhere)
      .sort((a, b) => (a.isWaitlist ? 1 : 0) - (b.isWaitlist ? 1 : 0) || a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName, 'ko'));

    const totalCount = enriched.length;
    const totalPlaced = enriched.filter(s => s.isPlacedAnywhere).length;
    const totalUnplaced = totalCount - totalPlaced;
    const totalCrossDuplicates = enriched.filter(s => s.hasOtherTeacherOverlap).length;

    return { groups, placedByTeacher, unplacedStudents, totalCount, totalPlaced, totalUnplaced, totalCrossDuplicates };
  }, [allRosterStudents, waitlist, isDraftTimetableActive, activeCustomTtSet, draftTimetables, timetables, prospectiveDraftTeachers, ttTeacher, showBlockModal, editingBlockId, blockStudentsText, activeStaffNames, retiredStaffNameSet]);

  const handleToggleStudentInBlock = (stu) => {
    const rawTokens = extractTimetableRawTokens(blockStudentsText);
    const exists = textContainsTimetableStudent(blockStudentsText, stu.studentName, stu.grade, stu.hasHomonym);

    if (exists) {
      const nextTokens = [];
      rawTokens.forEach(tok => {
        if (tokenMatchesTimetableStudent(tok, stu.studentName, stu.grade, stu.hasHomonym)) {
          return;
        }
        if (tok.includes(' ')) {
          const keptSubs = tok.split(/\s+/).filter(Boolean).filter(st => !tokenMatchesTimetableStudent(st, stu.studentName, stu.grade, stu.hasHomonym));
          if (keptSubs.length > 0) nextTokens.push(keptSubs.join(' '));
        } else {
          nextTokens.push(tok);
        }
      });
      setBlockStudentsText(nextTokens.join(', '));
    } else {
      const nextTokens = [...rawTokens, stu.token];
      setBlockStudentsText(nextTokens.join(', '));
    }
  };

  const handleSaveMonthlyDraft = async (item, text) => {
    await setDoc(doc(db, REPORTS_COLLECTION, item.draftId), {
      month: reportMonth, studentName: item.studentName, grade: item.grade,
      message: text, isSent: item.isSent, updatedBy: currentUser, updatedAt: Date.now()
    }, { merge: true });
    showToast(`${item.studentName} 학생 ${reportMonth.split('-')[1]}월 보고서가 저장되었습니다.`);
  };

  const handleToggleReportSent = async (item, currentText) => {
    const nextSent = !item.isSent;
    await setDoc(doc(db, REPORTS_COLLECTION, item.draftId), {
      month: reportMonth, studentName: item.studentName, grade: item.grade,
      message: currentText, isSent: nextSent, sentAt: nextSent ? Date.now() : null,
      updatedBy: currentUser, updatedAt: Date.now()
    }, { merge: true });
    showToast(nextSent ? `${item.studentName} 학생 보고서 발송완료 체크되었습니다.` : `${item.studentName} 학생 발송완료 체크가 해제되었습니다.`);
  };

  const pinnedNotices = useMemo(() => notices.filter(n => n.isPinned), [notices]);
  const filteredNotices = useMemo(() => notices.filter(n => {
    if (noticeFilter === '고정') return n.isPinned;
    if (noticeFilter === '이번주') return n.category === 'weekly';
    if (noticeFilter === '새친구') return n.category === 'newfriend';
    return true;
  }), [notices, noticeFilter]);

  const visibleStaffChats = useMemo(() => staffChats.filter(msg => {
    const recipient = (msg.recipient || '').trim();
    if (!recipient || recipient === '전체') return true;
    if (!currentUser) return false;
    return msg.author === currentUser || recipient === currentUser;
  }), [staffChats, currentUser]);

  const privateStaffChatCount = useMemo(
    () => visibleStaffChats.filter(msg => Boolean((msg.recipient || '').trim() && msg.recipient !== '전체')).length,
    [visibleStaffChats]
  );

  const displayedStaffChats = useMemo(() => {
    const q = chatSearchQuery.trim().toLowerCase();
    return visibleStaffChats.filter(msg => {
      if (chatVisibilityFilter === '비밀') {
        const isSecret = Boolean((msg.recipient || '').trim() && msg.recipient !== '전체');
        if (!isSecret) return false;
      }
      if (chatAuthorFilter !== '전체' && msg.author !== chatAuthorFilter) {
        return false;
      }
      if (q) {
        const inContent = (msg.content || '').toLowerCase().includes(q);
        const inTag = (msg.tag || '').toLowerCase().includes(q);
        const inAuthor = (msg.author || '').toLowerCase().includes(q);
        const inReplies = (msg.replies || []).some(
          rep => (rep.content || '').toLowerCase().includes(q) || (rep.author || '').toLowerCase().includes(q)
        );
        if (!inContent && !inTag && !inAuthor && !inReplies) return false;
      }
      return true;
    });
  }, [visibleStaffChats, chatVisibilityFilter, chatAuthorFilter, chatSearchQuery]);

  const getMakeupHomeroomTeacher = (item) => {
    const cleanName = (item.studentName || '').trim();
    const hasSpecificGrade = Boolean(item.grade && item.grade !== '미지정');
    if (hasSpecificGrade) {
      const exactRoster = allRosterStudents.find(s => s.studentName === cleanName && s.grade === item.grade);
      if (exactRoster) {
        return exactRoster.assignedTeacher || item.makeupTeacher || '원장';
      }
    }
    const fallbackRoster = allRosterStudents.find(s => s.studentName === cleanName && s.assignedTeacher);
    return fallbackRoster?.assignedTeacher || item.makeupTeacher || '원장';
  };

  const pendingMakeups = useMemo(() => {
    const getAbsenceSortKey = (item) => {
      const raw = (item.absenceDate || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
      if (item.createdAt) {
        const d = new Date(item.createdAt);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      return '';
    };

    return makeups
      .filter(m => m.status !== 'completed')
      .filter(m => {
        const homeroomTeacher = getMakeupHomeroomTeacher(m);
        if (makeupTeacherFilter !== '전체' && homeroomTeacher !== makeupTeacherFilter) return false;
        if (searchQuery && !(m.studentName || '').includes(searchQuery)) return false;
        return true;
      })
      .sort((a, b) => {
        const dateCmp = getAbsenceSortKey(a).localeCompare(getAbsenceSortKey(b));
        if (dateCmp !== 0) return dateCmp;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
  }, [makeups, allRosterStudents, makeupTeacherFilter, searchQuery]);

  const pendingMakeupsByTeacher = useMemo(() => {
    const teacherColumns = makeupTeacherFilter === '전체'
      ? [...activeStaffNames]
      : [makeupTeacherFilter];

    const grouped = {};
    teacherColumns.forEach(t => { grouped[t] = []; });

    const extras = [];
    pendingMakeups.forEach(item => {
      const teacher = getMakeupHomeroomTeacher(item);
      if (grouped[teacher]) {
        grouped[teacher].push(item);
      } else {
        extras.push(item);
      }
    });

    const columns = teacherColumns.map(teacher => ({
      teacher,
      items: grouped[teacher] || []
    }));

    if (extras.length > 0) {
      columns.push({ teacher: '기타', items: extras });
    }

    return columns;
  }, [pendingMakeups, makeupTeacherFilter, allRosterStudents, activeStaffNames]);

  const completedMakeups = useMemo(() => makeups.filter(m => m.status === 'completed').sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0)), [makeups]);

  const makeupCalendarData = useMemo(() => {
    const [yStr, mStr] = (makeupCalMonth || getCurrentMonthStr()).split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const firstDayIdx = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const byDate = {};
    makeups.forEach(item => {
      const matchedRoster = allRosterStudents.find(
        s => s.studentName === item.studentName && (!item.grade || item.grade === '미지정' || s.grade === item.grade)
      );
      const effectiveTeacher = item.makeupTeacher || matchedRoster?.assignedTeacher || '원장';
      if (makeupTeacherFilter !== '전체' && effectiveTeacher !== makeupTeacherFilter) return;
      if (searchQuery && !(item.studentName || '').includes(searchQuery)) return;

      if (item.absenceDate && /^\d{4}-\d{2}-\d{2}$/.test(item.absenceDate)) {
        const absKey = item.absenceDate;
        if (!byDate[absKey]) byDate[absKey] = [];
        byDate[absKey].push({
          id: item.id,
          rawItem: item,
          calType: 'absence',
          studentName: item.studentName,
          grade: item.grade,
          reasonText: item.absenceReason || '',
          teacherName: effectiveTeacher,
          status: item.status,
          sortOrder: 0
        });
      }

      const parsedMakeup = parseMakeupDateInfo(item.makeupDateTime, item.absenceDate);
      if (parsedMakeup) {
        const mkKey = parsedMakeup.dateKey;
        if (!byDate[mkKey]) byDate[mkKey] = [];
        byDate[mkKey].push({
          id: item.id,
          rawItem: item,
          calType: 'makeup',
          studentName: item.studentName,
          grade: item.grade,
          parsedTimeText: parsedMakeup.timeText,
          teacherName: effectiveTeacher,
          status: item.status,
          sortOrder: 1
        });
      }
    });

    Object.values(byDate).forEach(arr => {
      arr.sort((a, b) =>
        a.sortOrder - b.sortOrder ||
        (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0) ||
        (a.parsedTimeText || '').localeCompare(b.parsedTimeText || '')
      );
    });

    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateKey, items: byDate[dateKey] || [] });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const todayKey = getTodayStr();
    const todayItems = byDate[todayKey] || [];
    return { year, month, cells, todayKey, todayItems };
  }, [makeupCalMonth, makeups, allRosterStudents, makeupTeacherFilter, searchQuery]);

  const shiftMakeupCalMonth = (delta) => {
    const [yStr, mStr] = (makeupCalMonth || getCurrentMonthStr()).split('-');
    const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
    setMakeupCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const shiftDirCalMonth = (delta) => {
    const [yStr, mStr] = (dirCalMonth || getCurrentMonthStr()).split('-');
    const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
    setDirCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const shiftAcadCalMonth = (delta) => {
    const [yStr, mStr] = (acadCalMonth || getCurrentMonthStr()).split('-');
    const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
    setAcadCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const openNewDirEventModal = (dateStr) => {
    if (!isDirector) return;
    const baseDate = dateStr || getTodayStr();
    setEditingDirEventId(null);
    setDirEventTitle('');
    setDirEventCategory(dirCalCategoryFilter !== 'all' && dirCalCategoryFilter !== 'birthday' ? dirCalCategoryFilter : 'level_consult');
    setDirEventStartDate(baseDate);
    setDirEventEndDate(baseDate);
    setDirEventTime('');
    setDirEventMemo('');
    setShowDirEventModal(true);
  };

  const openEditDirEventModal = (ev) => {
    if (!isDirector) return;
    setEditingDirEventId(ev.id);
    setDirEventTitle(ev.title || '');
    setDirEventCategory(ev.category || 'etc');
    setDirEventStartDate(ev.startDate || getTodayStr());
    setDirEventEndDate(ev.endDate || ev.startDate || getTodayStr());
    setDirEventTime(ev.timeText || '');
    setDirEventMemo(ev.memo || '');
    setShowDirEventModal(true);
  };

  const handleSaveDirEvent = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanTitle = dirEventTitle.trim();
    if (!cleanTitle) { alert('일정 제목을 입력해 주세요.'); return; }
    const start = (dirEventStartDate || getTodayStr()).trim();
    const rawEnd = (dirEventEndDate || start).trim();
    const end = rawEnd >= start ? rawEnd : start;
    const payload = {
      title: cleanTitle,
      category: dirEventCategory || 'etc',
      startDate: start,
      endDate: end,
      timeText: dirEventTime.trim(),
      memo: dirEventMemo.trim(),
      updatedAt: Date.now()
    };

    if (editingDirEventId) {
      await updateDoc(doc(db, DIRECTOR_CALENDAR_COLLECTION, editingDirEventId), payload);
      showToast('원장 일정이 수정되었습니다.');
    } else {
      await setDoc(doc(db, DIRECTOR_CALENDAR_COLLECTION, `dcal_${Date.now()}`), {
        ...payload,
        createdAt: Date.now()
      });
      showToast('원장 일정이 등록되었습니다.');
    }
    setShowDirEventModal(false);
    setEditingDirEventId(null);
  };

  const handleDeleteDirEvent = async (id) => {
    if (!isDirector) return;
    if (!window.confirm('이 원장 일정을 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, DIRECTOR_CALENDAR_COLLECTION, id));
    if (editingDirEventId === id) {
      setShowDirEventModal(false);
      setEditingDirEventId(null);
    }
    showToast('원장 일정이 삭제되었습니다.');
  };

  const todayBirthdayStudents = useMemo(() => {
    const todayMmdd = getTodayStr().slice(5);
    return allRosterStudents.filter(stu => parseBirthMonthDay(stu.birthDate) === todayMmdd);
  }, [allRosterStudents]);

  useEffect(() => {
    if (!currentUser || loading) return;
    if (todayBirthdayStudents.length === 0) return;
    const sessionKey = `${currentUser}_${getTodayStr()}`;
    if (birthdayPopupShownRef.current !== sessionKey) {
      birthdayPopupShownRef.current = sessionKey;
      setShowBirthdayPopup(true);
    }
  }, [currentUser, loading, todayBirthdayStudents]);

  const directorCalendarData = useMemo(() => {
    const [yStr, mStr] = (dirCalMonth || getCurrentMonthStr()).split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const firstDayIdx = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const monthStartKey = `${year}-${String(month).padStart(2, '0')}-01`;
    const monthEndKey = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const categoryCounts = {};
    DIRECTOR_EVENT_CATEGORIES.forEach(c => { categoryCounts[c.key] = 0; });

    const monthAllEvents = directorEvents.filter(ev => {
      const s = ev.startDate || '';
      const e = ev.endDate || s;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
      return e >= monthStartKey && s <= monthEndKey;
    });

    monthAllEvents.forEach(ev => {
      const catKey = getDirectorCategory(ev.category).key;
      categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;
    });

    const filteredMonthEvents = monthAllEvents.filter(ev =>
      dirCalCategoryFilter === 'all' || getDirectorCategory(ev.category).key === dirCalCategoryFilter
    );

    const byDate = {};
    filteredMonthEvents.forEach(ev => {
      const s = ev.startDate;
      const e = (ev.endDate && ev.endDate >= s) ? ev.endDate : s;
      const clampedStart = s < monthStartKey ? monthStartKey : s;
      const clampedEnd = e > monthEndKey ? monthEndKey : e;
      const startParts = clampedStart.split('-').map(Number);
      const endParts = clampedEnd.split('-').map(Number);
      const cur = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      const last = new Date(endParts[0], endParts[1] - 1, endParts[2]);

      let guard = 0;
      while (cur <= last && guard < 62) {
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
        if (!byDate[key]) byDate[key] = [];
        byDate[key].push(ev);
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
    });

    const monthStr = String(month).padStart(2, '0');
    const birthdaysByDate = {};
    const monthBirthdays = [];
    allRosterStudents.forEach(stu => {
      const mmdd = parseBirthMonthDay(stu.birthDate);
      if (!mmdd || !mmdd.startsWith(`${monthStr}-`)) return;
      const dayNum = parseInt(mmdd.slice(3), 10);
      if (dayNum > daysInMonth) return;
      const dateKey = `${year}-${mmdd}`;
      const bItem = {
        stu,
        dateKey,
        label: formatBirthdayLabel(stu)
      };
      monthBirthdays.push(bItem);
      if (dirCalCategoryFilter === 'all' || dirCalCategoryFilter === 'birthday') {
        if (!birthdaysByDate[dateKey]) birthdaysByDate[dateKey] = [];
        birthdaysByDate[dateKey].push(bItem);
      }
    });
    monthBirthdays.sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.stu.studentName.localeCompare(b.stu.studentName, 'ko'));

    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateKey,
        items: byDate[dateKey] || [],
        birthdays: birthdaysByDate[dateKey] || []
      });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const todayKey = getTodayStr();
    const todayItems = directorEvents.filter(ev => {
      const s = ev.startDate || '';
      const e = (ev.endDate && ev.endDate >= s) ? ev.endDate : s;
      return s && todayKey >= s && todayKey <= e;
    });

    return {
      year,
      month,
      cells,
      todayKey,
      todayItems,
      monthAllEvents,
      filteredMonthEvents,
      monthBirthdays,
      categoryCounts
    };
  }, [dirCalMonth, directorEvents, dirCalCategoryFilter, allRosterStudents]);

  const academyCalendarData = useMemo(() => {
    const [yStr, mStr] = (acadCalMonth || getCurrentMonthStr()).split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const firstDayIdx = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const monthStartKey = `${year}-${String(month).padStart(2, '0')}-01`;
    const monthEndKey = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const publicEvents = directorEvents.filter(ev => !DIRECTOR_ONLY_CATEGORY_KEYS.includes(getDirectorCategory(ev.category).key));

    const categoryCounts = {};
    ACADEMY_PUBLIC_CATEGORIES.forEach(c => { categoryCounts[c.key] = 0; });

    const monthAllEvents = publicEvents.filter(ev => {
      const s = ev.startDate || '';
      const e = ev.endDate || s;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
      return e >= monthStartKey && s <= monthEndKey;
    });

    monthAllEvents.forEach(ev => {
      const catKey = getDirectorCategory(ev.category).key;
      categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;
    });

    const filteredMonthEvents = monthAllEvents.filter(ev =>
      acadCalCategoryFilter === 'all' || getDirectorCategory(ev.category).key === acadCalCategoryFilter
    );

    const byDate = {};
    filteredMonthEvents.forEach(ev => {
      const s = ev.startDate;
      const e = (ev.endDate && ev.endDate >= s) ? ev.endDate : s;
      const clampedStart = s < monthStartKey ? monthStartKey : s;
      const clampedEnd = e > monthEndKey ? monthEndKey : e;
      const startParts = clampedStart.split('-').map(Number);
      const endParts = clampedEnd.split('-').map(Number);
      const cur = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      const last = new Date(endParts[0], endParts[1] - 1, endParts[2]);

      let guard = 0;
      while (cur <= last && guard < 62) {
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
        if (!byDate[key]) byDate[key] = [];
        byDate[key].push(ev);
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
    });

    const monthStr = String(month).padStart(2, '0');
    const birthdaysByDate = {};
    const monthBirthdays = [];
    allRosterStudents.forEach(stu => {
      const mmdd = parseBirthMonthDay(stu.birthDate);
      if (!mmdd || !mmdd.startsWith(`${monthStr}-`)) return;
      const dayNum = parseInt(mmdd.slice(3), 10);
      if (dayNum > daysInMonth) return;
      const dateKey = `${year}-${mmdd}`;
      const bItem = { stu, dateKey, label: formatBirthdayLabel(stu) };
      monthBirthdays.push(bItem);
      if (acadCalCategoryFilter === 'all' || acadCalCategoryFilter === 'birthday') {
        if (!birthdaysByDate[dateKey]) birthdaysByDate[dateKey] = [];
        birthdaysByDate[dateKey].push(bItem);
      }
    });
    monthBirthdays.sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.stu.studentName.localeCompare(b.stu.studentName, 'ko'));

    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateKey,
        items: byDate[dateKey] || [],
        birthdays: birthdaysByDate[dateKey] || []
      });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const todayKey = getTodayStr();
    const todayItems = publicEvents.filter(ev => {
      const s = ev.startDate || '';
      const e = (ev.endDate && ev.endDate >= s) ? ev.endDate : s;
      return s && todayKey >= s && todayKey <= e;
    });

    return {
      year,
      month,
      cells,
      todayKey,
      todayItems,
      monthAllEvents,
      filteredMonthEvents,
      monthBirthdays,
      categoryCounts
    };
  }, [acadCalMonth, directorEvents, acadCalCategoryFilter, allRosterStudents]);

  const pendingCount = textbookRecords.filter(r => r.paymentStatus === 'pending').length;
  const paidCount = textbookRecords.filter(r => r.paymentStatus === 'paid').length;
  const grades = ['전체', '초2', '초3', '초4', '초5', '초6', '중1', '중2'];

  const filledBatchStudentCount = useMemo(() => studentsInBatchClass.filter(stu => {
    const entry = batchEntries[stu.key];
    return entry && (entry.attendance === 'absent' || (entry.progress || '').trim() || (entry.attitude || '').trim() || normalizeHomeworkMark(entry.homework) || (entry.homeworkNote || '').trim());
  }).length, [studentsInBatchClass, batchEntries]);

  const handleOpenStudentBooksTab = (studentName, grade) => {
    setGradeFilter('전체'); setSearchQuery(''); setActiveTab('assign');
    setSelectedStudent({ name: studentName, grade });
  };

  const renderHomeworkSelector = (selectedMark, onSelectMark, compact = false) => {
    const normalized = normalizeHomeworkMark(selectedMark);
    return (
      <div className={`grid grid-cols-3 gap-1 ${compact ? '' : 'mt-1'}`}>
        {HOMEWORK_MARKS.map((m) => {
          const active = normalized === m.symbol;
          return (
            <button
              key={m.symbol}
              type="button"
              onClick={() => onSelectMark(active ? '' : m.symbol)}
              title={`${m.symbol} (${m.label})`}
              className={`rounded-md border font-black transition-all flex items-center justify-center ${
                compact ? 'py-1 text-xs' : 'py-2 text-sm'
              } ${active ? m.activeClass : m.idleClass}`}
            >
              {m.symbol}
            </button>
          );
        })}
      </div>
    );
  };

  const renderHomeworkDisplayBadge = (hwVal) => {
    const mark = normalizeHomeworkMark(hwVal);
    if (!mark) return null;
    const matched = HOMEWORK_MARKS.find((m) => m.symbol === mark);
    return (
      <span
        className={`text-xs font-black px-1.5 py-0.5 rounded border shrink-0 leading-none ${
          matched ? matched.badgeClass : 'bg-indigo-50 text-indigo-800 border-indigo-200'
        }`}
      >
        {mark}
      </span>
    );
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-lg border border-slate-200">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="bg-indigo-600 text-white p-3 rounded-2xl mb-3 shadow-sm"><Lock className="w-6 h-6" /></div>
            <h1 className="text-xl font-extrabold text-slate-900">이화수풀림수학학원</h1>
            <p className="text-xs text-slate-500 mt-1">선생님을 선택하고 비밀번호를 입력해 주세요</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">사용자 선택</label>
              <div className="grid grid-cols-3 gap-2">
                {activeStaffNames.map((staff) => (
                  <button
                    key={staff}
                    type="button"
                    onClick={() => { setSelectedLoginUser(staff); setLoginError(''); }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedLoginUser === staff
                        ? staff === '원장' ? 'bg-slate-900 text-white border-slate-900 shadow-xs' : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {staff}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {selectedLoginUser === '원장'
                  ? '원장 전용 비밀번호'
                  : (staffProfileMap.get(selectedLoginUser)?.pin || '').trim()
                  ? `${selectedLoginUser} 개별 비밀번호`
                  : '선생님 비밀번호'}
              </label>
              <input
                type="password"
                inputMode="numeric"
                placeholder="비밀번호 입력"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-center text-lg tracking-widest font-bold focus:outline-none focus:border-indigo-600"
                autoFocus
              />
              {loginError && <p className="text-xs text-red-600 font-semibold mt-1.5 text-center">{loginError}</p>}
            </div>
            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl text-sm shadow-sm">
              {selectedLoginUser}으로 접속하기
            </button>
          </form>
        </div>
      </div>
    );
  }

  const renderRecordCard = (item) => {
    const isPaid = item.paymentStatus === 'paid';
    return (
      <div
        key={item.id}
        className={`bg-white rounded-xl border p-2.5 transition-all flex flex-col justify-between gap-2 ${
          isPaid ? 'border-amber-300 bg-amber-50/30' : 'border-orange-200 bg-orange-50/20'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <input
                type="checkbox"
                checked={selectedIds.includes(item.id)}
                onChange={(e) => {
                  if (e.target.checked) setSelectedIds([...selectedIds, item.id]);
                  else setSelectedIds(selectedIds.filter(id => id !== item.id));
                }}
                className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 shrink-0"
              />
              <button
                onClick={() => setSelectedStudent({ name: item.studentName, grade: item.grade })}
                className="font-extrabold text-slate-900 hover:text-indigo-600 underline decoration-slate-300 underline-offset-2 text-sm truncate"
              >
                {item.studentName}
              </button>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                {item.grade}
              </span>
            </div>
            <button onClick={() => handleDelete(item.id)} className="p-0.5 text-slate-400 hover:text-red-500 shrink-0" title="삭제">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-xs font-medium text-slate-700 line-clamp-1 pl-5" title={item.bookTitle}>
            {item.bookTitle}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
          <div className="relative w-20 shrink-0">
            <input
              type="text"
              key={`${item.id}_${item.price}`}
              defaultValue={item.price ? item.price.toLocaleString() : '15,000'}
              onBlur={(e) => handlePriceChange(item.id, e.target.value)}
              className="w-full text-right pr-3.5 pl-1 py-1 text-[11px] font-bold bg-white border border-slate-200 rounded-md"
            />
            <span className="text-[10px] text-slate-400 absolute right-1 top-1/2 -translate-y-1/2">원</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => copyBillingMessage(item)}
              title="청구 안내 문자 복사 (같은 학생 여러 권 체크 시 합산 복사)"
              className="p-1.5 text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-md"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => togglePaymentStatus(item)}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-0.5 transition-colors ${
                isPaid ? 'bg-amber-300 text-amber-950 hover:bg-amber-400 border border-amber-400' : 'bg-orange-500 text-white hover:bg-orange-600'
              }`}
            >
              {isPaid ? <><CheckCircle2 className="w-3 h-3" />완료</> : <><Clock className="w-3 h-3" />대기</>}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mx-auto mb-2" />
          <p className="text-slate-600 font-medium">데이터를 불러오는 중입니다...</p>
        </div>
      </div>
    );
  }

  const visibleWeekdays = ttShowSat ? WEEKDAYS : WEEKDAYS.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-full shadow-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          {toastMsg}
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 text-white p-2 rounded-lg"><BookOpen className="w-5 h-5" /></div>
            <div>
              <h1 className="font-bold text-lg text-slate-900 leading-tight">
                {isDirector ? '이화수풀림수학학원 통합 관리' : '이화수풀림수학학원 수업일지'}
              </h1>
              <p className="text-xs text-slate-500">접속자: <strong className="text-indigo-600">{currentUser}</strong> · 실시간 동기화</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isDirector && records.length === 0 && (
              <button onClick={handleSeedInitialData} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-indigo-200">
                <FileSpreadsheet className="w-4 h-4" />초기 명단(79명) 불러오기
              </button>
            )}
            {isDirector && (
              <>
                <button
                  onClick={() => activeTab === 'staff_hr' ? setActiveTab(prevTabBeforeStaffHr || 'notices') : openStaffManageModal('active')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition-colors ${
                    activeTab === 'staff_hr'
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
                  }`}
                >
                  <Lock className="w-3 h-3" />선생님 관리
                </button>
                <button
                  onClick={() => activeTab === 'academy_expenses' ? setActiveTab(prevTabBeforeStaffHr || 'notices') : openAcademyExpensesPage()}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition-colors ${
                    activeTab === 'academy_expenses'
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
                  }`}
                >
                  <Lock className="w-3 h-3" />학원 지출
                </button>
                <button onClick={() => setShowPinModal(true)} className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5" />비밀번호
                </button>
              </>
            )}
            <button onClick={handleLogout} className="bg-slate-100 text-slate-600 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
              <LogOut className="w-3.5 h-3.5" />나가기
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 flex border-t border-slate-100 overflow-x-auto">
          <button onClick={() => setActiveTab('notices')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'notices' ? 'border-amber-500 text-amber-700' : 'border-transparent text-slate-500'}`}>
            <Megaphone className="w-4 h-4" />공지·소통방 ({notices.length + visibleStaffChats.length})
          </button>
          <button
            onClick={() => setActiveTab('academy_cal')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'academy_cal'
                ? (isDirector && calViewMode === 'director' ? 'border-violet-600 text-violet-700' : 'border-sky-600 text-sky-700')
                : 'border-transparent text-slate-500'
            }`}
          >
            {isDirector && calViewMode === 'director' ? <Lock className="w-3.5 h-3.5" /> : <Calendar className="w-4 h-4" />}
            {isDirector && calViewMode === 'director' ? '원장 달력' : '학원 달력'}
          </button>
          <button onClick={() => setActiveTab('timetable')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'timetable' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <CalendarDays className="w-4 h-4" />시간표
          </button>
          <button onClick={() => setActiveTab('makeups')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'makeups' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500'}`}>
            <UserX className="w-4 h-4" />결석·보강 ({pendingMakeups.length})
          </button>
          {isDirector && (
            <button onClick={() => setActiveTab('waitlist')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'waitlist' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500'}`}>
              <Hourglass className="w-4 h-4" />대기학생 ({waitlist.length})
            </button>
          )}
          {isDirector && (
            <button onClick={() => setActiveTab('dashboard')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
              <BookOpen className="w-4 h-4" />교재등록·수납 ({textbookRecords.length})
            </button>
          )}
          <button onClick={() => setActiveTab('logs')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'logs' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}>
            <ClipboardList className="w-4 h-4" />일일 수업일지 ({dailyLogs.length})
          </button>
          <button onClick={() => setActiveTab('report')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'report' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}>
            <FileText className="w-4 h-4" />월말 보고서
          </button>
          <button onClick={() => setActiveTab('exam_scores')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'exam_scores' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'}`}>
            <Award className="w-4 h-4" />시험성적관리
          </button>
          <button onClick={() => setActiveTab('assign')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'assign' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <UserCheck className="w-4 h-4" />학생 명단 ({allRosterStudents.length})
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5">
        {activeTab === 'notices' && (
          <div className="space-y-4">
            {pinnedNotices.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                  <Pin className="w-4 h-4 text-amber-600 fill-amber-500" />
                  상단 고정 공지 (계속 숙지할 사항)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {pinnedNotices.map(item => (
                    <div key={`pin_${item.id}`} className="bg-white/95 border border-amber-200 rounded-xl p-2.5 flex items-start justify-between gap-2">
                      <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-wrap leading-relaxed font-medium">{renderTextWithLinks(item.content)}</div>
                      {isDirector && <button type="button" onClick={() => handleToggleNoticePin(item)} className="text-[11px] text-amber-700 hover:underline shrink-0 font-semibold">해제</button>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(pinnedNoticeFiles.length > 0 || isDirector) && (
              <div className="bg-indigo-50/90 border-2 border-indigo-300 rounded-2xl p-3.5 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-indigo-950">
                      <FolderOpen className="w-4 h-4 text-indigo-600" />
                      학원 자료실
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                      {pinnedNoticeFiles.length}건
                    </span>
                    <span className="text-[11px] text-indigo-700 font-semibold hidden sm:inline">
                      매뉴얼 · 연간 진도표 · 필수 공유 자료 (클릭 시 바로 보기)
                    </span>
                  </div>
                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPinnedFileUpload(!showPinnedFileUpload);
                        setPinnedFileTitle('');
                        setPinnedFileLinkUrl('');
                        setPinnedFileColor('auto');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1 transition-colors shadow-2xs ${
                        showPinnedFileUpload
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600'
                      }`}
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {showPinnedFileUpload ? '닫기' : '+ 자료 올리기'}
                    </button>
                  )}
                </div>

                {isDirector && showPinnedFileUpload && (
                  <div className="bg-white rounded-xl border border-indigo-200 p-3 space-y-2.5 shadow-2xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setPinnedFileMode('file')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          pinnedFileMode === 'file' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        📄 파일 직접 올리기 (PDF·Word·엑셀·이미지)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPinnedFileMode('link')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          pinnedFileMode === 'link' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        🔗 구글 드라이브 링크 등록
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-600 mr-0.5">카드 색상:</span>
                      {PINNED_FILE_COLOR_OPTIONS.map(opt => (
                        <button
                          key={`pf_clr_${opt.key}`}
                          type="button"
                          onClick={() => setPinnedFileColor(opt.key)}
                          className={`px-2 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 transition-all ${
                            pinnedFileColor === opt.key
                              ? 'bg-slate-900 text-white border-slate-900 shadow-2xs scale-[1.03]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotCls}`} />
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {pinnedFileMode === 'file' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="표시 제목 (비우면 파일명으로 자동 등록, 예: 1년 진도표)"
                          value={pinnedFileTitle}
                          onChange={(e) => setPinnedFileTitle(e.target.value)}
                          className="flex-1 min-w-[220px] px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                        />
                        <label className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs">
                          <Upload className="w-3.5 h-3.5" />
                          {pinnedFileBusy ? '업로드 중...' : '파일 선택하여 올리기'}
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.hwp,.ppt,.pptx,image/*"
                            disabled={pinnedFileBusy}
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadPinnedNoticeFile(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <form onSubmit={handleSavePinnedNoticeLink} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="자료 제목 (예: 신규 선생님 업무 매뉴얼)"
                          value={pinnedFileTitle}
                          onChange={(e) => setPinnedFileTitle(e.target.value)}
                          className="sm:col-span-4 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        />
                        <input
                          type="url"
                          required
                          placeholder="https://drive.google.com/..."
                          value={pinnedFileLinkUrl}
                          onChange={(e) => setPinnedFileLinkUrl(e.target.value)}
                          className="sm:col-span-6 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                        />
                        <button type="submit" className="sm:col-span-2 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-extrabold">
                          링크 등록
                        </button>
                      </form>
                    )}
                    <p className="text-[11px] text-slate-400">
                      * PDF·Word·엑셀은 720KB 이하 직접 업로드 가능하며, 용량이 큰 파일은 구글 드라이브 링크로 등록하세요.
                    </p>
                  </div>
                )}

                {pinnedNoticeFiles.length === 0 ? (
                  <div className="bg-white/80 rounded-xl border border-dashed border-indigo-300 py-4 text-center text-xs text-indigo-700/80">
                    등록된 자료가 없습니다. 우측 상단 <strong>[+ 자료 올리기]</strong> 버튼으로 매뉴얼·진도표 등을 올려 주세요.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5 pt-0.5">
                    {pinnedNoticeFiles.map(fileDoc => {
                      const ext = (fileDoc.fileName || '').split('.').pop()?.toLowerCase() || '';
                      const isLink = Boolean(fileDoc.externalUrl);
                      const isPdf = !isLink && (ext === 'pdf' || fileDoc.mimeType === 'application/pdf');
                      const isWord = !isLink && (ext === 'doc' || ext === 'docx');
                      const isExcel = !isLink && (ext === 'xls' || ext === 'xlsx' || ext === 'csv');
                      const isImg = !isLink && (fileDoc.mimeType || '').startsWith('image/');
                      const defaultTypeKey = isLink ? 'violet' : isPdf ? 'rose' : isWord ? 'sky' : isExcel ? 'emerald' : isImg ? 'orange' : 'slate';
                      const badgeText = isLink ? '링크' : isPdf ? 'PDF' : isWord ? 'WORD' : isExcel ? 'EXCEL' : isImg ? '사진' : 'FILE';
                      const activeColorKey = fileDoc.colorKey && PINNED_FILE_COLOR_OPTIONS.some(c => c.key === fileDoc.colorKey && c.key !== 'auto')
                        ? fileDoc.colorKey
                        : defaultTypeKey;
                      const pickedTheme = PINNED_FILE_COLOR_OPTIONS.find(c => c.key === activeColorKey) || PINNED_FILE_COLOR_OPTIONS[1];
                      const style = {
                        text: badgeText,
                        dotCls: pickedTheme.dotCls,
                        badgeCls: pickedTheme.badgeCls,
                        cardCls: pickedTheme.cardCls,
                        dlCls: pickedTheme.dlCls
                      };

                      return (
                        <div
                          key={`pin_file_${fileDoc.id}`}
                          className={`rounded-xl px-3 py-2 flex items-center gap-2 shadow-xs transition-all max-w-full ${style.cardCls}`}
                        >
                          <button
                            type="button"
                            onClick={() => openPinnedNoticeFile(fileDoc)}
                            className="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
                            title={isPdf || isImg ? '클릭하여 바로 보기' : isLink ? '새 탭에서 열기' : '클릭하여 다운로드'}
                          >
                            {isImg && fileDoc.dataUrl ? (
                              <img
                                src={fileDoc.dataUrl}
                                alt={fileDoc.title || fileDoc.fileName}
                                className="w-8 h-8 rounded-lg object-cover border border-orange-300 shrink-0"
                              />
                            ) : (
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-wide shrink-0 shadow-2xs ${style.badgeCls}`}>
                                {style.text}
                              </span>
                            )}
                            <span className="text-xs sm:text-sm font-extrabold group-hover:underline truncate">
                              {fileDoc.title || fileDoc.fileName}
                            </span>
                            {isLink && <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                          </button>
                          {!isLink && (
                            <button
                              type="button"
                              onClick={() => downloadPinnedNoticeFile(fileDoc)}
                              className={`p-1 rounded-lg shrink-0 transition-colors ${style.dlCls}`}
                              title="파일 다운로드"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isDirector && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCyclePinnedFileColor(fileDoc, activeColorKey)}
                                className="p-1 rounded-lg hover:bg-white/75 shrink-0 transition-colors inline-flex items-center justify-center"
                                title="카드 색상 변경 (클릭할 때마다 색상이 바뀝니다)"
                              >
                                <span className={`w-3 h-3 rounded-full border border-white shadow-2xs ${style.dotCls}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePinnedNoticeFile(fileDoc)}
                                className="p-1 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-white/70 shrink-0 transition-colors"
                                title="자료 삭제"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><Megaphone className="w-4 h-4 text-amber-400" /><span className="font-bold text-sm">원장 공지 · 주간 할 일</span><span className="text-[11px] text-amber-300/90 hidden sm:inline">· 더블클릭 확인</span></div>
                  <div className="flex items-center gap-1">
                    {['전체', '이번주', '고정', '새친구'].map(f => (
                      <button key={f} type="button" onClick={() => setNoticeFilter(f)} className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${noticeFilter === f ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div ref={noticeContainerRef} className="p-4 bg-slate-100/80 h-[440px] overflow-y-auto space-y-3.5">
                  {filteredNotices.length === 0 ? (
                    <div className="text-center py-20 text-slate-400 text-xs">등록된 원장 공지사항이 없습니다.</div>
                  ) : (
                    filteredNotices.map((item, idx) => {
                      const prevItem = idx > 0 ? filteredNotices[idx - 1] : null;
                      const showDateDivider = !prevItem || getDateDayKey(prevItem.createdAt) !== getDateDayKey(item.createdAt);
                      const isWeekly = item.category === 'weekly';
                      const isNewFriend = item.category === 'newfriend';
                      const isPinned = item.isPinned;
                      const checkedList = Array.isArray(item.checkedBy) ? item.checkedBy : [];
                      const amIChecked = checkedList.includes(currentUser);
                      return (
                        <React.Fragment key={item.id}>
                          {showDateDivider && renderDateDivider(item.createdAt, 'notice_div')}
                          <div className="flex flex-col items-start">
                            <div className="flex items-center gap-1.5 mb-1 px-1">
                              <span className="text-xs font-extrabold text-slate-800">{item.author || '원장'}</span>
                              {isPinned && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-900">상시 고정</span>}
                              {isWeekly && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">이번주 할일</span>}
                              {isNewFriend && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">새친구</span>}
                              {!isPinned && !isWeekly && !isNewFriend && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">공지</span>}
                            </div>
                            <div className="flex items-end gap-1.5 max-w-full">
                              <div
                                onDoubleClick={() => handleToggleNoticeReadCheck(item)}
                                title="더블클릭하면 🟥 확인 표시가 됩니다"
                                className={`rounded-2xl rounded-tl-xs px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-wrap leading-relaxed border select-none cursor-pointer transition-all ${
                                  isPinned ? 'bg-amber-50 border-amber-300 text-slate-900' : isNewFriend ? 'bg-emerald-50/70 border-emerald-300 text-slate-900' : isWeekly ? 'bg-white border-indigo-200 text-slate-900' : 'bg-white border-slate-200 text-slate-800'
                                }`}
                              >
                                {renderTextWithLinks(item.content)}
                              </div>
                              <div className="flex flex-col items-start gap-0.5 shrink-0 pb-0.5">
                                <span className="text-[10px] text-slate-400">{formatNoticeTime(item.createdAt)}</span>
                                {isDirector && (
                                  <div className="flex items-center gap-0.5">
                                    <button type="button" onClick={() => handleToggleNoticePin(item)} className={`p-1 rounded hover:bg-white ${isPinned ? 'text-amber-600' : 'text-slate-400 hover:text-amber-600'}`}><Pin className="w-3.5 h-3.5" /></button>
                                    <button type="button" onClick={() => handleDeleteNotice(item.id)} className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-white"><Trash2 className="w-3.5 h-3.5" /></button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-wrap mt-1 px-1">
                              {checkedList.map(staffName => {
                                const checkerTheme = getStaffTheme(staffName);
                                return (
                                  <span
                                    key={`${item.id}_chk_${staffName}`}
                                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold border ${checkerTheme.badge}`}
                                  >
                                    🟥 {staffName}
                                  </span>
                                );
                              })}
                              <span className="text-[10px] text-slate-400 ml-0.5">{amIChecked ? '(더블클릭 취소)' : '(더블클릭 확인)'}</span>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                {isDirector ? (
                  <form onSubmit={handleSendNotice} className="p-3 bg-white border-t border-slate-200 space-y-2 mt-auto">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        { k: 'weekly', l: '이번주 할일', a: 'bg-indigo-600 text-white border-indigo-600' },
                        { k: 'pinned', l: '상시 고정', a: 'bg-amber-400 text-slate-900 border-amber-500' },
                        { k: 'normal', l: '일반 공지', a: 'bg-slate-800 text-white border-slate-800' },
                        { k: 'newfriend', l: '새친구', a: 'bg-emerald-600 text-white border-emerald-600' }
                      ].map(b => (
                        <button key={b.k} type="button" onClick={() => setNoticeCategory(b.k)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${noticeCategory === b.k ? b.a : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{b.l}</button>
                      ))}
                    </div>
                    <div className="flex gap-2 items-end">
                      <textarea rows={2} placeholder="원장 공지 입력... (Enter 전송)" value={noticeText} onChange={(e) => setNoticeText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendNotice(e); } }} className="flex-1 p-2 border border-slate-300 rounded-xl text-xs sm:text-sm resize-none focus:outline-none focus:border-indigo-600" />
                      <button type="submit" className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"><Send className="w-3.5 h-3.5" />공지</button>
                    </div>
                  </form>
                ) : (
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 text-center mt-auto">공지를 확인하셨다면 말풍선을 <strong>더블클릭</strong>해 주세요 (🟥 표시됨)</div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-indigo-200 shadow-2xs overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-indigo-600 text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-indigo-200" /><span className="font-bold text-sm">선생님 소통 · 실시간 전달방</span></div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex bg-indigo-700/80 p-0.5 rounded-lg text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setChatVisibilityFilter('전체')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${chatVisibilityFilter === '전체' ? 'bg-white text-indigo-700' : 'text-indigo-100 hover:text-white'}`}
                      >
                        전체
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatVisibilityFilter('비밀')}
                        className={`px-2 py-0.5 rounded-md transition-colors flex items-center gap-0.5 ${chatVisibilityFilter === '비밀' ? 'bg-violet-500 text-white' : 'text-indigo-100 hover:text-white'}`}
                      >
                        <Lock className="w-2.5 h-2.5" />비밀{privateStaffChatCount > 0 ? ` (${privateStaffChatCount})` : ''}
                      </button>
                    </div>
                    <span className="text-[11px] text-indigo-100 hidden sm:inline">더블클릭 확인 · 답글</span>
                  </div>
                </div>

                <div className="px-3 py-2.5 bg-white border-b border-slate-200 space-y-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400 mr-0.5 shrink-0">작성자:</span>
                    <button
                      type="button"
                      onClick={() => setChatAuthorFilter('전체')}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                        chatAuthorFilter === '전체'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      전체
                    </button>
                    {activeStaffNames.map(t => {
                      const active = chatAuthorFilter === t;
                      const cardTheme = getStaffCardTheme(t);
                      const badgeTheme = getStaffTheme(t);
                      return (
                        <button
                          key={`chat_af_${t}`}
                          type="button"
                          onClick={() => setChatAuthorFilter(active ? '전체' : t)}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                            active ? cardTheme.activeBtn : `${badgeTheme.badge} hover:opacity-85`
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="채팅 내용 · 답글 · 학생 이름 검색..."
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
                      />
                      {chatSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setChatSearchQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          title="검색어 지우기"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {(chatAuthorFilter !== '전체' || chatSearchQuery.trim() || chatVisibilityFilter === '비밀') && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] font-extrabold text-indigo-700 whitespace-nowrap">
                          {displayedStaffChats.length}건
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setChatAuthorFilter('전체');
                            setChatSearchQuery('');
                            setChatVisibilityFilter('전체');
                          }}
                          className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-600 whitespace-nowrap"
                        >
                          초기화
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div ref={staffChatContainerRef} className="p-4 bg-[#e9eef5] h-[440px] overflow-y-auto space-y-3.5">
                  {displayedStaffChats.length === 0 ? (
                    <div className="text-center py-20 text-slate-500 text-xs">
                      {chatSearchQuery.trim()
                        ? `'${chatSearchQuery.trim()}' 검색 결과가 없습니다.`
                        : chatAuthorFilter !== '전체'
                        ? `${chatAuthorFilter} 선생님이 작성한 메시지가 없습니다.`
                        : chatVisibilityFilter === '비밀'
                        ? '아직 주고받은 비밀 메시지가 없습니다. 아래에서 비밀 대상을 선택해 메시지를 보내보세요.'
                        : '새 교재 배정, 교재 완료, 학생 결석 등 전달할 내용을 자유롭게 적어주세요.'}
                    </div>
                  ) : (
                    displayedStaffChats.map((msg, idx) => {
                      const prevMsg = idx > 0 ? displayedStaffChats[idx - 1] : null;
                      const showDateDivider = !prevMsg || getDateDayKey(prevMsg.createdAt) !== getDateDayKey(msg.createdAt);
                      const isMine = msg.author === currentUser;
                      const isSecret = Boolean((msg.recipient || '').trim() && msg.recipient !== '전체');
                      const authorTheme = getStaffTheme(msg.author);
                      const checkedList = Array.isArray(msg.checkedBy) ? msg.checkedBy : [];
                      const amIChecked = checkedList.includes(currentUser);
                      const replies = msg.replies || [];
                      const isReplyBoxOpen = openReplyId === msg.id;
                      const tagStyle = msg.tag === '새교재' ? 'bg-orange-500 text-white' : msg.tag === '교재완료' ? 'bg-emerald-600 text-white' : msg.tag === '결석' ? 'bg-rose-600 text-white' : 'bg-slate-600 text-white';
                      const secretPartner = msg.author === '원장' ? msg.recipient : msg.author;
                      return (
                        <React.Fragment key={msg.id}>
                          {showDateDivider && renderDateDivider(msg.createdAt, 'chat_div')}
                          <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setChatAuthorFilter(chatAuthorFilter === msg.author ? '전체' : msg.author)}
                                title={chatAuthorFilter === msg.author ? '전체 메시지 보기' : `${msg.author} 글만 모아보기`}
                                className="text-xs font-extrabold text-slate-800 hover:text-indigo-700 hover:underline cursor-pointer"
                              >
                                {msg.author}
                              </button>
                              {isSecret && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-violet-600 text-white shadow-2xs">
                                  <Lock className="w-2.5 h-2.5" />
                                  {isDirector ? `${secretPartner} 비밀` : '원장님과 비밀'}
                                </span>
                              )}
                              {msg.tag && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tagStyle}`}>{msg.tag}</span>}
                            </div>
                            <div className={`flex items-end gap-1.5 max-w-[92%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                              <div
                                onDoubleClick={() => handleToggleStaffChatReadCheck(msg)}
                                title="더블클릭하면 🟥 확인 표시가 됩니다"
                                className={`rounded-2xl ${isMine ? 'rounded-tr-xs' : 'rounded-tl-xs'} px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-wrap leading-relaxed border select-none cursor-pointer transition-all space-y-2 ${
                                  isSecret
                                    ? 'bg-violet-50 text-slate-900 border-violet-400 ring-1 ring-violet-300/70'
                                    : authorTheme.bubble
                                }`}
                              >
                                {msg.content && <div>{renderTextWithLinks(msg.content)}</div>}
                                {msg.attachment && (() => {
                                  const att = msg.attachment;
                                  if (att.isImage && att.previewDataUrl) {
                                    return (
                                      <div className="space-y-1">
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handleOpenChatAttachment(att, false); }}
                                          onDoubleClick={(e) => e.stopPropagation()}
                                          className="block rounded-xl overflow-hidden border border-black/15 bg-white shadow-2xs hover:opacity-95 transition-opacity cursor-zoom-in"
                                          title="클릭하여 사진 크게 보기"
                                        >
                                          <img
                                            src={att.previewDataUrl}
                                            alt={att.fileName || '첨부 사진'}
                                            className="max-h-52 max-w-[260px] object-contain bg-slate-50"
                                          />
                                        </button>
                                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-600 px-0.5">
                                          <span className="truncate max-w-[180px]">{att.fileName}</span>
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleOpenChatAttachment(att, true); }}
                                            onDoubleClick={(e) => e.stopPropagation()}
                                            className="font-bold text-indigo-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
                                          >
                                            <Download className="w-3 h-3" />저장
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  }
                                  const ext = (att.fileName || '').split('.').pop()?.toLowerCase() || '';
                                  const isPdf = ext === 'pdf' || att.mimeType === 'application/pdf';
                                  const isWord = ext === 'doc' || ext === 'docx';
                                  const isExcel = ext === 'xls' || ext === 'xlsx' || ext === 'csv';
                                  const fBadge = isPdf
                                    ? { t: 'PDF', b: 'bg-rose-600 text-white', c: 'bg-rose-50 border-rose-300 text-rose-950' }
                                    : isWord
                                    ? { t: 'WORD', b: 'bg-sky-600 text-white', c: 'bg-sky-50 border-sky-300 text-sky-950' }
                                    : isExcel
                                    ? { t: 'EXCEL', b: 'bg-emerald-600 text-white', c: 'bg-emerald-50 border-emerald-300 text-emerald-950' }
                                    : { t: 'FILE', b: 'bg-indigo-600 text-white', c: 'bg-indigo-50 border-indigo-300 text-indigo-950' };
                                  return (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      onDoubleClick={(e) => e.stopPropagation()}
                                      className={`rounded-xl border px-2.5 py-2 flex items-center gap-2 shadow-2xs ${fBadge.c}`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleOpenChatAttachment(att, false)}
                                        className="flex items-center gap-1.5 min-w-0 text-left group cursor-pointer"
                                        title={isPdf ? '클릭하여 PDF 보기' : '클릭하여 다운로드'}
                                      >
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 ${fBadge.b}`}>
                                          {fBadge.t}
                                        </span>
                                        <span className="text-xs font-extrabold group-hover:underline truncate max-w-[180px]">
                                          {att.fileName}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenChatAttachment(att, true)}
                                        className="p-1 rounded-md hover:bg-black/10 shrink-0"
                                        title="파일 다운로드"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  );
                                })()}
                              </div>
                              <div className={`flex flex-col gap-0.5 shrink-0 pb-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
                                <span className="text-[10px] text-slate-500">{formatNoticeTime(msg.createdAt)}</span>
                                {(isDirector || isMine) && <button type="button" onClick={() => handleDeleteStaffChat(msg)} className="p-0.5 rounded text-slate-400 hover:text-red-500"><Trash2 className="w-3 h-3" /></button>}
                              </div>
                            </div>
                            <div className={`flex items-center gap-1.5 flex-wrap mt-1.5 px-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                              {checkedList.map(staffName => {
                                const checkerTheme = getStaffTheme(staffName);
                                return (
                                  <span
                                    key={`${msg.id}_chk_${staffName}`}
                                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold border shadow-2xs ${checkerTheme.badge}`}
                                  >
                                    🟥 {staffName}
                                  </span>
                                );
                              })}
                              <button type="button" onClick={() => setOpenReplyId(isReplyBoxOpen ? null : msg.id)} className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border flex items-center gap-1 ${isReplyBoxOpen ? 'bg-slate-800 text-white border-slate-800' : 'bg-white/90 text-slate-600 border-slate-200 hover:bg-white'}`}>
                                <CornerDownRight className="w-3 h-3" />{replies.length > 0 ? `답글 (${replies.length})` : '답글'}
                              </button>
                              <span className="text-[10px] text-slate-500">{amIChecked ? '(더블클릭 취소)' : '(더블클릭 확인)'}</span>
                            </div>
                            {replies.length > 0 && (
                              <div className={`mt-1.5 space-y-1 max-w-[88%] ${isMine ? 'pr-1' : 'pl-2'}`}>
                                {replies.map(rep => (
                                  <div key={rep.id} className="bg-white/95 border border-slate-200 rounded-xl px-3 py-1.5 text-xs flex items-start justify-between gap-2 shadow-2xs">
                                    <div className="flex items-start gap-1.5 min-w-0">
                                      <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                      <div className="min-w-0">
                                        <span className="font-extrabold text-indigo-700 mr-1.5">{rep.author}:</span>
                                        <span className="text-slate-800 break-words whitespace-pre-wrap">{renderTextWithLinks(rep.content)}</span>
                                        <span className="text-[10px] text-slate-400 ml-1.5">{formatNoticeTime(rep.createdAt)}</span>
                                      </div>
                                    </div>
                                    {(isDirector || rep.author === currentUser) && <button type="button" onClick={() => handleDeleteChatReply(msg, rep)} className="text-slate-400 hover:text-red-500 shrink-0 p-0.5"><X className="w-3 h-3" /></button>}
                                  </div>
                                ))}
                              </div>
                            )}
                            {isReplyBoxOpen && (
                              <form onSubmit={(e) => handleSendChatReply(e, msg)} className="mt-1.5 flex items-center gap-1.5 w-full max-w-[90%] bg-white p-1.5 rounded-xl border border-indigo-300 shadow-xs">
                                <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 ml-1 shrink-0" />
                                <input type="text" placeholder={`${currentUser} 이름으로 답글 입력...`} value={replyInputs[msg.id] || ''} onChange={(e) => setReplyInputs(prev => ({ ...prev, [msg.id]: e.target.value }))} className="flex-1 text-xs px-2 py-1 focus:outline-none" autoFocus />
                                <button type="submit" className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold shrink-0">등록</button>
                              </form>
                            )}
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSendStaffChat} className={`p-3 border-t space-y-2 mt-auto transition-colors ${chatRecipient !== '전체' ? 'bg-violet-50/70 border-violet-200' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400 mr-0.5">공개:</span>
                    <button
                      type="button"
                      onClick={() => setChatRecipient('전체')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${chatRecipient === '전체' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                    >
                      전체
                    </button>
                    {isDirector ? (
                      activeStaffNames.filter(t => t !== '원장').map(t => (
                        <button
                          key={`chat_rcpt_${t}`}
                          type="button"
                          onClick={() => setChatRecipient(t)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${chatRecipient === t ? 'bg-violet-600 text-white border-violet-600 shadow-2xs' : 'bg-white text-violet-700 border-violet-200 hover:bg-violet-50'}`}
                        >
                          <Lock className="w-2.5 h-2.5" />{t}
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        onClick={() => setChatRecipient('원장')}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${chatRecipient === '원장' ? 'bg-violet-600 text-white border-violet-600 shadow-2xs' : 'bg-white text-violet-700 border-violet-200 hover:bg-violet-50'}`}
                      >
                        <Lock className="w-2.5 h-2.5" />원장님만 (비밀)
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 mr-0.5">말머리:</span>
                      {[{ label: '전달', active: 'bg-slate-800 text-white border-slate-800' }, { label: '새교재', active: 'bg-orange-500 text-white border-orange-500' }, { label: '교재완료', active: 'bg-emerald-600 text-white border-emerald-600' }, { label: '결석', active: 'bg-rose-600 text-white border-rose-600' }].map(t => (
                        <button key={t.label} type="button" onClick={() => setChatTag(t.label)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${chatTag === t.label ? t.active : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{t.label}</button>
                      ))}
                    </div>
                    <label className="px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 cursor-pointer inline-flex items-center gap-1 transition-colors">
                      <Paperclip className="w-3 h-3" />
                      {chatAttachBusy ? '준비중...' : '사진·파일 첨부'}
                      <input
                        type="file"
                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.hwp,.ppt,.pptx"
                        disabled={chatAttachBusy}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) prepareChatAttachmentFile(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {chatAttachment && (
                    <div className="flex items-center justify-between gap-2 bg-indigo-50/80 border border-indigo-200 rounded-xl p-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {chatAttachment.isImage ? (
                          <img
                            src={chatAttachment.dataUrl}
                            alt={chatAttachment.fileName}
                            className="w-12 h-12 rounded-lg object-cover border border-indigo-200 bg-white shrink-0"
                          />
                        ) : (
                          <span className="px-2 py-1 rounded-md bg-indigo-600 text-white text-[10px] font-black shrink-0">FILE</span>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 truncate">{chatAttachment.fileName}</div>
                          <div className="text-[10px] text-indigo-700 font-semibold">
                            {chatAttachment.isImage ? '그림 미리보기 준비됨 · 전송을 누르세요' : '파일 첨부 준비됨 · 전송을 누르세요'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setChatAttachment(null)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white shrink-0"
                        title="첨부 취소"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex gap-2 items-end">
                    <textarea
                      rows={2}
                      placeholder={
                        chatRecipient !== '전체'
                          ? `🔒 ${chatRecipient === '원장' ? '원장님' : `${chatRecipient}님`}에게만 보이는 비밀 메시지... (사진 붙여넣기 Ctrl+V 가능)`
                          : `${currentUser} 이름으로 전달할 내용 입력... (사진 붙여넣기 Ctrl+V 가능 · Enter 전송)`
                      }
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      onPaste={(e) => {
                        const items = e.clipboardData?.items;
                        if (!items) return;
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type && items[i].type.startsWith('image/')) {
                            const f = items[i].getAsFile();
                            if (f) {
                              e.preventDefault();
                              prepareChatAttachmentFile(f);
                              break;
                            }
                          }
                        }
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendStaffChat(e); } }}
                      className={`flex-1 p-2 border rounded-xl text-xs sm:text-sm resize-none focus:outline-none bg-white ${
                        chatRecipient !== '전체' ? 'border-violet-400 focus:border-violet-600' : 'border-slate-300 focus:border-indigo-600'
                      }`}
                    />
                    <button
                      type="submit"
                      className={`px-3.5 py-2.5 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 ${
                        chatRecipient !== '전체' ? 'bg-violet-600 hover:bg-violet-700' : 'bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      {chatRecipient !== '전체' ? <><Lock className="w-3.5 h-3.5" />비밀 전송</> : <><Send className="w-3.5 h-3.5" />전송</>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {isDirector && activeTab === 'academy_cal' && calViewMode === 'director' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-violet-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3.5 bg-violet-50/80 border-b border-violet-200/80 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex bg-white p-0.5 rounded-xl border border-violet-200 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => {
                        setAcadCalMonth(dirCalMonth);
                        setCalViewMode('academy');
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-slate-600 hover:text-sky-700 hover:bg-sky-50 inline-flex items-center gap-1 transition-colors"
                    >
                      <Calendar className="w-3.5 h-3.5" />학원 달력
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalViewMode('director')}
                      className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-violet-600 text-white shadow-2xs inline-flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" />원장 달력
                    </button>
                  </div>
                  <span className="font-extrabold text-slate-900 text-base sm:text-lg">
                    {directorCalendarData.year}년 {directorCalendarData.month}월 원장 일정 달력
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftDirCalMonth(-1)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      ◀ 이전달
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirCalMonth(getCurrentMonthStr())}
                      className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                    >
                      오늘
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftDirCalMonth(1)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      다음달 ▶
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />인쇄
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewDirEventModal(getTodayStr())}
                    className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-2xs"
                  >
                    <Plus className="w-4 h-4" />일정 추가
                  </button>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDirCalCategoryFilter('all')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                      dirCalCategoryFilter === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    전체 ({directorCalendarData.monthAllEvents.length})
                  </button>
                  {DIRECTOR_EVENT_CATEGORIES.map((cat) => {
                    const active = dirCalCategoryFilter === cat.key;
                    const cnt = directorCalendarData.categoryCounts[cat.key] || 0;
                    return (
                      <button
                        key={`dcal_f_${cat.key}`}
                        type="button"
                        onClick={() => setDirCalCategoryFilter(active ? 'all' : cat.key)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                          active ? cat.activeBtn : cat.idleBtn
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : cat.dot}`}></span>
                        {cat.label} ({cnt})
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setDirCalCategoryFilter(dirCalCategoryFilter === 'birthday' ? 'all' : 'birthday')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 transition-colors ${
                      dirCalCategoryFilter === 'birthday'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-2xs'
                        : 'bg-pink-50 text-pink-800 border-pink-200 hover:bg-pink-100'
                    }`}
                  >
                    🎂 학생 생일 ({directorCalendarData.monthBirthdays.length})
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">날짜 칸 클릭: 새 일정 추가 · 일정 클릭: 수정/삭제</span>
              </div>

              {(directorCalendarData.todayItems.length > 0 || todayBirthdayStudents.length > 0) && (
                <div className="px-4 py-2 bg-amber-50/90 border-b border-amber-200 flex items-center gap-2 flex-wrap text-xs print:hidden">
                  <span className="font-extrabold text-amber-900 shrink-0">
                    📌 오늘({directorCalendarData.todayKey.slice(5).replace('-', '/')}) 일정:
                  </span>
                  {todayBirthdayStudents.map((stu) => (
                    <button
                      key={`dcal_today_bday_${stu.key}`}
                      type="button"
                      onClick={() => setShowBirthdayPopup(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold bg-pink-100 text-pink-900 border-pink-300 hover:bg-pink-200/80"
                    >
                      🎂 {formatBirthdayLabel(stu)}
                    </button>
                  ))}
                  {directorCalendarData.todayItems.map((ev) => {
                    const cat = getDirectorCategory(ev.category);
                    return (
                      <button
                        key={`dcal_today_${ev.id}`}
                        type="button"
                        onClick={() => openEditDirEventModal(ev)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold hover:opacity-85 ${cat.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}></span>
                        {ev.timeText ? `${ev.timeText} ` : ''}{ev.title}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                  <div className="hidden print:flex items-center justify-between px-4 py-3 border-b border-slate-300">
                    <h2 className="text-xl font-black text-slate-900">
                      {directorCalendarData.year}년 {directorCalendarData.month}월 원장 일정 달력
                    </h2>
                    <div className="flex items-center gap-2 text-xs">
                      {DIRECTOR_EVENT_CATEGORIES.map(c => (
                        <span key={`pr_${c.key}`} className={`px-2 py-0.5 rounded border font-bold ${c.badge}`}>{c.label}</span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-extrabold">
                    {DAY_KO_NAMES.map((dName, idx) => (
                      <div
                        key={`dcal_h_${dName}`}
                        className={`py-2 ${idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-indigo-600' : 'text-slate-700'}`}
                      >
                        {dName}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-white">
                    {directorCalendarData.cells.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`dcal_empty_${idx}`} className="min-h-[108px] bg-slate-50/60" />;
                      }
                      const isToday = cell.dateKey === directorCalendarData.todayKey;
                      const dow = idx % 7;
                      const holidayName = getKoreanHoliday(cell.dateKey);
                      const isRedDay = dow === 0 || Boolean(holidayName);
                      return (
                        <div
                          key={`dcal_cell_${cell.dateKey}`}
                          onClick={() => openNewDirEventModal(cell.dateKey)}
                          className={`min-h-[108px] p-1.5 flex flex-col gap-1 cursor-pointer group transition-colors ${
                            isToday
                              ? 'bg-amber-50/75 ring-2 ring-inset ring-amber-400'
                              : holidayName
                              ? 'bg-rose-50/45 hover:bg-rose-50/80'
                              : 'hover:bg-violet-50/35'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 px-0.5">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className={`text-xs font-extrabold shrink-0 ${
                                  isToday
                                    ? 'px-1.5 py-0.5 rounded-full bg-amber-500 text-white'
                                    : isRedDay
                                    ? 'text-rose-600'
                                    : dow === 6
                                    ? 'text-indigo-600'
                                    : 'text-slate-700'
                                }`}
                              >
                                {cell.day}
                              </span>
                              {holidayName && (
                                <span className="text-[10px] font-extrabold text-rose-600 truncate" title={holidayName}>
                                  {holidayName}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-bold text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 print:hidden">
                              + 추가
                            </span>
                          </div>

                          <div className="space-y-1">
                            {(cell.birthdays || []).map((b) => (
                              <button
                                key={`dcal_bday_${b.stu.key}_${cell.dateKey}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  showToast(`🎂 ${b.label}${b.stu.assignedTeacher ? ` · 담당: ${b.stu.assignedTeacher}` : ''}${b.stu.birthDate ? ` (${b.stu.birthDate})` : ''}`);
                                }}
                                title={`${b.label}${b.stu.assignedTeacher ? ` · 담당: ${b.stu.assignedTeacher}` : ''}`}
                                className="w-full text-left px-1.5 py-1 rounded-md text-[11px] font-extrabold border leading-tight transition-all truncate bg-pink-100 text-pink-900 border-pink-300 hover:bg-pink-200/80 shadow-2xs"
                              >
                                🎂 {b.label}
                              </button>
                            ))}
                            {cell.items.map((ev) => {
                              const cat = getDirectorCategory(ev.category);
                              const isMultiDay = ev.endDate && ev.endDate > ev.startDate;
                              return (
                                <button
                                  key={`dcal_ev_${ev.id}_${cell.dateKey}`}
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); openEditDirEventModal(ev); }}
                                  title={`[${cat.label}] ${ev.title}${ev.timeText ? ` (${ev.timeText})` : ''}${isMultiDay ? ` · ${ev.startDate.slice(5)}~${ev.endDate.slice(5)}` : ''}${ev.memo ? `\n${ev.memo}` : ''}`}
                                  className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-bold border leading-tight transition-all truncate hover:opacity-85 shadow-2xs ${cat.badge}`}
                                >
                                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle ${cat.dot}`}></span>
                                  {ev.timeText && <span className="opacity-85 mr-1">{ev.timeText}</span>}
                                  <span className="font-extrabold">{ev.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 print:hidden">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-violet-600" />
                  {directorCalendarData.month}월 등록된 일정 ({directorCalendarData.filteredMonthEvents.length}건)
                </h3>
                <span className="text-[11px] text-slate-400">항목을 클릭하면 상세 메모 확인·수정 가능</span>
              </div>

              {directorCalendarData.filteredMonthEvents.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                  이번 달 등록된 일정이 없습니다. 달력 날짜를 클릭하거나 상단 [+ 일정 추가] 버튼으로 추가해 보세요.
                </div>
              ) : (
                <div className="space-y-2">
                  {directorCalendarData.filteredMonthEvents.map((ev) => {
                    const cat = getDirectorCategory(ev.category);
                    const isMultiDay = ev.endDate && ev.endDate > ev.startDate;
                    const dateLabel = isMultiDay
                      ? `${ev.startDate.slice(5)} ~ ${ev.endDate.slice(5)}`
                      : ev.startDate.slice(5);
                    return (
                      <div
                        key={`dcal_list_${ev.id}`}
                        onClick={() => openEditDirEventModal(ev)}
                        className="p-3 rounded-xl border border-slate-200 hover:border-violet-300 bg-slate-50/50 hover:bg-violet-50/25 cursor-pointer transition-all flex flex-wrap items-start justify-between gap-2"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {dateLabel}
                            </span>
                            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${cat.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}></span>
                              {cat.label}
                            </span>
                            {ev.timeText && (
                              <span className="text-xs font-bold text-indigo-700">{ev.timeText}</span>
                            )}
                            <span className="font-extrabold text-sm text-slate-900">{ev.title}</span>
                          </div>
                          {ev.memo && (
                            <p className="text-xs text-slate-600 whitespace-pre-wrap pl-1">{ev.memo}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); openEditDirEventModal(ev); }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600"
                            title="수정"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteDirEvent(ev.id); }}
                            className="p-1.5 text-slate-400 hover:text-red-500"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'academy_cal' && (!isDirector || calViewMode !== 'director') && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-sky-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3.5 bg-sky-50/80 border-b border-sky-200/80 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex items-center gap-2 flex-wrap">
                  {isDirector ? (
                    <div className="inline-flex bg-white p-0.5 rounded-xl border border-sky-200 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setCalViewMode('academy')}
                        className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-sky-600 text-white shadow-2xs inline-flex items-center gap-1"
                      >
                        <Calendar className="w-3.5 h-3.5" />학원 달력
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDirCalMonth(acadCalMonth);
                          setCalViewMode('director');
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-slate-600 hover:text-violet-700 hover:bg-violet-50 inline-flex items-center gap-1 transition-colors"
                      >
                        <Lock className="w-3 h-3" />원장 달력
                      </button>
                    </div>
                  ) : (
                    <Calendar className="w-5 h-5 text-sky-600" />
                  )}
                  <span className="font-extrabold text-slate-900 text-base sm:text-lg">
                    {academyCalendarData.year}년 {academyCalendarData.month}월 학원 달력
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftAcadCalMonth(-1)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      ◀ 이전달
                    </button>
                    <button
                      type="button"
                      onClick={() => setAcadCalMonth(getCurrentMonthStr())}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                    >
                      오늘
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftAcadCalMonth(1)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      다음달 ▶
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />인쇄
                  </button>
                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => {
                        setDirCalMonth(acadCalMonth);
                        setCalViewMode('director');
                      }}
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-2xs"
                    >
                      <Lock className="w-3 h-3" />원장 달력으로 전환
                    </button>
                  )}
                </div>
              </div>

              <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setAcadCalCategoryFilter('all')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                      acadCalCategoryFilter === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    전체 ({academyCalendarData.monthAllEvents.length})
                  </button>
                  {ACADEMY_PUBLIC_CATEGORIES.map((cat) => {
                    const active = acadCalCategoryFilter === cat.key;
                    const cnt = academyCalendarData.categoryCounts[cat.key] || 0;
                    return (
                      <button
                        key={`acal_f_${cat.key}`}
                        type="button"
                        onClick={() => setAcadCalCategoryFilter(active ? 'all' : cat.key)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                          active ? cat.activeBtn : cat.idleBtn
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : cat.dot}`}></span>
                        {cat.label} ({cnt})
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setAcadCalCategoryFilter(acadCalCategoryFilter === 'birthday' ? 'all' : 'birthday')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 transition-colors ${
                      acadCalCategoryFilter === 'birthday'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-2xs'
                        : 'bg-pink-50 text-pink-800 border-pink-200 hover:bg-pink-100'
                    }`}
                  >
                    🎂 학생 생일 ({academyCalendarData.monthBirthdays.length})
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">일정을 클릭하면 상세 내용을 확인할 수 있습니다</span>
              </div>

              {(academyCalendarData.todayItems.length > 0 || todayBirthdayStudents.length > 0) && (
                <div className="px-4 py-2 bg-amber-50/90 border-b border-amber-200 flex items-center gap-2 flex-wrap text-xs print:hidden">
                  <span className="font-extrabold text-amber-900 shrink-0">
                    📌 오늘({academyCalendarData.todayKey.slice(5).replace('-', '/')}) 학원 일정:
                  </span>
                  {todayBirthdayStudents.map((stu) => (
                    <button
                      key={`acal_today_bday_${stu.key}`}
                      type="button"
                      onClick={() => setShowBirthdayPopup(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold bg-pink-100 text-pink-900 border-pink-300 hover:bg-pink-200/80"
                    >
                      🎂 {formatBirthdayLabel(stu)}
                    </button>
                  ))}
                  {academyCalendarData.todayItems.map((ev) => {
                    const cat = getDirectorCategory(ev.category);
                    return (
                      <button
                        key={`acal_today_${ev.id}`}
                        type="button"
                        onClick={() => isDirector ? openEditDirEventModal(ev) : setSelectedPublicEvent(ev)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold hover:opacity-85 ${cat.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}></span>
                        {ev.timeText ? `${ev.timeText} ` : ''}{ev.title}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                  <div className="hidden print:flex items-center justify-between px-4 py-3 border-b border-slate-300">
                    <h2 className="text-xl font-black text-slate-900">
                      {academyCalendarData.year}년 {academyCalendarData.month}월 학원 달력
                    </h2>
                    <div className="flex items-center gap-2 text-xs">
                      {ACADEMY_PUBLIC_CATEGORIES.map(c => (
                        <span key={`apr_${c.key}`} className={`px-2 py-0.5 rounded border font-bold ${c.badge}`}>{c.label}</span>
                      ))}
                      <span className="px-2 py-0.5 rounded border font-bold bg-pink-100 text-pink-900 border-pink-300">학생 생일</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-extrabold">
                    {DAY_KO_NAMES.map((dName, idx) => (
                      <div
                        key={`acal_h_${dName}`}
                        className={`py-2 ${idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-indigo-600' : 'text-slate-700'}`}
                      >
                        {dName}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-white">
                    {academyCalendarData.cells.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`acal_empty_${idx}`} className="min-h-[108px] bg-slate-50/60" />;
                      }
                      const isToday = cell.dateKey === academyCalendarData.todayKey;
                      const dow = idx % 7;
                      const holidayName = getKoreanHoliday(cell.dateKey);
                      const isRedDay = dow === 0 || Boolean(holidayName);
                      return (
                        <div
                          key={`acal_cell_${cell.dateKey}`}
                          className={`min-h-[108px] p-1.5 flex flex-col gap-1 transition-colors ${
                            isToday
                              ? 'bg-amber-50/75 ring-2 ring-inset ring-amber-400'
                              : holidayName
                              ? 'bg-rose-50/45'
                              : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 px-0.5">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className={`text-xs font-extrabold shrink-0 ${
                                  isToday
                                    ? 'px-1.5 py-0.5 rounded-full bg-amber-500 text-white'
                                    : isRedDay
                                    ? 'text-rose-600'
                                    : dow === 6
                                    ? 'text-indigo-600'
                                    : 'text-slate-700'
                                }`}
                              >
                                {cell.day}
                              </span>
                              {holidayName && (
                                <span className="text-[10px] font-extrabold text-rose-600 truncate" title={holidayName}>
                                  {holidayName}
                                </span>
                              )}
                            </div>
                            {isToday && (
                              <span className="text-[10px] font-extrabold text-amber-800 shrink-0">TODAY</span>
                            )}
                          </div>

                          <div className="space-y-1">
                            {(cell.birthdays || []).map((b) => (
                              <button
                                key={`acal_bday_${b.stu.key}_${cell.dateKey}`}
                                type="button"
                                onClick={() => showToast(`🎂 ${b.label}${b.stu.assignedTeacher ? ` · 담당: ${b.stu.assignedTeacher}` : ''}`)}
                                title={`${b.label}${b.stu.assignedTeacher ? ` · 담당: ${b.stu.assignedTeacher}` : ''}`}
                                className="w-full text-left px-1.5 py-1 rounded-md text-[11px] font-extrabold border leading-tight transition-all truncate bg-pink-100 text-pink-900 border-pink-300 hover:bg-pink-200/80 shadow-2xs"
                              >
                                🎂 {b.label}
                              </button>
                            ))}
                            {cell.items.map((ev) => {
                              const cat = getDirectorCategory(ev.category);
                              const isMultiDay = ev.endDate && ev.endDate > ev.startDate;
                              return (
                                <button
                                  key={`acal_ev_${ev.id}_${cell.dateKey}`}
                                  type="button"
                                  onClick={() => isDirector ? openEditDirEventModal(ev) : setSelectedPublicEvent(ev)}
                                  title={`[${cat.label}] ${ev.title}${ev.timeText ? ` (${ev.timeText})` : ''}${isMultiDay ? ` · ${ev.startDate.slice(5)}~${ev.endDate.slice(5)}` : ''}${ev.memo ? `\n${ev.memo}` : ''}`}
                                  className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-bold border leading-tight transition-all truncate hover:opacity-85 shadow-2xs ${cat.badge}`}
                                >
                                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle ${cat.dot}`}></span>
                                  {ev.timeText && <span className="opacity-85 mr-1">{ev.timeText}</span>}
                                  <span className="font-extrabold">{ev.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 print:hidden">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  {academyCalendarData.month}월 학원 주요 일정 ({academyCalendarData.filteredMonthEvents.length}건)
                </h3>
                <span className="text-[11px] text-slate-400">원장 달력에 등록된 공유 일정이 자동 표시됩니다</span>
              </div>

              {academyCalendarData.filteredMonthEvents.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                  이번 달 등록된 학원 일정이 없습니다.
                </div>
              ) : (
                <div className="space-y-2">
                  {academyCalendarData.filteredMonthEvents.map((ev) => {
                    const cat = getDirectorCategory(ev.category);
                    const isMultiDay = ev.endDate && ev.endDate > ev.startDate;
                    const dateLabel = isMultiDay
                      ? `${ev.startDate.slice(5)} ~ ${ev.endDate.slice(5)}`
                      : ev.startDate.slice(5);
                    return (
                      <div
                        key={`acal_list_${ev.id}`}
                        onClick={() => isDirector ? openEditDirEventModal(ev) : setSelectedPublicEvent(ev)}
                        className="p-3 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/50 hover:bg-sky-50/30 cursor-pointer transition-all space-y-1"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                            {dateLabel}
                          </span>
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${cat.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}></span>
                            {cat.label}
                          </span>
                          {ev.timeText && (
                            <span className="text-xs font-bold text-indigo-700">{ev.timeText}</span>
                          )}
                          <span className="font-extrabold text-sm text-slate-900">{ev.title}</span>
                        </div>
                        {ev.memo && (
                          <p className="text-xs text-slate-600 whitespace-pre-wrap pl-1">{ev.memo}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'timetable' && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border shadow-2xs space-y-3 print:hidden transition-colors ${isDraftTimetableActive ? 'bg-violet-50/70 border-violet-300' : activeCustomTtSet ? 'bg-teal-50/60 border-teal-300' : 'bg-white border-slate-200'}`}>
              {/* 시간표 종류 선택 바 (정규 / 방학·특강 특정 시간표 / 비밀 예비 시간표) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold text-slate-500 mr-1">📅 시간표 종류:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTtIsDraftMode(false);
                      setSelectedCustomTtSetId(null);
                      setShowAddProspectiveTt(false);
                      setIsRenamingProspectiveTt(false);
                      setIsRenamingCustomTt(false);
                      if (!activeStaffNames.includes(ttTeacher)) setTtTeacher('원장');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                      !isDraftTimetableActive && !activeCustomTtSet
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    정규 시간표
                  </button>
                  {customTimetableSets.map(ttSet => {
                    const isSelected = !isDraftTimetableActive && activeCustomTtSet?.id === ttSet.id;
                    return (
                      <button
                        key={`custom_tt_${ttSet.id}`}
                        type="button"
                        onClick={() => {
                          setTtIsDraftMode(false);
                          setSelectedCustomTtSetId(ttSet.id);
                          setShowAddProspectiveTt(false);
                          setIsRenamingProspectiveTt(false);
                          setIsRenamingCustomTt(false);
                          if (!activeStaffNames.includes(ttTeacher)) setTtTeacher('원장');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all inline-flex items-center gap-1 ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                        }`}
                      >
                        <CalendarDays className="w-3.5 h-3.5" />
                        {ttSet.name}
                      </button>
                    );
                  })}
                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddCustomTtSet(!showAddCustomTtSet);
                        setNewCustomTtName('');
                        setNewCustomTtCopyRegular(false);
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold border border-dashed border-teal-400 bg-white hover:bg-teal-50 text-teal-700 inline-flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />방학·특강 시간표 추가
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextMode = !ttIsDraftMode;
                        setTtIsDraftMode(nextMode);
                        setShowAddProspectiveTt(false);
                        setIsRenamingProspectiveTt(false);
                        setIsRenamingCustomTt(false);
                        if (!nextMode && !activeStaffNames.includes(ttTeacher)) {
                          setTtTeacher('원장');
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 transition-all ${
                        isDraftTimetableActive
                          ? 'bg-violet-600 hover:bg-violet-700 text-white border-violet-700 shadow-xs'
                          : 'bg-violet-50 hover:bg-violet-100 text-violet-700 border-violet-300'
                      }`}
                      title="원장님만 볼 수 있는 예비 시간표 전환"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {isDraftTimetableActive ? '예비 시간표 보는 중 (돌아가기)' : '비밀 예비 시간표'}
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" checked={ttShowSat} onChange={(e) => setTtShowSat(e.target.checked)} className="rounded accent-indigo-600" />토요일(SAT) 표시
                  </label>
                  <button type="button" onClick={() => window.print()} className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1">
                    <Printer className="w-3.5 h-3.5" />인쇄
                  </button>
                </div>
              </div>

              {/* 새 방학·특강 특정 시간표 추가 폼 */}
              {isDirector && showAddCustomTtSet && (
                <form onSubmit={handleCreateCustomTimetableSet} className="p-3 rounded-xl bg-white border-2 border-teal-300 space-y-2.5 shadow-2xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-teal-900 flex items-center gap-1 shrink-0">
                      <CalendarDays className="w-4 h-4 text-teal-600" />새 특정 시간표 이름:
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="예: 2027 겨울방학 시간표, 여름방학 특강, 시험대비 시간표"
                      value={newCustomTtName}
                      onChange={(e) => setNewCustomTtName(e.target.value)}
                      className="flex-1 min-w-[220px] px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold focus:outline-none focus:border-teal-500"
                      autoFocus
                    />
                    <button type="submit" className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-extrabold">
                      시간표 만들기
                    </button>
                    <button type="button" onClick={() => setShowAddCustomTtSet(false)} className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold">
                      취소
                    </button>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCustomTtCopyRegular}
                      onChange={(e) => setNewCustomTtCopyRegular(e.target.checked)}
                      className="rounded accent-teal-600"
                    />
                    <span>현재 <strong>정규 시간표(전체 선생님)</strong>를 복사해서 시작하기 (체크 해제 시 빈 시간표로 시작)</span>
                  </label>
                </form>
              )}

              {/* 특정 시간표(방학·특강) 안내 및 관리 바 */}
              {activeCustomTtSet && (
                <div className="px-3 py-2 rounded-xl bg-teal-100/90 border border-teal-300 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-950">
                  <span className="font-bold flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span>
                      <strong>[{activeCustomTtSet.name}]</strong> 보는 중 · 기존 정규 시간표와 별도로 관리되며 모든 선생님과 공유됩니다.
                    </span>
                  </span>
                  {isDirector && (
                    isRenamingCustomTt ? (
                      <form onSubmit={handleRenameCustomTimetableSet} className="flex items-center gap-1.5 flex-wrap">
                        <input
                          type="text"
                          required
                          value={renameCustomTtName}
                          onChange={(e) => setRenameCustomTtName(e.target.value)}
                          placeholder="새 시간표 이름"
                          className="px-2.5 py-1 bg-white border border-teal-400 rounded-lg text-xs font-bold w-44 focus:outline-none"
                          autoFocus
                        />
                        <button type="submit" className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold">
                          이름 저장
                        </button>
                        <button type="button" onClick={() => setIsRenamingCustomTt(false)} className="px-2 py-1 bg-white text-slate-600 border border-slate-200 rounded-lg text-[11px] font-bold">
                          취소
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={handleCopyRegularToCustomTeacher}
                          className="px-2.5 py-1 bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 rounded-lg text-[11px] font-bold"
                        >
                          정규({ttTeacher}) 시간표 복사해오기
                        </button>
                        <button
                          type="button"
                          onClick={() => { setRenameCustomTtName(activeCustomTtSet.name); setIsRenamingCustomTt(true); }}
                          className="px-2.5 py-1 bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 rounded-lg text-[11px] font-bold flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />이름 수정
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteCustomTimetableSet}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />이 시간표 삭제
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-500 mr-1">
                    {isDraftTimetableActive ? '🔒 예비 선생님:' : activeCustomTtSet ? `📌 ${activeCustomTtSet.name} · 선생님:` : '선생님 시간표:'}
                  </span>
                  {activeStaffNames.map(staff => (
                    <button
                      key={`tt_tab_${staff}`}
                      type="button"
                      onClick={() => { setTtTeacher(staff); setIsRenamingProspectiveTt(false); }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                        ttTeacher === staff
                          ? isDraftTimetableActive
                            ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                            : activeCustomTtSet
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {staff}
                    </button>
                  ))}
                  {isDraftTimetableActive && prospectiveDraftTeachers.map(pName => (
                    <button
                      key={`tt_tab_prosp_${pName}`}
                      type="button"
                      onClick={() => { setTtTeacher(pName); setIsRenamingProspectiveTt(false); }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all inline-flex items-center gap-1 ${
                        ttTeacher === pName
                          ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs'
                          : 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200 hover:bg-fuchsia-100'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />{pName}
                    </button>
                  ))}
                  {isDraftTimetableActive && (
                    <button
                      type="button"
                      onClick={() => { setShowAddProspectiveTt(!showAddProspectiveTt); setNewProspectiveName(''); }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-dashed border-violet-400 bg-white hover:bg-violet-100 text-violet-700 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />예정 선생님 추가
                    </button>
                  )}
                </div>
              </div>

              {isDraftTimetableActive && showAddProspectiveTt && (
                <form onSubmit={handleAddProspectiveDraftTeacher} className="p-2.5 rounded-xl bg-white border border-fuchsia-300 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-fuchsia-800 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />새 예정 선생님:
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="이름 입력 (예: 신규T, 예정1T, 김OO선생님)"
                    value={newProspectiveName}
                    onChange={(e) => setNewProspectiveName(e.target.value)}
                    className="flex-1 min-w-[180px] px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold focus:outline-none focus:border-fuchsia-500"
                    autoFocus
                  />
                  <button type="submit" className="px-3 py-1.5 bg-fuchsia-600 hover:bg-fuchsia-700 text-white rounded-lg text-xs font-bold">
                    예비 시간표 생성
                  </button>
                  <button type="button" onClick={() => setShowAddProspectiveTt(false)} className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold">
                    취소
                  </button>
                </form>
              )}

              {isDraftTimetableActive && (
                <div className="px-3 py-2 rounded-xl bg-violet-100/90 border border-violet-300 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-950">
                  <span className="font-bold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                    {isProspectiveTtSelected
                      ? `예정 선생님 [${ttTeacher}] 전용 예비 시간표입니다. 자유롭게 이름·수업 블록을 수정할 수 있습니다.`
                      : '원장님 전용 예비 시간표입니다. 여기서 미리 구성한 내용은 선생님 화면에 보이지 않습니다.'}
                  </span>
                  {isProspectiveTtSelected ? (
                    isRenamingProspectiveTt ? (
                      <form onSubmit={handleRenameProspectiveDraftTeacher} className="flex items-center gap-1.5 flex-wrap">
                        <input
                          type="text"
                          required
                          value={renameProspectiveName}
                          onChange={(e) => setRenameProspectiveName(e.target.value)}
                          placeholder="새 선생님 이름"
                          className="px-2.5 py-1 bg-white border border-fuchsia-400 rounded-lg text-xs font-bold w-36 focus:outline-none"
                          autoFocus
                        />
                        <button type="submit" className="px-2.5 py-1 bg-fuchsia-600 hover:bg-fuchsia-700 text-white rounded-lg text-[11px] font-bold">
                          변경 저장
                        </button>
                        <button type="button" onClick={() => setIsRenamingProspectiveTt(false)} className="px-2 py-1 bg-white text-slate-600 border border-slate-200 rounded-lg text-[11px] font-bold">
                          취소
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => { setRenameProspectiveName(ttTeacher); setIsRenamingProspectiveTt(true); }}
                          className="px-2.5 py-1 bg-white hover:bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-300 rounded-lg text-[11px] font-bold flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />선생님 이름 수정
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteProspectiveDraftTeacher}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />예정 시간표 삭제
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleCopyLiveToDraft}
                        className="px-2.5 py-1 bg-white hover:bg-violet-50 text-violet-800 border border-violet-300 rounded-lg text-[11px] font-bold"
                      >
                        현재 운영 시간표 복사해오기
                      </button>
                      <button
                        type="button"
                        onClick={handlePublishDraftToLive}
                        className="px-2.5 py-1 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-[11px] font-bold"
                      >
                        운영 시간표에 반영(공개)
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  {isDirector ? (
                    <>
                      <input type="text" value={ttTitleEdit} onChange={(e) => setTtTitleEdit(e.target.value)} onBlur={handleSaveTimetableTitle} placeholder={isDraftTimetableActive ? '예: 27년 1월 예비 (신규T)' : '예: 26년 12월 (원장)'} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-extrabold text-slate-900 w-56 bg-white focus:outline-none focus:border-indigo-600" />
                      <button type="button" onClick={handleSaveTimetableTitle} className="px-2.5 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold">제목 저장</button>
                    </>
                  ) : (
                    <span className="text-base font-extrabold text-slate-900">{currentTimetableDoc.title}</span>
                  )}
                </div>
                {isDirector && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowTtPlacementSummary(!showTtPlacementSummary)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                        showTtPlacementSummary
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      배치 현황 (미배치 {timetablePickerData.totalUnplaced}명)
                      {showTtPlacementSummary ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {!isProspectiveTtSelected && (
                      <button type="button" onClick={handleSyncTimetableFromRoster} className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5" />학생 배정 명단에서 자동 불러오기
                      </button>
                    )}
                    <button type="button" onClick={() => openNewBlockModal('MON')} className={`px-3.5 py-2 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs ${isProspectiveTtSelected ? 'bg-fuchsia-600 hover:bg-fuchsia-700' : isDraftTimetableActive ? 'bg-violet-600 hover:bg-violet-700' : activeCustomTtSet ? 'bg-teal-600 hover:bg-teal-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                      <Plus className="w-4 h-4" />{isDraftTimetableActive ? '예비 수업 블록 추가' : '수업 블록 추가'}
                    </button>
                  </div>
                )}
              </div>

              {isDirector && showTtPlacementSummary && (
                <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-slate-800">
                        {isDraftTimetableActive
                          ? '🔒 예비 시간표 전체 배치 현황 (예비 선생님 포함)'
                          : activeCustomTtSet
                          ? `📅 [${activeCustomTtSet.name}] 전체 배치 현황`
                          : '현재 정규 시간표 전체 배치 현황'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        배치됨 {timetablePickerData.totalPlaced}/{timetablePickerData.totalCount}명
                      </span>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${timetablePickerData.totalUnplaced > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>
                        미배치 {timetablePickerData.totalUnplaced}명
                      </span>
                      {timetablePickerData.totalCrossDuplicates > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                          선생님 중복 {timetablePickerData.totalCrossDuplicates}명
                        </span>
                      )}
                    </div>
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setTtSummaryViewMode('placed')}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                          ttSummaryViewMode === 'placed' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        배치된 선생님별{isDraftTimetableActive ? ' (예비T 포함)' : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTtSummaryViewMode('roster')}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                          ttSummaryViewMode === 'roster' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        기존 담임·대기별
                      </button>
                    </div>
                  </div>

                  {ttSummaryViewMode === 'placed' ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {timetablePickerData.placedByTeacher.map(({ teacher, isProspective, items }) => {
                          const tBadge = isProspective
                            ? 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300'
                            : getStaffTheme(teacher).badge;
                          return (
                            <div
                              key={`tt_placed_t_${teacher}`}
                              className={`p-2.5 rounded-xl bg-white border space-y-1.5 ${
                                ttTeacher === teacher
                                  ? isProspective ? 'border-fuchsia-400 ring-1 ring-fuchsia-300' : 'border-indigo-400 ring-1 ring-indigo-200'
                                  : 'border-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs">
                                <button
                                  type="button"
                                  onClick={() => { setTtTeacher(teacher); setIsRenamingProspectiveTt(false); }}
                                  className={`px-2 py-0.5 rounded-md border font-extrabold inline-flex items-center gap-1 hover:opacity-85 ${tBadge}`}
                                  title={`${teacher} 시간표로 바로 이동`}
                                >
                                  {isProspective && <Sparkles className="w-3 h-3" />}
                                  {teacher}
                                  {isProspective && <span className="text-[10px] opacity-80">(예비)</span>}
                                </button>
                                <span className="text-[11px] font-extrabold text-slate-700">
                                  배치 {items.length}명
                                </span>
                              </div>
                              {items.length === 0 ? (
                                <div className="text-[11px] text-slate-400 py-1">배치된 학생 없음</div>
                              ) : (
                                <div className="flex flex-wrap gap-1">
                                  {items.map(stu => {
                                    const placedTip = stu.placements.map(p => p.label).join(' / ');
                                    return (
                                      <span
                                        key={`tt_pl_s_${teacher}_${stu.id}`}
                                        title={placedTip ? `배치 위치: ${placedTip}` : ''}
                                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold border inline-flex items-center gap-0.5 ${
                                          stu.hasOtherTeacherOverlap
                                            ? 'bg-amber-100 text-amber-950 border-amber-400'
                                            : stu.isWaitlist
                                            ? 'bg-purple-50 text-purple-900 border-purple-200'
                                            : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                        }`}
                                      >
                                        {stu.token}
                                        {stu.isWaitlist && <span className="text-[9px] text-purple-700">(대기)</span>}
                                        {stu.hasOtherTeacherOverlap && <span className="text-[9px] font-extrabold text-amber-800">중복</span>}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className={`p-2.5 rounded-xl border space-y-1.5 ${timetablePickerData.unplacedStudents.length > 0 ? 'bg-rose-50/70 border-rose-300' : 'bg-emerald-50/70 border-emerald-200'}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-extrabold ${timetablePickerData.unplacedStudents.length > 0 ? 'text-rose-800' : 'text-emerald-800'}`}>
                            {timetablePickerData.unplacedStudents.length > 0
                              ? `미배치 학생 (${timetablePickerData.unplacedStudents.length}명) — 아직 어느 시간표에도 안 들어감`
                              : '✓ 모든 정규·대기 학생이 시간표에 배치되었습니다!'}
                          </span>
                        </div>
                        {timetablePickerData.unplacedStudents.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {timetablePickerData.unplacedStudents.map(stu => (
                              <span
                                key={`tt_unpl_${stu.id}`}
                                title={`현재 구분: ${stu.group}`}
                                className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-white text-rose-700 border border-rose-300 inline-flex items-center gap-1"
                              >
                                {stu.token}
                                <span className="text-[9px] text-slate-400">({stu.group.replace('T', '')})</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {timetablePickerData.groups.map(grp => {
                        const gTheme = grp.groupName === '대기학생'
                          ? { badge: 'bg-purple-100 text-purple-900 border-purple-300' }
                          : getStaffTheme(grp.groupName);
                        return (
                          <div key={`tt_sum_${grp.groupName}`} className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`px-2 py-0.5 rounded-md border font-extrabold ${gTheme.badge}`}>{grp.groupName}</span>
                              <span className="text-[11px] font-bold text-slate-500">
                                배치 {grp.placedCount}/{grp.items.length}
                                {grp.unplacedCount > 0 && <span className="text-rose-600 ml-1">(미배치 {grp.unplacedCount})</span>}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {grp.items.map(stu => {
                                const placedTip = stu.placements.map(p => p.label).join(' / ');
                                return (
                                  <span
                                    key={`tt_sum_s_${stu.id}`}
                                    title={placedTip ? `배치 위치: ${placedTip}` : '아직 어느 시간표에도 배치되지 않음'}
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-bold border ${
                                      stu.hasOtherTeacherOverlap
                                        ? 'bg-amber-100 text-amber-950 border-amber-400'
                                        : stu.isPlacedAnywhere
                                        ? 'bg-slate-100 text-slate-500 border-slate-200 line-through'
                                        : 'bg-rose-50 text-rose-700 border-rose-300'
                                    }`}
                                  >
                                    {stu.isPlacedAnywhere ? '✓ ' : ''}{stu.token}
                                    {stu.isPlacedAnywhere && stu.placedTeachers.length > 0 && !stu.placedTeachers.includes(grp.groupName) && (
                                      <span className="ml-0.5 text-[9px] no-underline inline-block text-indigo-700">({stu.placedTeachers.map(t => t.replace('T', '')).join(',')})</span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className={`bg-white rounded-2xl border-2 shadow-sm overflow-x-auto ${isDraftTimetableActive ? 'border-violet-600' : activeCustomTtSet ? 'border-teal-600' : 'border-slate-800'}`}>
              <div className={`px-5 py-3.5 border-b-2 flex items-center justify-between ${isDraftTimetableActive ? 'border-violet-600 bg-violet-50/50' : activeCustomTtSet ? 'border-teal-600 bg-teal-50/50' : 'border-slate-800 bg-white'}`}>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {isDraftTimetableActive && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 text-white text-xs font-extrabold print:hidden">
                      <Lock className="w-3 h-3" />원장 전용 예비
                    </span>
                  )}
                  {activeCustomTtSet && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 text-white text-xs font-extrabold print:hidden">
                      <CalendarDays className="w-3 h-3" />{activeCustomTtSet.name}
                    </span>
                  )}
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{currentTimetableDoc.title || `${ttTeacher} 시간표`}</h2>
                </div>
                {isDirector && <span className="text-xs text-slate-400 print:hidden">블록을 클릭하면 수정·삭제할 수 있습니다</span>}
              </div>

              <div className={`min-w-[780px] grid ${ttShowSat ? 'grid-cols-6' : 'grid-cols-5'} divide-x-2 divide-slate-800`}>
                {visibleWeekdays.map(day => {
                  const blocksForDay = (currentTimetableDoc.blocks || [])
                    .filter(b => (b.days || [b.day]).includes(day.key))
                    .map(b => ({ ...b, parsed: parseTimeRangeMinutes(b.timeStr) }))
                    .sort((a, b) => (a.parsed && b.parsed) ? a.parsed.startMin - b.parsed.startMin : a.parsed ? -1 : b.parsed ? 1 : (a.timeStr || '').localeCompare(b.timeStr || ''));

                  const allParsed = (currentTimetableDoc.blocks || []).map(b => parseTimeRangeMinutes(b.timeStr)).filter(Boolean);
                  const baseStartMin = allParsed.length > 0 ? Math.min(...allParsed.map(p => p.startMin)) : 14 * 60;
                  let cursorMin = baseStartMin;

                  return (
                    <div key={day.key} className="flex flex-col bg-white">
                      <div className="py-2.5 text-center font-black text-sm sm:text-base tracking-wider text-slate-900 border-b-2 border-slate-800 bg-slate-50 flex items-center justify-center gap-1.5">
                        <span>{day.label}</span>
                        {isDirector && (
                          <button type="button" onClick={() => openNewBlockModal(day.key)} title={`${day.ko}요일 수업 추가`} className="w-5 h-5 rounded-full bg-slate-200 hover:bg-indigo-600 text-slate-700 hover:text-white text-xs font-bold flex items-center justify-center print:hidden">+</button>
                        )}
                      </div>
                      <div className="flex-1 flex flex-col divide-y divide-slate-300 min-h-[460px]">
                        {blocksForDay.length === 0 ? (
                          <div onClick={() => isDirector && openNewBlockModal(day.key)} className={`flex-1 flex items-center justify-center text-xs text-slate-300 ${isDirector ? 'cursor-pointer hover:bg-slate-50' : ''}`}>
                            {isDirector ? '+ 클릭하여 추가' : ''}
                          </div>
                        ) : (
                          <>
                            {blocksForDay.map((blk) => {
                              const colorObj = BLOCK_COLORS.find(c => c.key === blk.color) || BLOCK_COLORS[0];
                              let gapHeight = 0;
                              let blockMinHeight = 120;
                              if (blk.parsed) {
                                const diffFromCursor = blk.parsed.startMin - cursorMin;
                                if (diffFromCursor > 15) gapHeight = Math.min(180, Math.round(diffFromCursor * 1.15));
                                blockMinHeight = Math.max(96, Math.round((blk.parsed.endMin - blk.parsed.startMin) * 1.45));
                                cursorMin = blk.parsed.endMin;
                              }
                              return (
                                <React.Fragment key={`${day.key}_${blk.id}`}>
                                  {gapHeight > 0 && <div style={{ minHeight: `${gapHeight}px` }} className="bg-white" />}
                                  <div onClick={() => openEditBlockModal(blk)} style={{ minHeight: `${blockMinHeight}px` }} className={`p-3 flex flex-col items-center justify-center text-center ${colorObj.bg} ${colorObj.text} ${isDirector ? 'cursor-pointer hover:opacity-90' : ''}`}>
                                    {(blk.timeStr || blk.label) && <div className="font-extrabold text-sm sm:text-[15px] mb-1.5 leading-snug">{blk.timeStr}{blk.label ? ` (${blk.label})` : ''}</div>}
                                    {blk.studentsText && <div className="text-xs sm:text-[13px] font-semibold whitespace-pre-wrap leading-relaxed break-keep">{blk.studentsText}</div>}
                                  </div>
                                </React.Fragment>
                              );
                            })}
                            <div className="flex-1 bg-white min-h-[24px]" />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'makeups' && (
          <div className="space-y-6">
            <form onSubmit={handleAddAbsenceMakeup} className="bg-white p-5 rounded-2xl border border-rose-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base"><UserX className="w-5 h-5 text-rose-600" />결석 학생 체크 & 보강 일정 잡기</h2>
                <span className="text-xs text-slate-500">결석생만 먼저 등록한 뒤 아래 카드를 눌러 보강 일정을 나중에 채워도 됩니다</span>
              </div>
              <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-200/80 space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="text-[11px] font-bold text-slate-500 mr-1 whitespace-nowrap">학년:</span>
                  {grades.map(g => <button key={`abs_g_${g}`} type="button" onClick={() => setAbsGrade(g)} className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${absGrade === g ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{g}</button>)}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {allRosterStudents.filter(s => absGrade === '전체' || s.grade === absGrade).map(stu => (
                    <button key={`abs_pick_${stu.key}`} type="button" onClick={() => { setAbsStudentName(stu.studentName); if (stu.grade && stu.grade !== '미지정') setAbsGrade(stu.grade); if (stu.assignedTeacher) setAbsMakeupTeacher(stu.assignedTeacher); }} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${absStudentName === stu.studentName ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-400'}`}>
                      {stu.studentName} ({stu.grade})
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <input type="text" required placeholder="결석 학생 이름 (클릭 또는 직접 입력)" value={absStudentName} onChange={(e) => setAbsStudentName(e.target.value)} className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold" />
                  <input type="date" value={absDate} onChange={(e) => setAbsDate(e.target.value)} className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm" />
                  <input type="text" placeholder="결석 사유 (예: 감기, 가족여행)" value={absReason} onChange={(e) => setAbsReason(e.target.value)} className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div><label className="block text-xs font-bold text-slate-600 mb-1">보강 일시 (날짜·시간)</label><input type="text" placeholder="예: 12/3(목) 4:30" value={absMakeupTime} onChange={(e) => setAbsMakeupTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1">보강 담당 선생님</label><select value={absMakeupTeacher} onChange={(e) => setAbsMakeupTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">{activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="sm:col-span-2"><label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label><input type="text" placeholder="예: 수력충전 4단원 진도 및 오답 클리닉" value={absMakeupContent} onChange={(e) => setAbsMakeupContent(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
              </div>
              <button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs">결석·보강 목록에 등록하기</button>
            </form>

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">담당별 보기:</span>
                  {['전체', ...activeStaffNames].map(t => <button key={`mk_f_${t}`} type="button" onClick={() => setMakeupTeacherFilter(t)} className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${makeupTeacherFilter === t ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>)}
                </div>
                <div className="relative w-full sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" placeholder="학생 이름 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-indigo-200 shadow-2xs overflow-hidden">
                <div className="px-4 py-3 bg-indigo-50/80 border-b border-indigo-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CalendarDays className="w-5 h-5 text-indigo-600" />
                    <span className="font-extrabold text-slate-900 text-sm sm:text-base">
                      {makeupCalendarData.year}년 {makeupCalendarData.month}월 결석,보강달력
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => shiftMakeupCalMonth(-1)}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                      >
                        ◀ 이전달
                      </button>
                      <button
                        type="button"
                        onClick={() => setMakeupCalMonth(getCurrentMonthStr())}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                      >
                        오늘
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftMakeupCalMonth(1)}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                      >
                        다음달 ▶
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-extrabold">
                      결석(빨강)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold">
                      보강(담당별)
                    </span>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 border border-amber-300 text-xs font-extrabold text-amber-950">
                      <span>📌 오늘({makeupCalendarData.todayKey.slice(5).replace('-', '/')}) 결석·보강:</span>
                      {makeupCalendarData.todayItems.length === 0 ? (
                        <span className="font-semibold text-amber-800">없음</span>
                      ) : (
                        <span>
                          {makeupCalendarData.todayItems.map(it =>
                            it.calType === 'absence'
                              ? `결석:${it.studentName}`
                              : `보강:${it.studentName}${it.parsedTimeText ? `(${it.parsedTimeText})` : ''}`
                          ).join(', ')}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMakeupCalendar(!showMakeupCalendar)}
                      className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                    >
                      {showMakeupCalendar ? <>달력 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>달력 열기 <ChevronDown className="w-3.5 h-3.5" /></>}
                    </button>
                  </div>
                </div>

                {showMakeupCalendar && (
                  <div className="overflow-x-auto">
                    <div className="min-w-[700px]">
                      <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-extrabold">
                        {DAY_KO_NAMES.map((dName, idx) => (
                          <div
                            key={`cal_h_${dName}`}
                            className={`py-2 ${idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-indigo-600' : 'text-slate-700'}`}
                          >
                            {dName}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-white">
                        {makeupCalendarData.cells.map((cell, idx) => {
                          if (!cell) {
                            return <div key={`cal_empty_${idx}`} className="min-h-[92px] bg-slate-50/60" />;
                          }
                          const isToday = cell.dateKey === makeupCalendarData.todayKey;
                          const dow = idx % 7;
                          const holidayName = getKoreanHoliday(cell.dateKey);
                          const isRedDay = dow === 0 || Boolean(holidayName);
                          return (
                            <div
                              key={cell.dateKey}
                              className={`min-h-[96px] p-1.5 flex flex-col gap-1 transition-colors ${
                                isToday
                                  ? 'bg-amber-50/90 ring-2 ring-inset ring-amber-400'
                                  : holidayName
                                  ? 'bg-rose-50/45 hover:bg-rose-50/75'
                                  : 'hover:bg-slate-50/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 px-0.5">
                                <div className="flex items-center gap-1 min-w-0">
                                  <span
                                    className={`text-xs font-extrabold shrink-0 ${
                                      isToday
                                        ? 'px-1.5 py-0.5 rounded-full bg-amber-500 text-white'
                                        : isRedDay
                                        ? 'text-rose-600'
                                        : dow === 6
                                        ? 'text-indigo-600'
                                        : 'text-slate-700'
                                    }`}
                                  >
                                    {cell.day}
                                  </span>
                                  {holidayName && (
                                    <span className="text-[10px] font-extrabold text-rose-600 truncate" title={holidayName}>
                                      {holidayName}
                                    </span>
                                  )}
                                </div>
                                {isToday && (
                                  <span className="text-[10px] font-extrabold text-amber-800 shrink-0">TODAY</span>
                                )}
                              </div>

                              <div className="space-y-1">
                                {cell.items.map((mk) => {
                                  const isAbsence = mk.calType === 'absence';
                                  const isDone = !isAbsence && mk.status === 'completed';
                                  const theme = getStaffTheme(mk.teacherName || '원장');
                                  const badgeStyle = isAbsence
                                    ? 'bg-rose-100 text-rose-900 border-rose-300 hover:bg-rose-200/80 shadow-2xs'
                                    : isDone
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                                    : `${theme.badge} hover:opacity-85 shadow-2xs`;
                                  return (
                                    <button
                                      key={`cal_${mk.calType}_${mk.id}_${cell.dateKey}`}
                                      type="button"
                                      onClick={() => setSelectedMakeup(mk.rawItem)}
                                      title={
                                        isAbsence
                                          ? `[결석] ${mk.studentName}(${mk.grade}) · 결석일: ${cell.dateKey}${mk.reasonText ? ` · 사유: ${mk.reasonText}` : ''}`
                                          : `[보강] ${mk.studentName}(${mk.grade}) · ${mk.rawItem.makeupDateTime} · 담당: ${mk.teacherName}`
                                      }
                                      className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-bold border leading-tight transition-all truncate ${badgeStyle}`}
                                    >
                                      {isAbsence ? (
                                        <>
                                          <span className="text-[10px] font-black text-rose-700 mr-1">결석</span>
                                          <span className="font-extrabold">{mk.studentName}</span>
                                          {mk.reasonText ? ` (${mk.reasonText})` : ''}
                                        </>
                                      ) : (
                                        <>
                                          <span className="text-[10px] font-black opacity-85 mr-1">보강</span>
                                          <span className="font-extrabold">{mk.studentName}</span>
                                          {mk.parsedTimeText ? ` ${mk.parsedTimeText}` : ''}
                                          <span className="text-[10px] opacity-80 ml-1">({(mk.teacherName || '원장').replace('T', '')})</span>
                                        </>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                <h3 className="text-sm font-extrabold text-rose-800 flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>보강 필요 / 예정 학생 ({pendingMakeups.length}명)</h3>
                <span className="text-[11px] text-slate-400">담임선생님별 세로 정렬 · 최근 결석일이 아랫줄 · 카드를 클릭하면 상세 내용 확인 및 일정 입력</span>
              </div>

              {pendingMakeups.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">현재 보강이 필요한 결석생이 없습니다.</div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div
                    className={`grid gap-3 items-start ${pendingMakeupsByTeacher.length === 1 ? 'grid-cols-1 max-w-md' : ''}`}
                    style={pendingMakeupsByTeacher.length > 1 ? { gridTemplateColumns: `repeat(${pendingMakeupsByTeacher.length}, minmax(180px, 1fr))` } : undefined}
                  >
                    {pendingMakeupsByTeacher.map(({ teacher, items }) => {
                    const theme = getStaffTheme(teacher);
                    return (
                      <div key={`mk_col_${teacher}`} className="bg-white/70 rounded-xl border border-slate-200/90 p-2.5 space-y-2.5">
                        <div className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-extrabold ${theme.badge}`}>
                          <span>{teacher}</span>
                          <span className="px-1.5 py-0.5 rounded-full bg-white/80 text-[11px] font-bold">{items.length}명</span>
                        </div>
                        {items.length === 0 ? (
                          <div className="py-6 text-center text-[11px] text-slate-400 bg-white/80 rounded-lg border border-dashed border-slate-200">
                            보강 예정 없음
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {items.map(item => {
                              const hasSchedule = Boolean((item.makeupDateTime || '').trim());
                              return (
                                <div key={item.id} onClick={() => setSelectedMakeup(item)} className={`bg-white p-3 rounded-xl border cursor-pointer transition-all hover:shadow-md flex flex-col justify-between gap-2 ${hasSchedule ? 'border-indigo-200 hover:border-indigo-400' : 'border-rose-300 bg-rose-50/25 hover:border-rose-400'}`}>
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1 min-w-0">
                                      <span className="font-extrabold text-sm text-slate-900 truncate">{item.studentName}</span>
                                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{item.grade}</span>
                                    </div>
                                    <button type="button" onClick={(e) => { e.stopPropagation(); handleCompleteMakeup(item); }} className="px-1.5 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold flex items-center gap-0.5 shrink-0">
                                      <Check className="w-3 h-3" />완료
                                    </button>
                                  </div>
                                  <div className="space-y-1 text-[11px]">
                                    <div className="text-rose-700 font-semibold truncate">결석: {item.absenceDate ? item.absenceDate.slice(5) : ''}{item.absenceReason ? ` (${item.absenceReason})` : ''}</div>
                                    {hasSchedule ? <div className="text-indigo-700 font-bold truncate">보강: {item.makeupDateTime} · {item.makeupTeacher || '원장'}</div> : <div className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">일정 미정 · 클릭</div>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  </div>
                </div>
              )}

              {completedMakeups.length > 0 && (
                <div className="pt-4 border-t border-dashed border-slate-200">
                  <button type="button" onClick={() => setShowCompletedMakeups(!showCompletedMakeups)} className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200/80 rounded-xl text-xs font-bold text-slate-600">
                    <span>보강 완료된 기록 ({completedMakeups.length}건)</span>
                    <span className="flex items-center gap-1">{showCompletedMakeups ? <>접어두기 <ChevronUp className="w-4 h-4" /></> : <>펼쳐보기 <ChevronDown className="w-4 h-4" /></>}</span>
                  </button>
                  {showCompletedMakeups && (
                    <div className="mt-2.5 space-y-2">
                      {completedMakeups.map(item => (
                        <div key={item.id} className="bg-white/80 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-700 line-through">{item.studentName} ({item.grade})</span>
                            <span>결석: {item.absenceDate}</span>
                            {item.makeupDateTime && <span>· 보강: {item.makeupDateTime}</span>}
                            {item.makeupTeacher && <span>({item.makeupTeacher})</span>}
                            {item.makeupContent && <span>· {item.makeupContent}</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => handleRestoreMakeup(item)} className="text-indigo-600 hover:underline font-semibold">미완료로 복구</button>
                            <button type="button" onClick={() => handleDeleteMakeup(item.id)} className="text-red-500 hover:underline font-semibold">영구 삭제</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {isDirector && activeTab === 'waitlist' && (
          <div className="space-y-5">
            <form onSubmit={handleSaveWaitlistStudent} className="bg-white p-5 rounded-2xl border border-purple-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <UserPlus className="w-5 h-5 text-purple-600" />
                  {editingWaitId ? '대기학생 정보 수정' : '신규 대기학생 등록 (원장 전용)'}
                </h2>
                {editingWaitId ? (
                  <button type="button" onClick={() => { setEditingWaitId(null); setWaitName(''); setWaitSchool(''); setWaitPhone(''); setWaitExpectedDays([]); setWaitExpectedTime(''); setWaitExpectedTeacher(''); setWaitNote(''); }} className="text-xs text-slate-500 underline">수정 취소</button>
                ) : (
                  <span className="text-xs text-slate-500">예상 요일·시간을 입력하면 아래 [대기학생 예상 시간표]에 이름이 자동으로 표시됩니다</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div><label className="block text-xs font-bold text-slate-600 mb-1">학생 이름 *</label><input type="text" required placeholder="예: 김하늘" value={waitName} onChange={(e) => setWaitName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold" /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1">학교</label><input type="text" placeholder="예: 상동초, 부천중" value={waitSchool} onChange={(e) => setWaitSchool(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학년</label>
                  <select value={waitGrade} onChange={(e) => setWaitGrade(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">
                    {grades.filter(g => g !== '전체').map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1">학부모 전화번호</label><input type="tel" placeholder="예: 010-1234-5678" value={waitPhone} onChange={(e) => setWaitPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
              </div>

              <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-purple-900 mb-1">예상 수업 요일 (복수 선택)</label>
                  <div className="grid grid-cols-6 gap-1">
                    {WEEKDAYS.map(d => {
                      const active = waitExpectedDays.includes(d.key);
                      return (
                        <button
                          key={`wait_d_${d.key}`}
                          type="button"
                          onClick={() => setWaitExpectedDays(active ? waitExpectedDays.filter(k => k !== d.key) : [...waitExpectedDays, d.key])}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            active ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-slate-700 border-slate-200 hover:border-purple-400'
                          }`}
                        >
                          {d.ko}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-purple-900 mb-1">예상 시간 (예: 3:00, 4:30, 3:00-4:20)</label>
                  <input
                    type="text"
                    placeholder="예: 3:00 또는 4:30"
                    value={waitExpectedTime}
                    onChange={(e) => setWaitExpectedTime(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-purple-900 mb-1">예상 담당 선생님</label>
                  <select
                    value={waitExpectedTeacher}
                    onChange={(e) => setWaitExpectedTeacher(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-sm font-semibold"
                  >
                    <option value="">미정</option>
                    {activeStaffNames.map(t => <option key={`wait_t_${t}`} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">내용 (상담 내역 · 희망 요일/시간 · 학습 수준 등)</label>
                <textarea rows={2} placeholder="예: 월수금 3시 타임 대기 희망 / 현재 연산 위주 학습 중" value={waitNote} onChange={(e) => setWaitNote(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>

              {editingWaitId ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = waitlist.find(w => w.id === editingWaitId);
                      if (target) handleDeleteWaitlistStudent(target);
                    }}
                    className="px-4 py-3 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-300 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />삭제하기
                  </button>
                  <button type="submit" className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs">
                    수정 내용 저장하기
                  </button>
                </div>
              ) : (
                <button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs">
                  대기학생 목록에 추가하기
                </button>
              )}
            </form>

            {(() => {
              const parsedWaitItems = filteredWaitlist.map(w => ({ ...w, sched: parseWaitlistScheduleInfo(w) }));
              const scheduledItems = parsedWaitItems.filter(w => w.sched.days.length > 0);
              const unscheduledItems = parsedWaitItems.filter(w => w.sched.days.length === 0);

              const timeSlotSet = new Set();
              scheduledItems.forEach(w => {
                timeSlotSet.add(w.sched.timeStr || '시간 미정');
              });
              const sortedTimeSlots = Array.from(timeSlotSet).sort((a, b) => {
                if (a === '시간 미정') return 1;
                if (b === '시간 미정') return -1;
                const getMin = (s) => {
                  const m = s.match(/(\d{1,2})(?::(\d{2}))?/);
                  if (!m) return 9999;
                  let h = parseInt(m[1], 10);
                  const mm = parseInt(m[2] || '0', 10);
                  if (h >= 1 && h <= 8) h += 12;
                  return h * 60 + mm;
                };
                return getMin(a) - getMin(b) || a.localeCompare(b);
              });

              const hasSatWait = scheduledItems.some(w => w.sched.days.includes('SAT'));
              const waitDaysCols = hasSatWait ? WEEKDAYS : WEEKDAYS.slice(0, 5);

              return (
                <div className="bg-white rounded-2xl border-2 border-purple-700 shadow-2xs overflow-hidden">
                  <div className="px-4 py-3 bg-purple-700 text-white flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="w-5 h-5 text-purple-200" />
                      <span className="font-extrabold text-sm sm:text-base">대기학생 예상 시간표 (한눈에 보기)</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-purple-900/70 text-purple-100 font-bold">
                        배정예정 {scheduledItems.length}명 · 미정 {unscheduledItems.length}명
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowWaitlistTimetable(!showWaitlistTimetable)}
                      className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      {showWaitlistTimetable ? <>시간표 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>시간표 열기 <ChevronDown className="w-3.5 h-3.5" /></>}
                    </button>
                  </div>

                  {showWaitlistTimetable && (
                    <div className="p-3.5 space-y-3 bg-purple-50/30">
                      <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
                        <table className="w-full min-w-[720px] border-collapse text-center">
                          <thead>
                            <tr className="bg-slate-100 border-b-2 border-slate-300 text-xs font-black text-slate-800">
                              <th className="py-2.5 px-3 border-r border-slate-300 w-28">예상 시간</th>
                              {waitDaysCols.map(d => (
                                <th key={`wt_th_${d.key}`} className="py-2.5 px-2 border-r last:border-r-0 border-slate-300">
                                  {d.label} ({d.ko})
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {sortedTimeSlots.length === 0 ? (
                              <tr>
                                <td colSpan={waitDaysCols.length + 1} className="py-8 text-xs text-slate-400">
                                  예상 요일·시간이 입력된 대기학생이 없습니다. 학생 카드를 수정하거나 등록할 때 예상 요일과 시간을 입력해 주세요.
                                </td>
                              </tr>
                            ) : (
                              sortedTimeSlots.map(slot => (
                                <tr key={`wt_row_${slot}`} className="align-top">
                                  <td className="py-3 px-2.5 border-r border-slate-300 bg-purple-50/60 font-extrabold text-xs text-purple-950 whitespace-nowrap">
                                    {slot}
                                  </td>
                                  {waitDaysCols.map(d => {
                                    const cellStudents = scheduledItems.filter(
                                      w => (w.sched.timeStr || '시간 미정') === slot && w.sched.days.includes(d.key)
                                    );
                                    return (
                                      <td key={`wt_cell_${slot}_${d.key}`} className="p-2 border-r last:border-r-0 border-slate-200 min-h-[64px]">
                                        <div className="flex flex-col gap-1.5">
                                          {cellStudents.map(stu => {
                                            const tTheme = stu.sched.teacher ? getStaffTheme(stu.sched.teacher) : null;
                                            return (
                                              <div
                                                key={`wt_chip_${stu.id}_${d.key}`}
                                                onClick={() => handleEditWaitlistStudent(stu)}
                                                title="클릭하면 예상 요일·시간·담당을 수정할 수 있습니다"
                                                className={`px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-all hover:shadow-xs ${
                                                  tTheme ? tTheme.badge : 'bg-purple-50 text-purple-950 border-purple-200'
                                                }`}
                                              >
                                                <div className="flex items-center justify-between gap-1">
                                                  <span className="font-extrabold text-xs truncate">{stu.studentName}</span>
                                                  <div className="flex items-center gap-1 shrink-0">
                                                    <span className="text-[10px] font-bold opacity-80">{stu.grade}</span>
                                                    <button
                                                      type="button"
                                                      onClick={(e) => { e.stopPropagation(); handleDeleteWaitlistStudent(stu); }}
                                                      title="대기학생 삭제"
                                                      className="p-0.5 rounded hover:bg-rose-600 hover:text-white text-rose-600/80 transition-colors"
                                                    >
                                                      <X className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                </div>
                                                <div className="text-[10px] opacity-85 truncate mt-0.5">
                                                  {[stu.school, stu.sched.teacher ? stu.sched.teacher.replace('T', 'T') : ''].filter(Boolean).join(' · ') || '담당 미정'}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {unscheduledItems.length > 0 && (
                        <div className="p-3 bg-white rounded-xl border border-amber-200 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-amber-900">요일·시간 미정 대기학생 ({unscheduledItems.length}명):</span>
                          {unscheduledItems.map(stu => (
                            <button
                              key={`wt_unsched_${stu.id}`}
                              type="button"
                              onClick={() => handleEditWaitlistStudent(stu)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold"
                            >
                              {stu.studentName} ({stu.grade}) · 클릭하여 시간 지정
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="학생 이름, 학교, 전화번호 또는 내용 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                {grades.map((g) => <button key={`wait_f_${g}`} type="button" onClick={() => setGradeFilter(g)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${gradeFilter === g ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>)}
              </div>
            </div>

            {filteredWaitlist.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">현재 등록된 대기학생이 없습니다.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredWaitlist.map((item) => {
                  const sched = parseWaitlistScheduleInfo(item);
                  const dayKoMap = { MON: '월', TUE: '화', WED: '수', THU: '목', FRI: '금', SAT: '토' };
                  const schedLabel = [
                    sched.days.map(d => dayKoMap[d] || '').join(''),
                    sched.timeStr
                  ].filter(Boolean).join(' ');
                  return (
                    <div key={item.id} className="bg-white p-3.5 rounded-2xl border border-purple-200/90 shadow-2xs flex flex-col justify-between gap-2.5 hover:border-purple-400 transition-all">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className="font-extrabold text-base text-slate-900 truncate">{item.studentName}</span>
                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">{item.grade}</span>
                            {item.school && <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 flex items-center gap-1"><School className="w-3 h-3 text-slate-500" />{item.school}</span>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditWaitlistStudent(item)}
                              className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white rounded-lg flex items-center gap-0.5 transition-colors"
                              title="수정"
                            >
                              <Edit3 className="w-3 h-3" />수정
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWaitlistStudent(item)}
                              className="px-2 py-1 text-[11px] font-bold bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 rounded-lg flex items-center gap-0.5 transition-colors"
                              title="삭제"
                            >
                              <Trash2 className="w-3 h-3" />삭제
                            </button>
                          </div>
                        </div>
                        {(schedLabel || sched.teacher) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {schedLabel && (
                              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-purple-600 text-white">
                                예상: {schedLabel}
                              </span>
                            )}
                            {sched.teacher && (
                              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
                                담당: {sched.teacher}
                              </span>
                            )}
                          </div>
                        )}
                        {item.parentPhone && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-purple-600 shrink-0" /><span>{item.parentPhone}</span>
                            <button type="button" onClick={() => { navigator.clipboard.writeText(item.parentPhone); showToast('전화번호가 복사되었습니다.'); }} className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 underline ml-1">복사</button>
                          </div>
                        )}
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed min-h-[54px]">{item.note || '기록된 상담 내용이 없습니다.'}</div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-400">접수: {formatNoticeTime(item.createdAt)}</span>
                        <button type="button" onClick={() => openEnrollModal(item)} className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-extrabold flex items-center gap-1 shadow-2xs shrink-0">
                          <ArrowRightCircle className="w-3.5 h-3.5" />정식 등록
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isDirector && activeTab === 'dashboard' && (
          <>
            <div className="bg-white p-4 rounded-2xl border border-indigo-200 shadow-2xs mb-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm sm:text-base">
                  <Plus className="w-4 h-4 text-indigo-600" />교재 빠른 등록
                </h2>
                <button
                  type="button"
                  onClick={() => setShowExcelBookImport(!showExcelBookImport)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                    showExcelBookImport
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  엑셀 일괄 등록 {showExcelBookImport ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              <form onSubmit={handleAddSingle} className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  required
                  placeholder="학생 이름"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="col-span-1 sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-600"
                />
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value)}
                  className="col-span-1 sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white font-semibold focus:outline-none focus:border-indigo-600"
                >
                  {grades.filter(g => g !== '전체').map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <input
                  type="text"
                  required
                  placeholder="교재명 (예: 수력충전 5-1)"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  className="col-span-2 sm:col-span-4 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                />
                <input
                  type="number"
                  placeholder="금액 (15000)"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="col-span-1 sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                />
                <button
                  type="submit"
                  className="col-span-1 sm:col-span-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-xl text-sm shadow-2xs whitespace-nowrap"
                >
                  + 입금대기 등록
                </button>
              </form>

              {showExcelBookImport && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs text-slate-500">
                    엑셀에서 <strong>[학생명 / 학년 / 교재명 / 금액]</strong> 열을 드래그 복사(Ctrl+C) 후 아래 칸에 붙여넣으세요. (금액 칸이 비어있으면 기본 15,000원 입력, 이미 사용 중인 중복 교재는 자동 제외)
                  </p>
                  <textarea
                    rows={5}
                    placeholder={"김서율	중1	리피트개념1-1	14000	풍산자유형라이트1-1	13000"}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={handlePasteImport}
                    className="w-full sm:w-auto px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs sm:text-sm"
                  >
                    붙여넣은 내역 한 번에 등록하기
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <button onClick={() => setStatusFilter(statusFilter === '대기' ? '전체' : '대기')} className={`p-4 rounded-xl border text-left transition-all ${statusFilter === '대기' ? 'bg-orange-500 text-white border-orange-600 shadow-md' : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'}`}>
                <div className="text-xs font-semibold opacity-90 mb-1">주황색 · 입금요청 / 대기</div><div className="text-2xl font-extrabold">{pendingCount}건</div>
              </button>
              <button onClick={() => setStatusFilter(statusFilter === '완료' ? '전체' : '완료')} className={`p-4 rounded-xl border text-left transition-all ${statusFilter === '완료' ? 'bg-amber-400 text-slate-900 border-amber-500 shadow-md' : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'}`}>
                <div className="text-xs font-semibold opacity-90 mb-1">노란색 · 입금완료</div><div className="text-2xl font-extrabold">{paidCount}건</div>
              </button>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 mb-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="학생 이름 또는 교재명 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-slate-500 mr-1 whitespace-nowrap">학년 필터:</span>
                {grades.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGradeFilter(g)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                      gradeFilter === g ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-indigo-700 mr-1 flex items-center gap-1 whitespace-nowrap">
                  <CheckSquare className="w-3.5 h-3.5" />학년 일괄체크:
                </span>
                {grades.map((g) => {
                  const pendingTargetIds = textbookRecords
                    .filter(r => r.paymentStatus === 'pending' && (g === '전체' || r.grade === g))
                    .map(r => r.id);
                  const targetIds = pendingTargetIds.length > 0
                    ? pendingTargetIds
                    : textbookRecords.filter(r => g === '전체' || r.grade === g).map(r => r.id);
                  const isChecked = targetIds.length > 0 && targetIds.every(id => selectedIds.includes(id));
                  return (
                    <button
                      key={`bulk_${g}`}
                      onClick={() => handleToggleGradeSelect(g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap transition-colors ${
                        isChecked
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-indigo-50/70 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                      }`}
                    >
                      {isChecked ? `✓ ${g}` : g}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
                <span className="text-xs font-bold">{selectedIds.length}건 선택됨</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={copySelectedBillingMessages}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />청구문자 복사
                  </button>
                  <button
                    onClick={handleBulkPaid}
                    className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold"
                  >
                    일괄 입금완료
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />일괄 삭제
                  </button>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="text-slate-300 hover:text-white px-2 py-1 text-xs underline"
                  >
                    해제
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {statusFilter !== '완료' && (
                <section>
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <h2 className="text-sm font-extrabold text-orange-800 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block"></span>
                      입금대기 ({pendingList.length}건)
                    </h2>
                    {pendingList.length > 0 && (
                      <button
                        onClick={() => {
                          const allPendingIds = pendingList.map(i => i.id);
                          const isAll = allPendingIds.every(id => selectedIds.includes(id));
                          setSelectedIds(isAll ? selectedIds.filter(id => !allPendingIds.includes(id)) : Array.from(new Set([...selectedIds, ...allPendingIds])));
                        }}
                        className="text-xs text-orange-700 font-semibold underline"
                      >
                        현재 대기목록 전체체크
                      </button>
                    )}
                  </div>
                  {pendingList.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
                      입금대기 중인 교재가 없습니다.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      {pendingList.map(renderRecordCard)}
                    </div>
                  )}
                </section>
              )}

              {statusFilter !== '대기' && (
                <section className="pt-2 border-t border-dashed border-slate-200">
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <h2 className="text-sm font-extrabold text-amber-800 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
                      입금완료 ({paidList.length}건)
                    </h2>
                    <button
                      onClick={() => setShowPaidSection(!showPaidSection)}
                      className="text-xs text-slate-500 font-semibold flex items-center gap-1"
                    >
                      {showPaidSection ? <>접어두기 <ChevronUp className="w-3.5 h-3.5" /></> : <>펼쳐보기 <ChevronDown className="w-3.5 h-3.5" /></>}
                    </button>
                  </div>
                  {showPaidSection && (
                    paidList.length === 0 ? (
                      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-400 text-xs">
                        입금완료된 교재가 없습니다.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                        {paidList.map(renderRecordCard)}
                      </div>
                    )
                  )}
                </section>
              )}
            </div>
          </>
        )}

        {activeTab === 'logs' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-emerald-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-emerald-700" />
                  <h2 className="font-bold text-slate-900 text-base">
                    {editingLogId ? '수업 일지 수정' : '일일 수업일지 작성'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {!editingLogId && (
                    <div className="flex bg-white p-0.5 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setLogEntryMode('batch')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          logEntryMode === 'batch' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        반별 일괄 입력
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogEntryMode('single')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          logEntryMode === 'single' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        개별 입력
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLogInputForm(!showLogInputForm)}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                  >
                    {showLogInputForm ? <>작성창 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>작성창 열기 <ChevronDown className="w-3.5 h-3.5" /></>}
                  </button>
                </div>
              </div>

              {showLogInputForm && (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">수업 날짜</label>
                      <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님</label>
                      <select value={logTeacher} onChange={(e) => setLogTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">
                        {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>

                  {logEntryMode === 'batch' && !editingLogId ? (
                    <form onSubmit={handleSaveBatchLogs} className="space-y-4">
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-emerald-600" />수업 반 선택:
                          </span>
                          {isDirector && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder="새 반 이름 (예: 월수금3)"
                                value={newBatchClassInput}
                                onChange={(e) => setNewBatchClassInput(e.target.value)}
                                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white w-36"
                              />
                              <button
                                type="button"
                                onClick={handleCreateNewBatchClass}
                                className="px-2.5 py-1 bg-slate-800 text-white rounded-lg text-xs font-bold"
                              >
                                + 반 만들기
                              </button>
                            </div>
                          )}
                        </div>

                        {availableClasses.length === 0 ? (
                          <span className="text-xs text-slate-400">등록된 반이 없습니다. [학생 명단] 탭에서 반을 먼저 배정해 주세요.</span>
                        ) : (
                          <div className="space-y-2">
                            {availableClassesByTeacher.map(({ teacher, classes }) => {
                              const badgeTheme = getStaffTheme(teacher);
                              const cardTheme = getStaffCardTheme(teacher);
                              return (
                                <div key={`cls_grp_${teacher}`} className="flex flex-wrap items-center gap-1.5">
                                  <span className={`px-2 py-1 rounded-lg border text-[11px] font-extrabold shrink-0 min-w-[58px] text-center ${badgeTheme.badge}`}>
                                    {teacher}
                                  </span>
                                  {classes.map(cls => {
                                    const isSelected = selectedBatchClass === cls.name;
                                    return (
                                      <button
                                        key={cls.name}
                                        type="button"
                                        onClick={() => setSelectedBatchClass(cls.name)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                          isSelected ? cardTheme.classActive : cardTheme.classIdle
                                        }`}
                                      >
                                        {cls.name} ({cls.count}명)
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {selectedBatchClass && (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                            <div className="text-sm font-extrabold text-emerald-900">
                              [{selectedBatchClass}] 소속 학생 ({studentsInBatchClass.length}명)
                            </div>
                            {isDirector && (
                              <button
                                type="button"
                                onClick={() => setShowClassRosterPicker(!showClassRosterPicker)}
                                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1"
                              >
                                <Users className="w-3.5 h-3.5" />{showClassRosterPicker ? '반 인원 설정 닫기' : '이 반 학생 추가·제외'}
                              </button>
                            )}
                          </div>

                          {isDirector && showClassRosterPicker && (
                            <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-indigo-900">클릭하여 [{selectedBatchClass}] 반에 넣거나 뺄 수 있습니다</span>
                                <input
                                  type="text"
                                  placeholder="학생 이름 검색..."
                                  value={classPickerSearch}
                                  onChange={(e) => setClassPickerSearch(e.target.value)}
                                  className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-xs w-36"
                                />
                              </div>
                              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                                {allRosterStudents
                                  .filter(s => !classPickerSearch || s.studentName.includes(classPickerSearch))
                                  .map(stu => {
                                    const inThisClass = stu.classTime === selectedBatchClass;
                                    return (
                                      <button
                                        key={`pick_${stu.key}`}
                                        type="button"
                                        onClick={() => handleUpdateStudentClass(stu.studentName, stu.grade, inThisClass ? '' : selectedBatchClass)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                          inThisClass
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'
                                        }`}
                                      >
                                        {inThisClass ? '✓ ' : '+ '}{stu.studentName} ({stu.grade})
                                      </button>
                                    );
                                  })}
                              </div>
                            </div>
                          )}

                          {studentsInBatchClass.length > 0 && (
                            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
                              <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />반 공통 내용 한 번에 채우기
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                <input
                                  type="text"
                                  placeholder="공통 수업 진도 (예: 수력충전 p.42~47)"
                                  value={commonProgress}
                                  onChange={(e) => setCommonProgress(e.target.value)}
                                  className="sm:col-span-4 px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs"
                                />
                                <div className="sm:col-span-3">
                                  {renderHomeworkSelector(commonHomework, setCommonHomework, true)}
                                </div>
                                <input
                                  type="text"
                                  placeholder="오늘의 숙제 (예: 워크북 p.12~15)"
                                  value={commonHomeworkNote}
                                  onChange={(e) => setCommonHomeworkNote(e.target.value)}
                                  className="sm:col-span-3 px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={handleApplyCommonToBatch}
                                  className="sm:col-span-2 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold"
                                >
                                  전체 적용
                                </button>
                              </div>
                            </div>
                          )}

                          {studentsInBatchClass.length === 0 ? (
                            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                              이 반에 배정된 학생이 아직 없습니다. 위 [이 반 학생 추가·제외] 버튼을 눌러 학생을 추가해 주세요.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                              {studentsInBatchClass.map(stu => {
                                const entry = batchEntries[stu.key] || { attendance: 'present', absenceReason: '', syncMakeup: true, progress: '', attitude: '', homework: '', homeworkNote: '' };
                                const isAbsent = entry.attendance === 'absent';
                                const usingBooks = stu.items.filter(i => i.studyStatus === 'using').map(i => i.bookTitle);
                                return (
                                  <div key={`batch_${stu.key}`} className={`p-3.5 rounded-xl border shadow-2xs space-y-2 transition-colors ${isAbsent ? 'bg-rose-50/85 border-rose-300' : 'bg-white border-slate-200'}`}>
                                    <div className={`flex items-center justify-between gap-1 pb-1.5 border-b ${isAbsent ? 'border-rose-200/80' : 'border-slate-100'}`}>
                                      <div className="flex items-center gap-1 min-w-0">
                                        <span className="font-extrabold text-sm text-slate-900 truncate">{stu.studentName}</span>
                                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{stu.grade}</span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleBatchAttendance(stu.key)}
                                          className={`text-[11px] px-2 py-0.5 rounded-md font-extrabold border transition-colors ${
                                            isAbsent
                                              ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300'
                                          }`}
                                          title="클릭하여 출석/결석 전환"
                                        >
                                          {isAbsent ? '결석 ✓' : '출석'}
                                        </button>
                                        {!isAbsent && (
                                          <button
                                            type="button"
                                            onClick={() => handleFillPreviousLog(stu)}
                                            className="text-[11px] px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold"
                                            title="직전 수업 불러오기"
                                          >
                                            직전
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleOpenStudentBooksTab(stu.studentName, stu.grade)}
                                          className="text-[11px] px-1.5 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded font-semibold"
                                        >
                                          교재
                                        </button>
                                      </div>
                                    </div>
                                    {isAbsent ? (
                                      <div className="space-y-2 pt-0.5">
                                        <input
                                          type="text"
                                          placeholder="결석 사유 (예: 감기, 가족여행)"
                                          value={entry.absenceReason || ''}
                                          onChange={(e) => handleBatchFieldChange(stu.key, 'absenceReason', e.target.value)}
                                          className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded-lg text-xs font-semibold text-rose-900 focus:outline-none focus:border-rose-500"
                                        />
                                        <input
                                          type="text"
                                          placeholder="특이사항 · 메모 (선택)"
                                          value={entry.attitude || ''}
                                          onChange={(e) => handleBatchFieldChange(stu.key, 'attitude', e.target.value)}
                                          className="w-full px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs"
                                        />
                                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-rose-800 cursor-pointer select-none px-0.5">
                                          <input
                                            type="checkbox"
                                            checked={entry.syncMakeup !== false}
                                            onChange={(e) => handleBatchFieldChange(stu.key, 'syncMakeup', e.target.checked)}
                                            className="rounded accent-rose-600"
                                          />
                                          결석·보강 목록에 자동 등록
                                        </label>
                                      </div>
                                    ) : (
                                      <>
                                        {usingBooks.length > 0 && (
                                          <div className="text-[11px] text-indigo-700 bg-indigo-50/70 px-2 py-1 rounded truncate" title={usingBooks.join(', ')}>
                                            교재: {usingBooks.join(', ')}
                                          </div>
                                        )}
                                        <input
                                          type="text"
                                          placeholder="오늘 진도 (예: 개념원리 p.30~35)"
                                          value={entry.progress}
                                          onChange={(e) => handleBatchFieldChange(stu.key, 'progress', e.target.value)}
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                                        />
                                        <div className="grid grid-cols-12 gap-1.5 items-center">
                                          <div className="col-span-5">
                                            {renderHomeworkSelector(entry.homework, (mark) => handleToggleBatchHomework(stu.key, mark), true)}
                                          </div>
                                          <input
                                            type="text"
                                            placeholder="오늘의 숙제"
                                            value={entry.homeworkNote}
                                            onChange={(e) => handleBatchFieldChange(stu.key, 'homeworkNote', e.target.value)}
                                            className="col-span-7 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                                          />
                                        </div>
                                        <input
                                          type="text"
                                          placeholder="수업 태도 · 특이사항"
                                          value={entry.attitude}
                                          onChange={(e) => handleBatchFieldChange(stu.key, 'attitude', e.target.value)}
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                                        />
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {studentsInBatchClass.length > 0 && (
                            <button
                              type="submit"
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs"
                            >
                              [{selectedBatchClass}] 반 수업일지 한 번에 저장하기 ({filledBatchStudentCount}명 입력됨)
                            </button>
                          )}
                        </>
                      )}
                    </form>
                  ) : (
                    <form onSubmit={handleSaveDailyLog} className="space-y-3">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1 overflow-x-auto">
                            <span className="text-[11px] font-bold text-slate-500 mr-1">학년:</span>
                            {grades.map(g => (
                              <button
                                key={`lg_${g}`}
                                type="button"
                                onClick={() => setLogGrade(g)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                  logGrade === g ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'
                                }`}
                              >
                                {g}
                              </button>
                            ))}
                          </div>
                          {myAssignedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowAllStudentsInLog(!showAllStudentsInLog)}
                              className="text-xs text-indigo-700 font-bold underline"
                            >
                              {showAllStudentsInLog ? `${logTeacher} 담당만 보기 (${myAssignedCount}명)` : `전체 학생 보기 (${allRosterStudents.length}명)`}
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                          {quickSelectStudentsForLog.map(stu => (
                            <button
                              key={`qs_${stu.key}`}
                              type="button"
                              onClick={() => {
                                setLogStudentName(stu.studentName);
                                if (stu.grade && stu.grade !== '미지정') setLogGrade(stu.grade);
                                if (stu.classTime) setLogClassTime(stu.classTime);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                logStudentName === stu.studentName
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                              }`}
                            >
                              {stu.studentName} ({stu.grade})
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                        <input
                          type="text"
                          required
                          placeholder="학생 이름 *"
                          value={logStudentName}
                          onChange={(e) => setLogStudentName(e.target.value)}
                          className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                        />
                        <input
                          type="text"
                          placeholder="반 (예: 월수금3)"
                          value={logClassTime}
                          onChange={(e) => setLogClassTime(e.target.value)}
                          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">출결 상태</label>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => setLogAttendance('present')}
                              className={`py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                                logAttendance !== 'absent'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50'
                              }`}
                            >
                              출석
                            </button>
                            <button
                              type="button"
                              onClick={() => setLogAttendance('absent')}
                              className={`py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                                logAttendance === 'absent'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50'
                              }`}
                            >
                              결석
                            </button>
                          </div>
                        </div>
                        {logAttendance !== 'absent' ? (
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500">숙제 수행 체크 (○ / △ / ✕)</label>
                            {renderHomeworkSelector(logHomework, setLogHomework, true)}
                          </div>
                        ) : (
                          <div className="flex items-center h-[38px]">
                            {!editingLogId && (
                              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={logSyncMakeup}
                                  onChange={(e) => setLogSyncMakeup(e.target.checked)}
                                  className="rounded accent-rose-600"
                                />
                                결석·보강 자동 등록
                              </label>
                            )}
                          </div>
                        )}
                      </div>

                      {logAttendance === 'absent' ? (
                        <input
                          type="text"
                          placeholder="결석 사유 (예: 감기, 가족여행, 학교행사)"
                          value={logAbsenceReason}
                          onChange={(e) => setLogAbsenceReason(e.target.value)}
                          className="w-full px-3 py-2 bg-rose-50/70 border border-rose-300 rounded-lg text-sm font-semibold text-rose-900 focus:bg-white focus:outline-none focus:border-rose-500"
                        />
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="오늘 수업 진도"
                            value={logProgress}
                            onChange={(e) => setLogProgress(e.target.value)}
                            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                          <input
                            type="text"
                            placeholder="오늘의 숙제 (다음 시간 과제)"
                            value={logHomeworkNote}
                            onChange={(e) => setLogHomeworkNote(e.target.value)}
                            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                      )}

                      <textarea
                        rows={2}
                        placeholder={logAttendance === 'absent' ? '결석 관련 메모 및 특이사항 (선택)' : '수업 태도 및 특이사항'}
                        value={logAttitude}
                        onChange={(e) => setLogAttitude(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                      />

                      <div className="flex gap-2">
                        {editingLogId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLogId(null);
                              setLogStudentName('');
                              setLogProgress('');
                              setLogAttitude('');
                              setLogHomework('');
                              setLogHomeworkNote('');
                              setLogAttendance('present');
                              setLogAbsenceReason('');
                              setLogSyncMakeup(true);
                            }}
                            className="px-4 py-2.5 bg-slate-200 text-slate-700 rounded-xl text-sm font-bold"
                          >
                            취소
                          </button>
                        )}
                        <button type="submit" className={`flex-1 text-white font-bold py-2.5 rounded-xl text-sm ${logAttendance === 'absent' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                          {editingLogId ? '수정 내용 저장하기' : logAttendance === 'absent' ? '결석 기록 저장하기' : '일일 수업일지 저장하기'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setLogViewMode('student')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        logViewMode === 'student' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      학생별 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => setLogViewMode('date')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        logViewMode === 'date' ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      날짜별 보기
                    </button>
                  </div>
                  <input
                    type="date"
                    value={filterLogDate}
                    onChange={(e) => setFilterLogDate(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50"
                  />
                  {filterLogDate && (
                    <button type="button" onClick={() => setFilterLogDate('')} className="text-xs text-slate-500 underline">
                      전체날짜
                    </button>
                  )}
                  <select
                    value={filterLogTeacher}
                    onChange={(e) => setFilterLogTeacher(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50 font-semibold"
                  >
                    <option value="전체">전체 선생님</option>
                    {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                    {retiredStaffProfiles.length > 0 && (
                      <optgroup label="퇴직 선생님 (과거 기록)">
                        {retiredStaffProfiles.map(t => <option key={`ret_log_${t.name}`} value={t.name}>{t.name} (퇴직)</option>)}
                      </optgroup>
                    )}
                  </select>
                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50 font-semibold"
                  >
                    {grades.map(g => <option key={g} value={g}>{g === '전체' ? '전체 학년' : g}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end flex-wrap">
                  <div className="relative flex-1 sm:w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="학생·진도·숙제 검색..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  {logViewMode === 'student' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSetAllLogTeachersExpanded('mine')}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        내 일지만
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllLogTeachersExpanded('none')}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        모두 접기
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllLogTeachersExpanded('all')}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        모두 펼치기
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSetAllLogClassesCollapsed(true)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        모두 접기
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetAllLogClassesCollapsed(false)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        모두 펼치기
                      </button>
                    </>
                  )}
                </div>
              </div>

              {logViewMode === 'student' ? (
                filteredDailyLogs.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                    조건에 맞는 수업 일지가 없습니다.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groupedDailyLogsByTeacher.map((section) => {
                      const isMine = section.teacher === currentUser;
                      const forceExpand = filterLogTeacher !== '전체' || (Boolean(searchQuery.trim()) && section.totalLogs > 0);
                      const isExpanded = forceExpand || Boolean(expandedLogTeachers[section.teacher]);
                      const theme = getStaffTheme(section.teacher);

                      return (
                        <div key={`log_t_${section.teacher}`} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleExpandLogTeacher(section.teacher)}
                            className={`w-full px-4 py-3 flex items-center justify-between gap-2 text-left transition-colors ${
                              isExpanded ? 'bg-slate-50 border-b border-slate-200' : 'bg-white hover:bg-slate-50/80'
                            }`}
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${theme.badge}`}>
                                {section.teacher}
                              </span>
                              {retiredStaffNameSet.has(section.teacher) && (
                                <span className="px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                                  퇴직
                                </span>
                              )}
                              {isMine && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                                  내 일지
                                </span>
                              )}
                              <span className="text-xs font-bold text-slate-700">
                                학생 {section.studentCount}명
                              </span>
                              <span className="text-xs text-slate-400">
                                · 누적 {section.totalLogs}건
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 shrink-0">
                              {isExpanded ? <>접기 <ChevronUp className="w-4 h-4" /></> : <>펼치기 <ChevronDown className="w-4 h-4" /></>}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="p-3.5 space-y-4 bg-slate-50/50">
                              {section.classGroups.length === 0 ? (
                                <div className="py-6 text-center text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                                  등록된 수업 일지가 없습니다.
                                </div>
                              ) : (
                                section.classGroups.map((cg, cgIdx) => {
                                  const clsTheme = getClassBoxTheme(cg.className, cgIdx);
                                  return (
                                  <div key={`log_t_${section.teacher}_${cg.className}`} className="space-y-2">
                                    <div className="flex items-center justify-between px-1">
                                      <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${clsTheme.pill}`}>
                                        <span className={`w-2 h-2 rounded-full inline-block ${clsTheme.dot}`}></span>
                                        {cg.className}
                                        <span className="text-[11px] font-bold opacity-75">({cg.students.length}명)</span>
                                      </span>
                                      <span className="text-[11px] text-slate-400">학생 이름을 클릭하면 누적 일지 전체 보기</span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                                      {cg.students.map((stu) => {
                                        const latest = stu.latestLog;
                                        const latestIsAbsent = latest?.attendance === 'absent';
                                        const latestHwMark = latest ? normalizeHomeworkMark(latest.homework) : '';
                                        const hasHwSymbol = !latestIsAbsent && ['○', '△', '✕'].includes(latestHwMark);
                                        const absentCount = stu.logs.filter(l => l.attendance === 'absent').length;
                                        const presentCount = stu.logs.length - absentCount;
                                        return (
                                          <button
                                            key={`log_stu_${section.teacher}_${stu.key}`}
                                            type="button"
                                            onClick={() => setSelectedLogStudent({
                                              studentName: stu.studentName,
                                              grade: stu.grade,
                                              teacher: section.teacher,
                                              className: stu.className
                                            })}
                                            className={`p-3 rounded-xl border hover:shadow-sm transition-all text-left flex flex-col justify-between gap-1.5 group ${clsTheme.card}`}
                                          >
                                            <div className="flex items-center justify-between gap-1">
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span className="font-extrabold text-sm text-slate-900 group-hover:underline truncate">{stu.studentName}</span>
                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/90 text-slate-700 border border-slate-200/80 shrink-0">{stu.grade}</span>
                                              </div>
                                              <div className="flex items-center gap-1 shrink-0">
                                                {latestIsAbsent ? (
                                                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white">결석</span>
                                                ) : (
                                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">출석</span>
                                                )}
                                                {hasHwSymbol && renderHomeworkDisplayBadge(latest.homework)}
                                              </div>
                                            </div>
                                            {latestIsAbsent ? (
                                              <div className="text-[11px] font-semibold text-rose-700 truncate">
                                                결석{latest?.absenceReason ? `: ${latest.absenceReason}` : latest?.attitude ? `: ${latest.attitude}` : ''}
                                              </div>
                                            ) : latest?.progress ? (
                                              <div className="text-[11px] text-slate-700 truncate">
                                                {latest.progress}
                                              </div>
                                            ) : (
                                              <div className="text-[11px] text-slate-500 truncate">
                                                {latest?.homeworkNote || latest?.attitude || '기록 보기'}
                                              </div>
                                            )}
                                            <div className={`flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t ${clsTheme.divider}`}>
                                              <span>최근 {latest?.date ? latest.date.slice(5) : '-'}</span>
                                              <span className="flex items-center gap-1">
                                                {absentCount > 0 && <span className="font-extrabold text-rose-600">결석 {absentCount}</span>}
                                                <span className={`font-extrabold ${clsTheme.accent}`}>출석 {presentCount} ›</span>
                                              </span>
                                            </div>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : groupedDailyLogsByClass.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                  조건에 맞는 수업 일지가 없습니다.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedDailyLogsByClass.map((group, groupIdx) => {
                    const isClassCollapsed = Boolean(collapsedLogClasses[group.className]);
                    const clsTheme = getClassBoxTheme(group.className, groupIdx);
                    return (
                      <div key={group.className} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleCollapseLogClass(group.className)}
                          className="w-full px-4 py-3 bg-slate-800 text-white flex items-center justify-between gap-2 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full inline-block ${clsTheme.dot}`}></span>
                            <span className="font-extrabold text-sm">{group.className}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-200 font-semibold">
                              총 {group.logs.length}건
                            </span>
                          </div>
                          <span className="text-xs text-slate-300 flex items-center gap-1">
                            {isClassCollapsed ? <>펼치기 <ChevronDown className="w-4 h-4" /></> : <>접기 <ChevronUp className="w-4 h-4" /></>}
                          </span>
                        </button>

                        {!isClassCollapsed && (
                          <div className="p-3.5 space-y-4 bg-slate-50/60">
                            {group.dateGroups.map((dg) => {
                              const dateCollapseKey = `${group.className}__${dg.dateKey}`;
                              const isDateCollapsed = Boolean(collapsedLogDates[dateCollapseKey]);
                              return (
                                <div key={dateCollapseKey} className="space-y-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleCollapseLogDate(group.className, dg.dateKey)}
                                    className="w-full flex items-center justify-between px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                                  >
                                    <span className="flex items-center gap-1.5">
                                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                      {dg.dateKey} ({dg.logs.length}명)
                                    </span>
                                    <span>{isDateCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}</span>
                                  </button>

                                  {!isDateCollapsed && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                                      {dg.logs.map((log) => {
                                        const isAbsentLog = log.attendance === 'absent';
                                        return (
                                        <div key={log.id} className={`p-3.5 rounded-xl border shadow-2xs flex flex-col justify-between gap-2 ${isAbsentLog ? 'bg-rose-50/85 border-rose-300' : clsTheme.card}`}>
                                          <div className="space-y-1.5">
                                            <div className={`flex items-center justify-between gap-1 pb-1.5 border-b ${isAbsentLog ? 'border-rose-200/80' : clsTheme.divider}`}>
                                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                                <span className="font-extrabold text-sm text-slate-900 shrink-0">{log.studentName}</span>
                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{log.grade}</span>
                                                {isAbsentLog ? (
                                                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white shrink-0">결석</span>
                                                ) : (
                                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">출석</span>
                                                )}
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 text-slate-700 border border-slate-200/80 shrink-0">{log.teacher}</span>
                                              </div>
                                              <div className="flex items-center gap-1 shrink-0">
                                                {!isAbsentLog && ['○', '△', '✕'].includes(normalizeHomeworkMark(log.homework)) && renderHomeworkDisplayBadge(log.homework)}
                                                <button type="button" onClick={() => handleEditDailyLog(log)} className="p-1 text-slate-400 hover:text-indigo-600" title="수정">
                                                  <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                <button type="button" onClick={() => handleDeleteDailyLog(log.id)} className="p-1 text-slate-400 hover:text-red-500" title="삭제">
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            </div>
                                            {isAbsentLog && (
                                              <div className="text-xs font-bold text-rose-700">
                                                [결석]{log.absenceReason ? ` ${log.absenceReason}` : ' 결석 처리됨'}
                                              </div>
                                            )}
                                            {log.progress && (
                                              <div className="text-xs text-slate-800">
                                                <span className="font-bold text-indigo-700 mr-1">[진도]</span>{log.progress}
                                              </div>
                                            )}
                                            {(log.homeworkNote || (log.homework && !['○', '△', '✕'].includes(normalizeHomeworkMark(log.homework)))) && (
                                              <div className="text-xs text-slate-800">
                                                <span className="font-bold text-emerald-700 mr-1">[숙제]</span>
                                                {[log.homeworkNote, !['○', '△', '✕'].includes(normalizeHomeworkMark(log.homework)) ? log.homework : ''].filter(Boolean).join(' · ')}
                                              </div>
                                            )}
                                            {log.attitude && (
                                              <div className="text-xs text-slate-600 bg-white/80 p-2 rounded-lg border border-slate-200/70">
                                                {log.attitude}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'report' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-700" />
                  <h2 className="font-bold text-slate-900 text-base">월말 학습 보고서 자동 생성</h2>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-slate-50"
                  />
                  <span className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                    발송완료 {sentReportCount} / 전체 {baseMonthlyReportList.length}명
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {['전체', ...activeStaffNames, '미배정'].map(t => (
                    <button
                      key={`rep_t_${t}`}
                      type="button"
                      onClick={() => setReportTeacherFilter(t)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        reportTeacherFilter === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { k: '전체', label: `전체 (${baseMonthlyReportList.length})` },
                    { k: '미발송', label: `미발송 (${unsentReportCount})` },
                    { k: '발송완료', label: `발송완료 (${sentReportCount})` }
                  ].map(st => (
                    <button
                      key={`rep_s_${st.k}`}
                      type="button"
                      onClick={() => setReportSentFilter(st.k)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        reportSentFilter === st.k
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="학생 이름 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {grades.map(g => (
                    <button
                      key={`rep_g_${g}`}
                      type="button"
                      onClick={() => setGradeFilter(g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        gradeFilter === g ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {monthlyReportList.map((item) => {
                const currentText = editedMessages[item.draftId] !== undefined ? editedMessages[item.draftId] : item.defaultMessage;
                return (
                  <div
                    key={item.draftId}
                    className={`bg-white p-4 rounded-2xl border shadow-2xs space-y-3 ${
                      item.isSent ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-base text-slate-900">{item.studentName}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">{item.grade}</span>
                        {item.assignedTeacher && (
                          <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">담당: {item.assignedTeacher}</span>
                        )}
                        <span className="text-[11px] text-slate-500">수업일지 {item.logs.length}건 반영</span>
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer px-2.5 py-1 rounded-lg border bg-white hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={item.isSent}
                          onChange={() => handleToggleReportSent(item, currentText)}
                          className="rounded accent-emerald-600"
                        />
                        <span className={item.isSent ? 'text-emerald-700' : 'text-slate-600'}>
                          {item.isSent ? '발송완료' : '발송체크'}
                        </span>
                      </label>
                    </div>

                    <textarea
                      rows={9}
                      value={currentText}
                      onChange={(e) => setEditedMessages(prev => ({ ...prev, [item.draftId]: e.target.value }))}
                      className="w-full p-3 border border-slate-200 rounded-xl text-xs leading-relaxed bg-slate-50/70 focus:bg-white focus:outline-none focus:border-emerald-600"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveMonthlyDraft(item, currentText)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold"
                      >
                        {item.isSaved ? '수정 내용 저장' : '초안 저장'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(currentText);
                          showToast(`${item.studentName} 학생 월말 보고서가 복사되었습니다.`);
                        }}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />문자 복사
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'assign' && (
          <div className="space-y-5">
            <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setRosterStatusTab('active')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all ${
                    rosterStatusTab === 'active'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  재원생 명단 ({allRosterStudents.length}명)
                </button>
                <button
                  type="button"
                  onClick={() => setRosterStatusTab('paused')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all ${
                    rosterStatusTab === 'paused'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <PauseCircle className="w-4 h-4" />
                  휴원생 관리 ({pausedRosterStudents.length}명)
                </button>
                <button
                  type="button"
                  onClick={() => setRosterStatusTab('withdrawn')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all ${
                    rosterStatusTab === 'withdrawn'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <UserMinus className="w-4 h-4" />
                  퇴원생 관리 ({withdrawnRosterStudents.length}명)
                </button>
              </div>
              <span className="text-[11px] text-slate-500 px-2">
                {rosterStatusTab === 'active'
                  ? '휴원·퇴원 처리 시 삭제되지 않고 기존 기록이 보존되어 각 탭에서 따로 관리됩니다.'
                  : rosterStatusTab === 'paused'
                  ? '복원 버튼을 누르면 기존 담당선생님·반·교재·수업일지 그대로 재원생 명단으로 돌아옵니다.'
                  : '퇴원한 학생의 기존 기록이 보관되며, 재등록 시 [재원 복원]으로 바로 되돌릴 수 있습니다.'}
              </span>
            </div>

            {rosterStatusTab === 'active' ? (
              <>
            {isDirector && (
              <form onSubmit={handleRegisterNewStudent} className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-2xs space-y-3">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                  <UserPlus className="w-4 h-4 text-indigo-600" />신규 학생 등록
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="학생 이름"
                    value={regStudentName}
                    onChange={(e) => setRegStudentName(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-600"
                  />
                  <input
                    type="text"
                    placeholder="학교 (예: 상동초)"
                    value={regStudentSchool}
                    onChange={(e) => setRegStudentSchool(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                  />
                  <select
                    value={regStudentGrade}
                    onChange={(e) => setRegStudentGrade(e.target.value)}
                    className="sm:col-span-1 px-2 py-2 border border-slate-300 rounded-xl text-sm bg-white font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    {grades.filter(g => g !== '전체').map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <select
                    value={regStudentTeacher}
                    onChange={(e) => setRegStudentTeacher(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">담당 선생님</option>
                    {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input
                    type="text"
                    placeholder="반 (예: 월수금3)"
                    value={regStudentClass}
                    onChange={(e) => setRegStudentClass(e.target.value)}
                    className="sm:col-span-1 px-2.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                  />
                  <input
                    type="text"
                    placeholder="생년월일 (예: 2015-05-12)"
                    value={regStudentBirthDate}
                    onChange={(e) => setRegStudentBirthDate(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-xl text-sm shadow-2xs whitespace-nowrap"
                  >
                    + 신규 등록
                  </button>
                  <input
                    type="text"
                    placeholder="학부모 연락처 (예: 010-1234-5678)"
                    value={regStudentPhone}
                    onChange={(e) => setRegStudentPhone(e.target.value)}
                    className="sm:col-span-4 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                  />
                  <input
                    type="text"
                    placeholder="학생 메모 / 특이사항 (선택)"
                    value={regStudentMemo}
                    onChange={(e) => setRegStudentMemo(e.target.value)}
                    className="sm:col-span-8 px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </form>
            )}

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base flex-wrap">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  <span>
                    {isDirector ? `담당 선생님 · 반 배정 · 휴원·퇴원 관리 (전체 ${allRosterStudents.length}명)` : `전체 학생 명단 (전체 ${allRosterStudents.length}명)`}
                  </span>
                  {(gradeFilter !== '전체' || assignSchoolFilter !== '전체' || assignTeacherFilter !== '전체') && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-slate-900 text-white">
                      현재 표시 {filteredAssignStudents.length}명
                    </span>
                  )}
                </h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setAssignSortBy('name')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        assignSortBy === 'name' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      가나다순
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignSortBy('registered')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        assignSortBy === 'registered' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      등록일순
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignSortBy('grade')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        assignSortBy === 'grade' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      학년순
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignSortBy('school')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                        assignSortBy === 'school' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      학교별
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadRosterExcel(false)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-2xs transition-colors"
                    title="학교·학년·담당교사·수업반·생년월일이 포함된 엑셀(CSV) 파일 다운로드"
                  >
                    <Download className="w-3.5 h-3.5" />
                    엑셀 다운로드 ({filteredAssignStudents.length}명)
                  </button>
                  {filteredAssignStudents.length !== allRosterStudents.length && (
                    <button
                      type="button"
                      onClick={() => handleDownloadRosterExcel(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      전체 ({allRosterStudents.length}명)
                    </button>
                  )}
                  <span className="text-[11px] text-indigo-600 font-semibold">학생 이름 클릭 시 교재 확인</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { key: '전체', label: '전체', count: allRosterStudents.length },
                  ...activeStaffNames.map(t => ({ key: t, label: t, count: allRosterStudents.filter(s => s.assignedTeacher === t).length })),
                  ...retiredStaffProfiles
                    .map(t => ({ key: t.name, label: `${t.name} (퇴직)`, count: allRosterStudents.filter(s => s.assignedTeacher === t.name).length }))
                    .filter(tab => tab.count > 0),
                  { key: '미배정', label: '미배정', count: allRosterStudents.filter(s => !s.assignedTeacher).length }
                ].map(tab => (
                  <button
                    key={`assign_f_${tab.key}`}
                    type="button"
                    onClick={() => setAssignTeacherFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      assignTeacherFilter === tab.key
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label} ({tab.count}명)
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-sky-700 flex items-center gap-1 mr-0.5 shrink-0">
                  <School className="w-3.5 h-3.5" />학교별:
                </span>
                <button
                  type="button"
                  onClick={() => setAssignSchoolFilter('전체')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                    assignSchoolFilter === '전체'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-sky-50/70 text-sky-800 border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  전체 ({allRosterStudents.length})
                </button>
                {availableSchools.map(sch => {
                  const active = assignSchoolFilter === sch.name;
                  return (
                    <button
                      key={`assign_sch_${sch.name}`}
                      type="button"
                      onClick={() => setAssignSchoolFilter(active ? '전체' : sch.name)}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                          : sch.name === '미입력'
                          ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-sky-400 hover:text-sky-700'
                      }`}
                    >
                      {sch.name} ({sch.count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="학생 이름, 학교명, 연락처 또는 메모로 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {grades.map(g => {
                    const gradeCount = g === '전체'
                      ? allRosterStudents.length
                      : allRosterStudents.filter(s => s.grade === g).length;
                    return (
                      <button
                        key={`assign_g_${g}`}
                        type="button"
                        onClick={() => setGradeFilter(g)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                          gradeFilter === g ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {g} ({gradeCount})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div
                className="grid gap-2.5"
                style={{ gridTemplateColumns: 'repeat(5, minmax(210px, 1fr))' }}
              >
              {filteredAssignStudents.map((stu) => {
                const usingBooksCount = stu.items.filter(i => i.studyStatus !== 'completed').length;
                const cardTheme = getStaffCardTheme(stu.assignedTeacher);
                const staffBadgeTheme = getStaffTheme(stu.assignedTeacher);
                return (
                <div
                  key={`assign_row_${stu.key}`}
                  className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 transition-all shadow-2xs ${cardTheme.card}`}
                >
                  <div className="space-y-2">
                    <div className={`space-y-1.5 pb-2 border-b ${cardTheme.divider}`}>
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                          title="클릭하여 학생별 교재 확인 및 관리"
                          className="flex items-center gap-1.5 text-left group cursor-pointer flex-wrap"
                        >
                          <span className="font-extrabold text-slate-900 group-hover:text-indigo-600 group-hover:underline text-[15px] leading-tight whitespace-nowrap transition-colors">{stu.studentName}</span>
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/90 text-slate-700 border border-slate-200/80 font-bold shrink-0">{stu.grade}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                          title="학생별 교재 보기"
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 inline-flex items-center gap-0.5 border cursor-pointer transition-colors ${usingBooksCount > 0 ? 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50' : 'bg-white/70 text-slate-400 border-slate-200 hover:bg-white'}`}
                        >
                          <BookOpen className="w-2.5 h-2.5" />{stu.items.length}
                        </button>
                      </div>
                      {isDirector && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openPauseStudentModal(stu)}
                            title="휴원 처리 (데이터 보존 · 휴원생 관리로 이동)"
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white border border-amber-300 flex items-center gap-0.5 transition-colors"
                          >
                            <PauseCircle className="w-3 h-3" />휴원
                          </button>
                          <button
                            type="button"
                            onClick={() => openWithdrawStudentModal(stu)}
                            title="퇴원 처리 (데이터 보존 · 퇴원생 관리로 이동)"
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/90 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center gap-0.5 transition-colors"
                          >
                            <UserMinus className="w-3 h-3" />퇴원
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {isDirector ? (
                        <input
                          type="text"
                          key={`sch_${stu.key}_${stu.school}`}
                          defaultValue={stu.school || ''}
                          placeholder="학교 입력"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (stu.school || '')) {
                              handleUpdateStudentSchool(stu.studentName, stu.grade, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                          className="w-full px-2 py-1 text-xs font-semibold bg-white/90 text-slate-800 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const sch = (stu.school || '').trim() || '미입력';
                            setAssignSchoolFilter(assignSchoolFilter === sch ? '전체' : sch);
                          }}
                          title="클릭하여 같은 학교 학생만 보기"
                          className="px-2 py-1 text-xs rounded-lg bg-white/85 hover:bg-sky-100 text-slate-800 border border-slate-200 font-semibold truncate text-left transition-colors"
                        >
                          {stu.school || '학교 미입력'}
                        </button>
                      )}

                      {isDirector ? (
                        <input
                          type="text"
                          key={`cls_${stu.key}_${stu.classTime}`}
                          defaultValue={stu.classTime || ''}
                          placeholder="반 입력"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (stu.classTime || '')) {
                              handleUpdateStudentClass(stu.studentName, stu.grade, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                          className="w-full px-2 py-1 text-xs font-bold bg-white/90 text-emerald-800 border border-slate-200 rounded-lg focus:bg-white focus:border-emerald-500 focus:outline-none"
                        />
                      ) : (
                        <span className="px-2 py-1 text-xs rounded-lg bg-white/85 text-emerald-800 border border-slate-200 font-bold truncate">
                          {stu.classTime || '반 미지정'}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-white/90 border border-slate-200 rounded-lg focus-within:bg-white focus-within:border-indigo-500">
                        <span className="text-[11px] font-bold text-slate-400 shrink-0">📞 연락</span>
                        <input
                          type="text"
                          key={`phone_${stu.key}_${stu.parentPhone}`}
                          defaultValue={stu.parentPhone || ''}
                          placeholder="학부모 연락처"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (stu.parentPhone || '')) {
                              handleUpdateStudentParentPhone(stu.studentName, stu.grade, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                          className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-white/90 border border-slate-200 rounded-lg focus-within:bg-white focus-within:border-indigo-500">
                        <span className="text-[11px] font-bold text-slate-400 shrink-0">🎂 생일</span>
                        <input
                          type="text"
                          key={`birth_${stu.key}_${stu.birthDate}`}
                          defaultValue={stu.birthDate || ''}
                          placeholder="예: 2015-05-12"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (stu.birthDate || '')) {
                              handleUpdateStudentBirthDate(stu.studentName, stu.grade, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                          className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className={`px-2 py-1 border rounded-lg focus-within:bg-white focus-within:border-indigo-500 transition-colors ${
                        stu.memo ? 'bg-amber-50/75 border-amber-200' : 'bg-white/90 border-slate-200'
                      }`}>
                        <div className="text-[10px] font-bold text-slate-400 mb-0.5">📝 메모</div>
                        <textarea
                          rows={2}
                          key={`memo_${stu.key}_${stu.memo}`}
                          defaultValue={stu.memo || ''}
                          placeholder="특이사항·메모 입력 (바깥 클릭 시 저장)"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (stu.memo || '')) {
                              handleUpdateStudentMemo(stu.studentName, stu.grade, e.target.value);
                            }
                          }}
                          className="w-full text-xs font-medium text-slate-800 bg-transparent focus:outline-none resize-y leading-snug placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  {isDirector ? (
                    <div
                      className={`grid gap-1 pt-1.5 border-t ${cardTheme.divider}`}
                      style={{
                        gridTemplateColumns: activeStaffNames.length <= 5
                          ? `repeat(${Math.max(activeStaffNames.length, 1)}, minmax(0, 1fr))`
                          : 'repeat(3, minmax(0, 1fr))'
                      }}
                    >
                      {activeStaffNames.map(staff => {
                        const isAssigned = stu.assignedTeacher === staff;
                        return (
                          <button
                            key={`${stu.key}_btn_${staff}`}
                            type="button"
                            onClick={() => handleAssignTeacher(stu.studentName, stu.grade, isAssigned ? '' : staff)}
                            className={`py-1 px-0.5 rounded-md text-[11px] font-bold transition-colors truncate ${
                              isAssigned
                                ? cardTheme.activeBtn
                                : 'bg-white/85 text-slate-600 border border-slate-200 hover:bg-white'
                            }`}
                          >
                            {staff.replace('T', '')}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={`text-xs px-2 py-1 rounded-md border font-bold text-center ${stu.assignedTeacher ? staffBadgeTheme.badge : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      담당: {stu.assignedTeacher || '미배정'}
                    </div>
                  )}
                </div>
                );
              })}
              </div>
            </div>

            {isDirector && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
                <h3 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />엑셀 복사·붙여넣기로 담당 선생님·반·학교 일괄 배정
                </h3>
                <p className="text-xs text-slate-500">
                  엑셀에서 <strong>[학생명 / 학년 / 담당선생님 / 반 / 학교 / 생년월일]</strong> 열을 복사해 붙여넣으면 한 번에 반영됩니다. (생년월일은 선택)
                </p>
                <textarea
                  rows={4}
                  placeholder={"김서율	중1	원장	원장_화목3	상동중"}
                  value={assignPasteText}
                  onChange={(e) => setAssignPasteText(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50"
                />
                <button
                  type="button"
                  onClick={handleBulkAssignPaste}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
                >
                  일괄 배정 적용하기
                </button>
              </div>
            )}
              </>
            ) : rosterStatusTab === 'paused' ? (
              <div className="space-y-4">
                <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="font-extrabold text-amber-950 flex items-center gap-2 text-sm sm:text-base">
                      <PauseCircle className="w-5 h-5 text-amber-600" />
                      휴원생 관리 (총 {pausedRosterStudents.length}명)
                    </h2>
                    <p className="text-xs text-amber-800">
                      휴원 중인 학생은 재원생 명단·수업일지 일괄작성·시간표 배치에서 자동 제외되며, 기존 기록은 모두 보관됩니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="휴원생 이름·학교·사유 검색..."
                        value={pausedSearchQuery}
                        onChange={(e) => setPausedSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadPausedExcel}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-2xs shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />휴원생 엑셀 ({filteredPausedStudents.length}명)
                    </button>
                  </div>
                </div>

                {filteredPausedStudents.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-amber-300 p-12 text-center space-y-2">
                    <PauseCircle className="w-8 h-8 text-amber-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-600">
                      {pausedRosterStudents.length === 0 ? '현재 휴원 중인 학생이 없습니다.' : '검색 조건에 맞는 휴원생이 없습니다.'}
                    </p>
                    <p className="text-xs text-slate-400">
                      재원생 명단에서 학생 카드의 [휴원] 버튼을 누르면 이곳으로 이동해 따로 관리할 수 있습니다.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredPausedStudents.map(stu => {
                      const staffBadgeTheme = getStaffTheme(stu.assignedTeacher);
                      let returnDday = null;
                      if (stu.expectedReturnDate && /^\d{4}-\d{2}-\d{2}$/.test(stu.expectedReturnDate)) {
                        const todayD = new Date(`${getTodayStr()}T00:00:00`);
                        const retD = new Date(`${stu.expectedReturnDate}T00:00:00`);
                        if (!Number.isNaN(retD.getTime())) {
                          returnDday = Math.floor((retD.getTime() - todayD.getTime()) / (1000 * 60 * 60 * 24));
                        }
                      }
                      return (
                        <div
                          key={`paused_card_${stu.key}`}
                          className="bg-white rounded-2xl border-2 border-amber-200 p-4 shadow-2xs flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2 pb-2 border-b border-amber-100">
                              <button
                                type="button"
                                onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                                className="flex items-center gap-1.5 min-w-0 text-left group cursor-pointer"
                                title="클릭하여 학생별 교재 확인"
                              >
                                <span className="font-extrabold text-base text-slate-900 group-hover:text-indigo-600 group-hover:underline whitespace-nowrap">
                                  {stu.studentName}
                                </span>
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold shrink-0">
                                  {stu.grade}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold inline-flex items-center gap-0.5 shrink-0">
                                  <BookOpen className="w-2.5 h-2.5" />{stu.items.length}
                                </span>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                                  휴원중
                                </span>
                                {returnDday !== null && (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    returnDday <= 0
                                      ? 'bg-emerald-600 text-white'
                                      : returnDday <= 14
                                      ? 'bg-sky-100 text-sky-800 border border-sky-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {returnDday < 0 ? `복원일 +${Math.abs(returnDday)}일` : returnDday === 0 ? '오늘 복원예정' : `복원 D-${returnDday}`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              {stu.assignedTeacher && (
                                <span className={`px-2 py-0.5 rounded-md border font-bold ${staffBadgeTheme.badge}`}>
                                  기존 담임: {stu.assignedTeacher}
                                </span>
                              )}
                              {stu.school && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                                  {stu.school}
                                </span>
                              )}
                              {stu.classTime && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                  기존 반: {stu.classTime}
                                </span>
                              )}
                              {stu.birthDate && (
                                <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 font-semibold">
                                  🎂 {stu.birthDate}
                                </span>
                              )}
                            </div>

                            <div className="bg-amber-50/60 rounded-xl border border-amber-200/80 p-3 space-y-2 text-xs">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-amber-800 mb-0.5">휴원 시작일</label>
                                  {isDirector ? (
                                    <input
                                      type="date"
                                      key={`pd_${stu.key}_${stu.pauseDate}`}
                                      defaultValue={stu.pauseDate || ''}
                                      onBlur={(e) => {
                                        if (e.target.value !== (stu.pauseDate || '')) {
                                          handleUpdatePausedStudentInfo(stu, { pauseDate: e.target.value });
                                        }
                                      }}
                                      className="w-full px-2 py-1 bg-white border border-amber-200 rounded-lg text-xs font-semibold"
                                    />
                                  ) : (
                                    <div className="font-bold text-slate-800">{stu.pauseDate || '-'}</div>
                                  )}
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-amber-800 mb-0.5">복원 예정일</label>
                                  {isDirector ? (
                                    <input
                                      type="date"
                                      key={`pr_${stu.key}_${stu.expectedReturnDate}`}
                                      defaultValue={stu.expectedReturnDate || ''}
                                      onBlur={(e) => {
                                        if (e.target.value !== (stu.expectedReturnDate || '')) {
                                          handleUpdatePausedStudentInfo(stu, { expectedReturnDate: e.target.value });
                                        }
                                      }}
                                      className="w-full px-2 py-1 bg-white border border-amber-200 rounded-lg text-xs font-semibold"
                                    />
                                  ) : (
                                    <div className="font-bold text-slate-800">{stu.expectedReturnDate || '미정'}</div>
                                  )}
                                </div>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-amber-800 mb-0.5">휴원 사유 · 메모</label>
                                {isDirector ? (
                                  <input
                                    type="text"
                                    key={`pm_${stu.key}_${stu.pauseReason}`}
                                    defaultValue={stu.pauseReason || ''}
                                    placeholder="휴원 사유나 복원 관련 메모 입력"
                                    onBlur={(e) => {
                                      if (e.target.value.trim() !== (stu.pauseReason || '')) {
                                        handleUpdatePausedStudentInfo(stu, { pauseReason: e.target.value.trim() });
                                      }
                                    }}
                                    onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                                    className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs"
                                  />
                                ) : (
                                  <div className="text-slate-700">{stu.pauseReason || '메모 없음'}</div>
                                )}
                              </div>
                            </div>
                          </div>

                          {isDirector && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleRestorePausedStudent(stu)}
                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />재원 복원
                              </button>
                              <button
                                type="button"
                                onClick={() => openWithdrawStudentModal(stu)}
                                className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                              >
                                <UserMinus className="w-3.5 h-3.5" />퇴원
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="font-extrabold text-rose-950 flex items-center gap-2 text-sm sm:text-base">
                      <UserMinus className="w-5 h-5 text-rose-600" />
                      퇴원생 관리 (총 {withdrawnRosterStudents.length}명)
                    </h2>
                    <p className="text-xs text-rose-800">
                      퇴원 처리된 학생은 재원생 명단·수업일지·시간표 배치에서 자동 제외되며, 기존 교재·수업일지·연락처 기록이 모두 보관됩니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="퇴원생 이름·학교·사유 검색..."
                        value={withdrawnSearchQuery}
                        onChange={(e) => setWithdrawnSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-white border border-rose-200 rounded-xl text-xs focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadWithdrawnExcel}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-2xs shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />퇴원생 엑셀 ({filteredWithdrawnStudents.length}명)
                    </button>
                  </div>
                </div>

                {filteredWithdrawnStudents.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-rose-300 p-12 text-center space-y-2">
                    <UserMinus className="w-8 h-8 text-rose-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-600">
                      {withdrawnRosterStudents.length === 0 ? '등록된 퇴원생이 없습니다.' : '검색 조건에 맞는 퇴원생이 없습니다.'}
                    </p>
                    <p className="text-xs text-slate-400">
                      재원생 명단 또는 휴원생 관리에서 [퇴원] 버튼을 누르면 삭제되지 않고 이곳으로 이동해 따로 보관됩니다.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredWithdrawnStudents.map(stu => {
                      const staffBadgeTheme = getStaffTheme(stu.assignedTeacher);
                      return (
                        <div
                          key={`withdrawn_card_${stu.key}`}
                          className="bg-white rounded-2xl border-2 border-rose-200 p-4 shadow-2xs flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2 pb-2 border-b border-rose-100">
                              <button
                                type="button"
                                onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                                className="flex items-center gap-1.5 min-w-0 text-left group cursor-pointer"
                                title="클릭하여 기존 교재·기록 확인"
                              >
                                <span className="font-extrabold text-base text-slate-900 group-hover:text-indigo-600 group-hover:underline whitespace-nowrap">
                                  {stu.studentName}
                                </span>
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold shrink-0">
                                  {stu.grade}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold inline-flex items-center gap-0.5 shrink-0">
                                  <BookOpen className="w-2.5 h-2.5" />{stu.items.length}
                                </span>
                              </button>
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold shrink-0">
                                퇴원
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              {stu.assignedTeacher && (
                                <span className={`px-2 py-0.5 rounded-md border font-bold ${staffBadgeTheme.badge}`}>
                                  기존 담임: {stu.assignedTeacher}
                                </span>
                              )}
                              {stu.school && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                                  {stu.school}
                                </span>
                              )}
                              {stu.classTime && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                  기존 반: {stu.classTime}
                                </span>
                              )}
                              {stu.parentPhone && (
                                <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                                  📞 {stu.parentPhone}
                                </span>
                              )}
                              {stu.birthDate && (
                                <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 font-semibold">
                                  🎂 {stu.birthDate}
                                </span>
                              )}
                            </div>

                            <div className="bg-rose-50/60 rounded-xl border border-rose-200/80 p-3 space-y-2 text-xs">
                              <div>
                                <label className="block text-[10px] font-bold text-rose-800 mb-0.5">퇴원일</label>
                                {isDirector ? (
                                  <input
                                    type="date"
                                    key={`wd_${stu.key}_${stu.withdrawDate}`}
                                    defaultValue={stu.withdrawDate || ''}
                                    onBlur={(e) => {
                                      if (e.target.value !== (stu.withdrawDate || '')) {
                                        handleUpdateWithdrawnStudentInfo(stu, { withdrawDate: e.target.value });
                                      }
                                    }}
                                    className="w-full px-2 py-1 bg-white border border-rose-200 rounded-lg text-xs font-semibold"
                                  />
                                ) : (
                                  <div className="font-bold text-slate-800">{stu.withdrawDate || '-'}</div>
                                )}
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-rose-800 mb-0.5">퇴원 사유 · 메모</label>
                                {isDirector ? (
                                  <input
                                    type="text"
                                    key={`wm_${stu.key}_${stu.withdrawReason}`}
                                    defaultValue={stu.withdrawReason || ''}
                                    placeholder="퇴원 사유나 참고 메모 입력"
                                    onBlur={(e) => {
                                      if (e.target.value.trim() !== (stu.withdrawReason || '')) {
                                        handleUpdateWithdrawnStudentInfo(stu, { withdrawReason: e.target.value.trim() });
                                      }
                                    }}
                                    onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                                    className="w-full px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-xs"
                                  />
                                ) : (
                                  <div className="text-slate-700">{stu.withdrawReason || '메모 없음'}</div>
                                )}
                              </div>
                              {stu.memo && (
                                <div className="pt-1 border-t border-rose-200/70 text-[11px] text-slate-600">
                                  <span className="font-bold text-slate-700">기존 학생 메모:</span> {stu.memo}
                                </div>
                              )}
                            </div>
                          </div>

                          {isDirector && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleRestoreWithdrawnStudent(stu)}
                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />재원 복원
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePermanentDeleteStudent(stu.studentName, stu.grade)}
                                title="모든 기록 영구 삭제 (복구 불가)"
                                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white border border-slate-200 hover:border-rose-600 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />영구 삭제
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'staff_hr' && isDirector && (
          <StaffHrPage
            db={db}
            isDirector={isDirector}
            onClose={() => setActiveTab(prevTabBeforeStaffHr || 'notices')}
            showToast={showToast}
            pins={pins}
            onOpenPinModal={() => setShowPinModal(true)}
            staffProfiles={staffProfiles}
            activeStaffProfiles={activeStaffProfiles}
            retiredStaffProfiles={retiredStaffProfiles}
            activeStaffNames={activeStaffNames}
            STAFF_COLOR_PALETTES={STAFF_COLOR_PALETTES}
            STAFF_PALETTE_MAP={STAFF_PALETTE_MAP}
            prospectiveDraftTeachers={prospectiveDraftTeachers}
            staffWorkloadStats={staffWorkloadStats}
            newStaffName={newStaffName}
            setNewStaffName={setNewStaffName}
            newStaffColor={newStaffColor}
            setNewStaffColor={setNewStaffColor}
            newStaffPin={newStaffPin}
            setNewStaffPin={setNewStaffPin}
            newStaffLinkDraft={newStaffLinkDraft}
            setNewStaffLinkDraft={setNewStaffLinkDraft}
            editingStaffPinName={editingStaffPinName}
            setEditingStaffPinName={setEditingStaffPinName}
            editingStaffPinValue={editingStaffPinValue}
            setEditingStaffPinValue={setEditingStaffPinValue}
            editingStaffColorName={editingStaffColorName}
            setEditingStaffColorName={setEditingStaffColorName}
            handoverFromTeacher={handoverFromTeacher}
            setHandoverFromTeacher={setHandoverFromTeacher}
            handoverToTeacher={handoverToTeacher}
            setHandoverToTeacher={setHandoverToTeacher}
            handoverIncludeStudents={handoverIncludeStudents}
            setHandoverIncludeStudents={setHandoverIncludeStudents}
            handoverIncludeMakeups={handoverIncludeMakeups}
            setHandoverIncludeMakeups={setHandoverIncludeMakeups}
            handoverIncludeWaitlist={handoverIncludeWaitlist}
            setHandoverIncludeWaitlist={setHandoverIncludeWaitlist}
            handoverBusy={handoverBusy}
            handleAddStaff={handleAddStaff}
            handleMoveStaffOrder={handleMoveStaffOrder}
            handleChangeStaffColor={handleChangeStaffColor}
            handleSaveStaffPin={handleSaveStaffPin}
            handleRetireStaff={handleRetireStaff}
            handleRestoreStaff={handleRestoreStaff}
            handleBulkHandoverStudents={handleBulkHandoverStudents}
            accountSubTab={staffModalTab}
            setAccountSubTab={setStaffModalTab}
          />
        )}

        {activeTab === 'academy_expenses' && isDirector && (
          <AcademyExpensePage
            db={db}
            isDirector={isDirector}
            onClose={() => setActiveTab(prevTabBeforeStaffHr || 'notices')}
            onOpenStaffHr={() => openStaffManageModal('active')}
            showToast={showToast}
          />
        )}

        {activeTab === 'exam_scores' && (
          <ExamManagementPage
            db={db}
            isDirector={isDirector}
            activeStaffNames={activeStaffNames}
            allRosterStudents={allRosterStudents}
            showToast={showToast}
          />
        )}
      </main>

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold truncate">{lightboxImage.title}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const { url } = dataUrlToBlobUrl(lightboxImage.src);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = lightboxImage.fileName || 'image.jpg';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />저장
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="p-1 rounded-lg hover:bg-white/15 text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center overflow-auto">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                className="max-h-[75vh] max-w-full object-contain rounded-lg shadow-sm bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {withdrawModalStudent && isDirector && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setWithdrawModalStudent(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 border border-rose-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-rose-100">
              <h3 className="font-extrabold text-base text-rose-950 flex items-center gap-1.5">
                <UserMinus className="w-5 h-5 text-rose-600" />
                학생 퇴원 처리
              </h3>
              <button type="button" onClick={() => setWithdrawModalStudent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-3 text-xs space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>{withdrawModalStudent.studentName}</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-rose-200 text-[11px]">{withdrawModalStudent.grade}</span>
                {withdrawModalStudent.school && <span className="text-slate-600 font-semibold">· {withdrawModalStudent.school}</span>}
              </div>
              <div className="text-rose-900">
                기존 담임: <strong>{withdrawModalStudent.assignedTeacher || '미배정'}</strong> · 기존 반: <strong>{withdrawModalStudent.classTime || '미지정'}</strong>
              </div>
              <p className="text-[11px] text-rose-800 pt-0.5">
                * 바로 삭제되지 않고 [퇴원생 관리] 탭으로 이동하며, 기존 교재·수업일지·연락처 기록이 모두 보관됩니다. 재등록 시 언제든 복원할 수 있습니다.
              </p>
            </div>

            <form onSubmit={handleConfirmWithdrawStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">퇴원일 *</label>
                <input
                  type="date"
                  required
                  value={withdrawDateInput}
                  onChange={(e) => setWithdrawDateInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">퇴원 사유 · 메모 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 이사, 졸업, 시간표 불일치, 개인 사정 등"
                  value={withdrawReasonInput}
                  onChange={(e) => setWithdrawReasonInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  autoFocus
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-xs"
                >
                  퇴원생 관리로 이동하기
                </button>
                <button
                  type="button"
                  onClick={() => setWithdrawModalStudent(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pauseModalStudent && isDirector && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setPauseModalStudent(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 border border-amber-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-amber-100">
              <h3 className="font-extrabold text-base text-amber-950 flex items-center gap-1.5">
                <PauseCircle className="w-5 h-5 text-amber-500" />
                학생 휴원 처리
              </h3>
              <button type="button" onClick={() => setPauseModalStudent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-xs space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>{pauseModalStudent.studentName}</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-amber-200 text-[11px]">{pauseModalStudent.grade}</span>
                {pauseModalStudent.school && <span className="text-slate-600 font-semibold">· {pauseModalStudent.school}</span>}
              </div>
              <div className="text-amber-900">
                기존 담임: <strong>{pauseModalStudent.assignedTeacher || '미배정'}</strong> · 기존 반: <strong>{pauseModalStudent.classTime || '미지정'}</strong>
              </div>
              <p className="text-[11px] text-amber-800 pt-0.5">
                * 모든 교재·수업일지 기록이 보존되며, 언제든 [휴원생 관리]에서 재원 복원할 수 있습니다.
              </p>
            </div>

            <form onSubmit={handleConfirmPauseStudent} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">휴원 시작일 *</label>
                  <input
                    type="date"
                    required
                    value={pauseDateInput}
                    onChange={(e) => setPauseDateInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">복원 예정일 (선택)</label>
                  <input
                    type="date"
                    value={pauseReturnDateInput}
                    onChange={(e) => setPauseReturnDateInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">휴원 사유 · 메모 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 겨울방학 어학연수, 개인 사정, 3월 복원 예정 등"
                  value={pauseReasonInput}
                  onChange={(e) => setPauseReasonInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  autoFocus
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-xs"
                >
                  휴원 처리하기
                </button>
                <button
                  type="button"
                  onClick={() => setPauseModalStudent(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPinModal && isDirector && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowPinModal(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-indigo-600" />접속 비밀번호 변경
              </h3>
              <button type="button" onClick={() => setShowPinModal(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePins} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">원장 비밀번호 (현재: {pins.directorPin})</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="새 원장 비밀번호"
                  value={newDirectorPin}
                  onChange={(e) => setNewDirectorPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">선생님 공용 비밀번호 (현재: {pins.teacherPin})</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="새 선생님 비밀번호"
                  value={newTeacherPin}
                  onChange={(e) => setNewTeacherPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  개별 비밀번호가 설정되지 않은 선생님에게 적용됩니다.
                </p>
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-sm">
                저장하기
              </button>
            </form>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">선생님별 개별 비밀번호 설정</span>
              <button
                type="button"
                onClick={() => { setShowPinModal(false); openStaffManageModal('active'); }}
                className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                선생님 관리 열기 →
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedStudent(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const stuItems = textbookRecords
                .filter(r => r.studentName === selectedStudent.name && r.grade === selectedStudent.grade)
                .sort((a, b) => (a.studyStatus === 'completed' ? 1 : 0) - (b.studyStatus === 'completed' ? 1 : 0));
              const usingCount = stuItems.filter(i => i.studyStatus !== 'completed').length;
              const completedCount = stuItems.filter(i => i.studyStatus === 'completed').length;
              return (
                <>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-indigo-600" />
                        <h3 className="font-extrabold text-lg text-slate-900">{selectedStudent.name}</h3>
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">{selectedStudent.grade}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span className="text-emerald-700 font-bold">사용 중 {usingCount}권</span>
                        <span>·</span>
                        <span className="text-slate-500 font-semibold">사용 완료 {completedCount}권</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => setSelectedStudent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {stuItems.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-400">등록된 교재 내역이 없습니다.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {stuItems.map(item => (
                        <div key={`modal_bk_${item.id}`} className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${item.studyStatus === 'completed' ? 'border-slate-200 bg-slate-50/50 opacity-80' : 'border-indigo-200/80 bg-indigo-50/30'}`}>
                          <div>
                            <div className={`font-bold text-sm ${item.studyStatus === 'completed' ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{item.bookTitle}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {(item.price || 0).toLocaleString()}원 · {item.paymentStatus === 'paid' ? '입금완료' : '입금대기'}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleStudyStatus(item)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                item.studyStatus === 'completed'
                                  ? 'bg-slate-200 text-slate-700 border-slate-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {item.studyStatus === 'completed' ? '사용완료' : '사용중'}
                            </button>
                            {isDirector && (
                              <button
                                type="button"
                                onClick={() => togglePaymentStatus(item)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                  item.paymentStatus === 'paid' ? 'bg-amber-300 text-amber-950' : 'bg-orange-500 text-white'
                                }`}
                              >
                                {item.paymentStatus === 'paid' ? '입금완료' : '입금대기'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {selectedLogStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedLogStudent(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl flex flex-col max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const stuLogs = dailyLogs
                .filter(l => {
                  const nameMatch = (l.studentName || '').trim() === selectedLogStudent.studentName;
                  const gradeMatch = !selectedLogStudent.grade || selectedLogStudent.grade === '미지정' || (l.grade || '미지정') === selectedLogStudent.grade;
                  if (!nameMatch || !gradeMatch) return false;
                  if (filterLogDate && l.date !== filterLogDate) return false;
                  return true;
                })
                .sort((a, b) => {
                  const dateCmp = (b.date || '').localeCompare(a.date || '');
                  if (dateCmp !== 0) return dateCmp;
                  return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
                });

              const hwCounts = { '○': 0, '△': 0, '✕': 0 };
              let absentTotal = 0;
              stuLogs.forEach(l => {
                if (l.attendance === 'absent') {
                  absentTotal += 1;
                } else {
                  const mk = normalizeHomeworkMark(l.homework);
                  if (hwCounts[mk] !== undefined) hwCounts[mk] += 1;
                }
              });
              const presentTotal = stuLogs.length - absentTotal;
              const theme = getStaffTheme(selectedLogStudent.teacher);

              return (
                <>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 shrink-0">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-lg text-slate-900">{selectedLogStudent.studentName}</h3>
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">{selectedLogStudent.grade}</span>
                        {selectedLogStudent.className && selectedLogStudent.className !== '반 미지정' && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">{selectedLogStudent.className}</span>
                        )}
                        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${theme.badge}`}>{selectedLogStudent.teacher}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        <span className="font-bold text-slate-700">총 {stuLogs.length}회</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">출석 {presentTotal}</span>
                        <span className={`px-1.5 py-0.5 rounded border font-bold ${absentTotal > 0 ? 'bg-rose-100 text-rose-700 border-rose-300' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>결석 {absentTotal}</span>
                        <span>·</span>
                        <span className="text-emerald-700 font-bold">○ {hwCounts['○']}</span>
                        <span className="text-amber-700 font-bold">△ {hwCounts['△']}</span>
                        <span className="text-rose-700 font-bold">✕ {hwCounts['✕']}</span>
                        {filterLogDate && <span className="text-indigo-600 font-semibold">({filterLogDate} 필터 적용중)</span>}
                      </div>
                    </div>
                    <button type="button" onClick={() => setSelectedLogStudent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-3 overflow-y-auto space-y-2.5 pr-1">
                    {stuLogs.length === 0 ? (
                      <div className="text-center py-10 text-xs text-slate-400">표시할 수업 일지가 없습니다.</div>
                    ) : (
                      stuLogs.map((log) => {
                        const isAbsentLog = log.attendance === 'absent';
                        const hwMark = normalizeHomeworkMark(log.homework);
                        const hasHwSymbol = !isAbsentLog && ['○', '△', '✕'].includes(hwMark);
                        return (
                          <div key={`stu_modal_log_${log.id}`} className={`p-3.5 rounded-xl border space-y-2 ${isAbsentLog ? 'border-rose-300 bg-rose-50/75' : 'border-slate-200 bg-slate-50/60'}`}>
                            <div className={`flex items-center justify-between gap-2 pb-1.5 border-b ${isAbsentLog ? 'border-rose-200/80' : 'border-slate-200/70'}`}>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-xs text-slate-800 flex items-center gap-1">
                                  <Calendar className={`w-3.5 h-3.5 ${isAbsentLog ? 'text-rose-600' : 'text-emerald-600'}`} />
                                  {log.date || '날짜 미지정'}
                                </span>
                                {isAbsentLog ? (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">결석</span>
                                ) : (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">출석</span>
                                )}
                                {log.teacher && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">{log.teacher}</span>
                                )}
                                {log.classTime && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white text-slate-500 border border-slate-200">{log.classTime}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {hasHwSymbol && renderHomeworkDisplayBadge(log.homework)}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedLogStudent(null);
                                    handleEditDailyLog(log);
                                  }}
                                  className="p-1 text-slate-400 hover:text-indigo-600"
                                  title="수정"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDailyLog(log.id)}
                                  className="p-1 text-slate-400 hover:text-red-500"
                                  title="삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {isAbsentLog && (
                              <div className="text-xs font-bold text-rose-700 leading-relaxed">
                                <span className="mr-1">[결석 사유]</span>{log.absenceReason || '사유 미입력'}
                              </div>
                            )}
                            {log.progress && (
                              <div className="text-xs text-slate-800 leading-relaxed">
                                <span className="font-bold text-indigo-700 mr-1">[진도]</span>{log.progress}
                              </div>
                            )}
                            {(log.homeworkNote || (!isAbsentLog && log.homework && !hasHwSymbol)) && (
                              <div className="text-xs text-slate-800 leading-relaxed">
                                <span className="font-bold text-emerald-700 mr-1">[숙제]</span>
                                {[log.homeworkNote, !isAbsentLog && !hasHwSymbol ? log.homework : ''].filter(Boolean).join(' · ')}
                              </div>
                            )}
                            {log.attitude && (
                              <div className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200/80 leading-relaxed">
                                {log.attitude}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {selectedMakeup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedMakeup(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {selectedMakeup.studentName} ({selectedMakeup.grade}) 보강 관리
                </h3>
                <p className="text-xs text-rose-600 font-semibold mt-0.5">
                  결석일: {selectedMakeup.absenceDate} {selectedMakeup.absenceReason ? `(${selectedMakeup.absenceReason})` : ''}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedMakeup(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const draft = getMakeupDraftFields(selectedMakeup);
              return (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 일시</label>
                    <input
                      type="text"
                      placeholder="예: 12/10(목) 5:10"
                      value={draft.makeupDateTime}
                      onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupDateTime', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 담당 선생님</label>
                    <select
                      value={draft.makeupTeacher}
                      onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupTeacher', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                    >
                      {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                      {draft.makeupTeacher && !activeStaffNames.includes(draft.makeupTeacher) && (
                        <option value={draft.makeupTeacher}>{draft.makeupTeacher} (퇴직)</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label>
                    <textarea
                      rows={2}
                      placeholder="보강할 진도나 테스트 내용"
                      value={draft.makeupContent}
                      onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupContent', e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteMakeup(selectedMakeup.id)}
                      className="px-3 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold"
                    >
                      기록 삭제
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSaveMakeupSchedule(selectedMakeup)}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                      >
                        일정 저장
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCompleteMakeup(selectedMakeup)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                      >
                        보강 완료
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {showBlockModal && isDirector && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowBlockModal(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                {editingBlockId ? '수업 블록 수정' : '새 수업 블록 추가'}
                <span className="ml-2 text-xs font-bold text-indigo-600">
                  ({isDraftTimetableActive ? `🔒 예비 · ${ttTeacher}` : activeCustomTtSet ? `${activeCustomTtSet.name} · ${ttTeacher}` : ttTeacher})
                </span>
              </h3>
              <button type="button" onClick={() => setShowBlockModal(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTimetableBlock} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">요일 선택 (복수 선택 가능)</label>
                <div className="grid grid-cols-6 gap-1.5">
                  {WEEKDAYS.map(d => {
                    const active = blockDays.includes(d.key);
                    return (
                      <button
                        key={`blk_d_${d.key}`}
                        type="button"
                        onClick={() => setBlockDays(active ? blockDays.filter(k => k !== d.key) : [...blockDays, d.key])}
                        className={`py-2 rounded-lg text-xs font-bold border ${
                          active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {d.ko}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">수업 시간</label>
                  <input
                    type="text"
                    placeholder="예: 3:00-4:20"
                    value={blockTimeStr}
                    onChange={(e) => setBlockTimeStr(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">반/학년 라벨</label>
                  <input
                    type="text"
                    placeholder="예: 초5, 중1"
                    value={blockLabel}
                    onChange={(e) => setBlockLabel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">배경 색상</label>
                <div className="flex gap-2 flex-wrap">
                  {BLOCK_COLORS.map(c => (
                    <button
                      key={`blk_c_${c.key}`}
                      type="button"
                      onClick={() => setBlockColor(c.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                        blockColor === c.key ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200'
                      } ${c.bg}`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />{c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/35 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowBlockStudentPicker(!showBlockStudentPicker)}
                  className="w-full px-3.5 py-2.5 bg-indigo-50/90 hover:bg-indigo-100/70 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="text-xs font-extrabold text-indigo-950">
                      전체 학생 · 대기학생 리스트에서 클릭해 넣기
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                      배치 {timetablePickerData.totalPlaced}/{timetablePickerData.totalCount}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      미배치 {timetablePickerData.totalUnplaced}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-indigo-700 flex items-center gap-0.5 shrink-0">
                    {showBlockStudentPicker ? <>접기 <ChevronUp className="w-4 h-4" /></> : <>열기 <ChevronDown className="w-4 h-4" /></>}
                  </span>
                </button>

                {showBlockStudentPicker && (
                  <div className="p-3 space-y-2.5 bg-white">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="relative flex-1 min-w-[140px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="학생 이름 검색..."
                          value={blockPickerSearch}
                          onChange={(e) => setBlockPickerSearch(e.target.value)}
                          className="w-full pl-8 pr-6 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-indigo-500"
                        />
                        {blockPickerSearch && (
                          <button
                            type="button"
                            onClick={() => setBlockPickerSearch('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setBlockPickerOnlyUnplaced(!blockPickerOnlyUnplaced)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border whitespace-nowrap transition-colors ${
                          blockPickerOnlyUnplaced
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        미배치만 ({timetablePickerData.totalUnplaced})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const allOpen = timetablePickerData.groups.every(g => expandedTtPickerGroups[g.groupName]);
                          if (allOpen) {
                            setExpandedTtPickerGroups({});
                          } else {
                            const next = {};
                            timetablePickerData.groups.forEach(g => { next[g.groupName] = true; });
                            setExpandedTtPickerGroups(next);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap"
                      >
                        {timetablePickerData.groups.every(g => expandedTtPickerGroups[g.groupName]) ? '모두 접기' : '모두 열기'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[10px] font-bold text-slate-500 px-0.5">
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-indigo-600 inline-block"></span>이 블록 포함</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-100 border border-emerald-400 inline-block"></span>다른 시간표 배치됨</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-100 border border-amber-400 inline-block"></span>타선생님 배치(중복주의)</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-white border border-rose-400 inline-block"></span>미배치(빠짐)</span>
                    </div>

                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {timetablePickerData.groups.map(grp => {
                        const q = blockPickerSearch.trim();
                        const visibleItems = grp.items.filter(stu => {
                          if (q && !stu.studentName.includes(q) && !stu.token.includes(q)) return false;
                          if (blockPickerOnlyUnplaced && stu.isPlacedAnywhere && !stu.inCurrentBlock) return false;
                          return true;
                        });
                        if (q && visibleItems.length === 0) return null;

                        const isOpen = Boolean(q) || blockPickerOnlyUnplaced || Boolean(expandedTtPickerGroups[grp.groupName]);
                        const gBadge = grp.groupName === '대기학생'
                          ? 'bg-purple-100 text-purple-900 border-purple-300'
                          : getStaffTheme(grp.groupName).badge;

                        return (
                          <div key={`tt_pick_grp_${grp.groupName}`} className="rounded-xl border border-slate-200 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setExpandedTtPickerGroups(prev => ({ ...prev, [grp.groupName]: !prev[grp.groupName] }))}
                              className="w-full px-3 py-1.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 text-left"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${gBadge}`}>
                                  {grp.groupName}
                                </span>
                                <span className="text-[11px] font-bold text-slate-600">
                                  배치 {grp.placedCount}/{grp.items.length}
                                </span>
                                {grp.unplacedCount > 0 && (
                                  <span className="text-[10px] font-extrabold text-rose-600">
                                    (미배치 {grp.unplacedCount})
                                  </span>
                                )}
                              </div>
                              <span className="text-slate-400">
                                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </span>
                            </button>

                            {isOpen && (
                              <div className="p-2 bg-white flex flex-wrap gap-1.5">
                                {visibleItems.length === 0 ? (
                                  <span className="text-[11px] text-slate-400 px-1">표시할 학생이 없습니다.</span>
                                ) : (
                                  visibleItems.map(stu => {
                                    const placedElsewhere = stu.placements.length > 0;
                                    const hasOtherTeacher = stu.otherTeacherPlacements.length > 0;
                                    const tipText = stu.inCurrentBlock
                                      ? '이 블록에 포함됨 (클릭 시 제외)'
                                      : placedElsewhere
                                      ? `이미 배치됨: ${stu.placements.map(p => p.label).join(' / ')} (클릭 시 이 블록에도 추가)`
                                      : '미배치 학생 (클릭 시 이 블록에 추가)';

                                    const btnStyle = stu.inCurrentBlock
                                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                                      : hasOtherTeacher
                                      ? 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200/80'
                                      : placedElsewhere
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                      : 'bg-white text-slate-800 border-rose-300 hover:border-indigo-500 hover:bg-indigo-50/50';

                                    return (
                                      <button
                                        key={`tt_pick_stu_${stu.id}`}
                                        type="button"
                                        onClick={() => handleToggleStudentInBlock(stu)}
                                        title={tipText}
                                        className={`px-2 py-1 rounded-lg text-xs font-bold border transition-all inline-flex items-center gap-1 ${btnStyle}`}
                                      >
                                        {stu.inCurrentBlock && <Check className="w-3 h-3 shrink-0" />}
                                        <span>{stu.token}</span>
                                        {stu.isWaitlist && (
                                          <span className={`text-[9px] px-1 rounded font-extrabold ${stu.inCurrentBlock ? 'bg-white/25 text-white' : 'bg-purple-100 text-purple-800'}`}>
                                            대기
                                          </span>
                                        )}
                                        {!stu.inCurrentBlock && placedElsewhere && (
                                          <span className={`text-[9px] px-1 rounded font-extrabold ${hasOtherTeacher ? 'bg-amber-300/80 text-amber-950' : 'bg-emerald-200/80 text-emerald-900'}`}>
                                            {hasOtherTeacher ? '타T' : `${stu.placements.length}곳`}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-600">학생 명단 (위 리스트 클릭 시 자동 입력 · 직접 수정도 가능)</label>
                  {blockStudentsText.trim() && (
                    <button
                      type="button"
                      onClick={() => setBlockStudentsText('')}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      명단 비우기
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  placeholder="위 학생 리스트에서 클릭하거나 직접 입력하세요 (예: 우채인5, 김서율1)"
                  value={blockStudentsText}
                  onChange={(e) => setBlockStudentsText(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-semibold"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                {editingBlockId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteTimetableBlock(editingBlockId)}
                    className="px-3 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold"
                  >
                    블록 삭제
                  </button>
                ) : <div />}
                <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">
                  저장하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {enrollingWaitItem && isDirector && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setEnrollingWaitItem(null)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                {enrollingWaitItem.studentName} ({enrollingWaitItem.grade}) 정식 등록
              </h3>
              <button type="button" onClick={() => setEnrollingWaitItem(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmEnrollStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님 배정</label>
                <select
                  value={enrollTeacher}
                  onChange={(e) => setEnrollTeacher(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                >
                  <option value="">미배정 (나중에 선택)</option>
                  {activeStaffNames.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">수업 반 입력</label>
                <input
                  type="text"
                  placeholder="예: 월수금3"
                  value={enrollClass}
                  onChange={(e) => setEnrollClass(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">
                정식 학생 명단으로 이동하기
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedPublicEvent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedPublicEvent(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const cat = getDirectorCategory(selectedPublicEvent.category);
              const isMultiDay = selectedPublicEvent.endDate && selectedPublicEvent.endDate > selectedPublicEvent.startDate;
              return (
                <>
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${cat.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`}></span>
                        {cat.label}
                      </span>
                      <h3 className="font-extrabold text-base text-slate-900">{selectedPublicEvent.title}</h3>
                    </div>
                    <button type="button" onClick={() => setSelectedPublicEvent(null)} className="p-1 text-slate-400 hover:text-slate-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="font-bold">
                        {isMultiDay
                          ? `${selectedPublicEvent.startDate} ~ ${selectedPublicEvent.endDate}`
                          : selectedPublicEvent.startDate}
                      </span>
                      {selectedPublicEvent.timeText && (
                        <span className="font-bold text-indigo-700">· {selectedPublicEvent.timeText}</span>
                      )}
                    </div>
                    {selectedPublicEvent.memo ? (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 whitespace-pre-wrap leading-relaxed text-slate-700">
                        {selectedPublicEvent.memo}
                      </div>
                    ) : (
                      <div className="text-slate-400">추가 메모가 없습니다.</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPublicEvent(null)}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
                  >
                    닫기
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {showBirthdayPopup && todayBirthdayStudents.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowBirthdayPopup(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 border-2 border-pink-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-pink-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center text-xl shrink-0">
                  🎂
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">오늘의 생일 학생 안내</h3>
                  <p className="text-xs text-pink-600 font-bold">
                    {getTodayStr().slice(5).replace('-', '월 ')}일 · 총 {todayBirthdayStudents.length}명
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setShowBirthdayPopup(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto">
              {todayBirthdayStudents.map((stu) => {
                const sg = formatStudentSchoolGrade(stu.school, stu.grade);
                const tTheme = getStaffTheme(stu.assignedTeacher);
                return (
                  <div key={`bday_pop_${stu.key}`} className="p-3.5 rounded-xl bg-pink-50/80 border border-pink-200 space-y-1.5">
                    <div className="text-sm font-extrabold text-slate-900">
                      🎉 <span className="text-pink-700">{stu.studentName}{sg ? `(${sg})` : ''}</span> 학생의 생일입니다!
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      {stu.assignedTeacher && (
                        <span className={`px-2 py-0.5 rounded-md border font-bold ${tTheme.badge}`}>
                          담당: {stu.assignedTeacher}
                        </span>
                      )}
                      {stu.classTime && (
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold">
                          {stu.classTime}
                        </span>
                      )}
                      {stu.birthDate && (
                        <span className="text-slate-500 font-semibold">({stu.birthDate})</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowBirthdayPopup(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-sm font-bold shadow-2xs"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {isDirector && showDirEventModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowDirEventModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-violet-600" />
                {editingDirEventId ? '원장 일정 수정' : '원장 새 일정 등록'}
              </h3>
              <button type="button" onClick={() => setShowDirEventModal(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDirEvent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">카테고리 (색상 구분 · 🔒 원장 전용)</label>
                <div className="flex flex-wrap gap-1.5">
                  {DIRECTOR_EVENT_CATEGORIES.map((cat) => {
                    const active = dirEventCategory === cat.key;
                    return (
                      <button
                        key={`dcal_cat_${cat.key}`}
                        type="button"
                        onClick={() => setDirEventCategory(cat.key)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all ${
                          active ? cat.activeBtn : cat.idleBtn
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : cat.dot}`}></span>
                        {cat.directorOnly && <Lock className="w-3 h-3" />}
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">일정 제목 *</label>
                <input
                  type="text"
                  required
                  placeholder="예: 김민수 레벨테스트, 겨울방학, 상동중 기말고사"
                  value={dirEventTitle}
                  onChange={(e) => setDirEventTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold focus:outline-none focus:border-violet-600"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">시작일</label>
                  <input
                    type="date"
                    required
                    value={dirEventStartDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setDirEventStartDate(nextStart);
                      if (!dirEventEndDate || dirEventEndDate < nextStart) {
                        setDirEventEndDate(nextStart);
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">종료일 (기간 일정 시)</label>
                  <input
                    type="date"
                    min={dirEventStartDate}
                    value={dirEventEndDate}
                    onChange={(e) => setDirEventEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">시간 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 오후 4:30, 14:00~15:00"
                  value={dirEventTime}
                  onChange={(e) => setDirEventTime(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-violet-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">상세 메모 (선택)</label>
                <textarea
                  rows={3}
                  placeholder="연락처, 상담 메모, 시험 범위, 준비사항 등 자유롭게 기록..."
                  value={dirEventMemo}
                  onChange={(e) => setDirEventMemo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm resize-none focus:outline-none focus:border-violet-600"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {editingDirEventId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteDirEvent(editingDirEventId)}
                    className="px-3 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />삭제
                  </button>
                ) : <div />}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDirEventModal(false)}
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold shadow-2xs"
                  >
                    {editingDirEventId ? '수정 저장' : '일정 저장'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
