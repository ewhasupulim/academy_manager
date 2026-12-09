import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, writeBatch
} from 'firebase/firestore';
import {
  BookOpen, CheckCircle2, Clock, Copy, Plus, Search,
  Users, FileSpreadsheet, Trash2, X, Check, RefreshCw, CheckSquare,
  ChevronDown, ChevronUp, Lock, LogOut, ClipboardList, FileText,
  KeyRound, Edit3, Calendar, UserCheck, UserPlus, UserMinus, Layers, Sparkles,
  Megaphone, Pin, Send, UserX, MessageSquare, CornerDownRight,
  CalendarDays, Printer, Wand2, Hourglass, Phone, School, ArrowRightCircle
} from 'lucide-react';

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
const STAFF_CHAT_COLLECTION = 'academy_staff_chat_v1';
const MAKEUPS_COLLECTION = 'academy_makeups_v1';
const TIMETABLE_COLLECTION = 'academy_timetables_v1';
const WAITLIST_COLLECTION = 'academy_waitlist_v1';
const SETTINGS_DOC = doc(db, 'academy_settings', 'auth_v1');

const STAFF_LIST = ['원장', '박수민T', '최유민T', '임옥선T', '문세영T'];
const HOMEROOM_ORDER = ['원장', '문세영T', '박수민T', '최유민T', '임옥선T'];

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

const STAFF_CHAT_THEMES = {
  '원장': {
    bubble: 'bg-sky-200/90 text-slate-900 border-sky-300',
    badge: 'bg-sky-100 text-sky-900 border-sky-300'
  },
  '문세영T': {
    bubble: 'bg-pink-200/85 text-slate-900 border-pink-300',
    badge: 'bg-pink-100 text-pink-900 border-pink-300'
  },
  '박수민T': {
    bubble: 'bg-emerald-200/85 text-slate-900 border-emerald-300',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300'
  },
  '최유민T': {
    bubble: 'bg-purple-200/85 text-slate-900 border-purple-300',
    badge: 'bg-purple-100 text-purple-900 border-purple-300'
  },
  '임옥선T': {
    bubble: 'bg-amber-200/85 text-slate-900 border-amber-300',
    badge: 'bg-amber-100 text-amber-900 border-amber-300'
  }
};

const getStaffTheme = (staffName) =>
  STAFF_CHAT_THEMES[staffName] || {
    bubble: 'bg-slate-200/85 text-slate-900 border-slate-300',
    badge: 'bg-slate-100 text-slate-800 border-slate-300'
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
  const [showPinModal, setShowPinModal] = useState(false);
  const [newDirectorPin, setNewDirectorPin] = useState('');
  const [newTeacherPin, setNewTeacherPin] = useState('');

  const isDirector = currentUser === '원장';

  const [records, setRecords] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [monthlyDrafts, setMonthlyDrafts] = useState({});
  const [studentTeachers, setStudentTeachers] = useState({});
  const [notices, setNotices] = useState([]);
  const [staffChats, setStaffChats] = useState([]);
  const [makeups, setMakeups] = useState([]);
  const [timetables, setTimetables] = useState({});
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
  const [openReplyId, setOpenReplyId] = useState(null);
  const [replyInputs, setReplyInputs] = useState({});
  const noticeContainerRef = useRef(null);
  const staffChatContainerRef = useRef(null);

  const [ttTeacher, setTtTeacher] = useState('원장');
  const [ttTitleEdit, setTtTitleEdit] = useState('');
  const [ttShowSat, setTtShowSat] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [blockDays, setBlockDays] = useState(['MON', 'WED', 'FRI']);
  const [blockTimeStr, setBlockTimeStr] = useState('3:00-4:20');
  const [blockLabel, setBlockLabel] = useState('');
  const [blockColor, setBlockColor] = useState('pink');
  const [blockStudentsText, setBlockStudentsText] = useState('');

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

  const [newStudentName, setNewStudentName] = useState('');
  const [newGrade, setNewGrade] = useState('초5');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [pasteText, setPasteText] = useState('');

  const [regStudentName, setRegStudentName] = useState('');
  const [regStudentSchool, setRegStudentSchool] = useState('');
  const [regStudentGrade, setRegStudentGrade] = useState('초5');
  const [regStudentTeacher, setRegStudentTeacher] = useState('');
  const [regStudentClass, setRegStudentClass] = useState('');

  const [logEntryMode, setLogEntryMode] = useState('batch');
  const [showLogInputForm, setShowLogInputForm] = useState(true);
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
  const [assignPasteText, setAssignPasteText] = useState('');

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
      }
    }, () => {});
    return () => unsub();
  }, []);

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
        setFilterLogTeacher(currentUser);
        setReportTeacherFilter(currentUser);
        setMakeupTeacherFilter('전체');
        setShowAllStudentsInLog(false);
      }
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

    const unsubWaitlist = onSnapshot(collection(db, WAITLIST_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setWaitlist(list);
    }, () => {});

    return () => {
      unsubBooks(); unsubLogs(); unsubReports(); unsubAssign();
      unsubNotices(); unsubStaffChats(); unsubMakeups(); unsubTimetables(); unsubWaitlist();
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'notices' && !loading && currentUser) {
      const scrollBothToBottom = () => {
        if (noticeContainerRef.current) noticeContainerRef.current.scrollTop = noticeContainerRef.current.scrollHeight;
        if (staffChatContainerRef.current) staffChatContainerRef.current.scrollTop = staffChatContainerRef.current.scrollHeight;
      };
      scrollBothToBottom();
      const rafId = requestAnimationFrame(scrollBothToBottom);
      const timerId = setTimeout(scrollBothToBottom, 120);
      return () => { cancelAnimationFrame(rafId); clearTimeout(timerId); };
    }
  }, [notices, staffChats, noticeFilter, activeTab, currentUser, loading]);

  const defaultTimetableTitle = useMemo(() => {
    const yy = String(new Date().getFullYear()).slice(2);
    const mm = new Date().getMonth() + 1;
    return `${yy}년 ${mm}월 (${ttTeacher})`;
  }, [ttTeacher]);

  const currentTimetableDoc = useMemo(() => timetables[ttTeacher] || { title: defaultTimetableTitle, blocks: [] }, [timetables, ttTeacher, defaultTimetableTitle]);

  useEffect(() => {
    setTtTitleEdit(currentTimetableDoc.title || defaultTimetableTitle);
  }, [ttTeacher, currentTimetableDoc.title, defaultTimetableTitle]);

  const handleLogin = (e) => {
    e.preventDefault();
    const expectedPin = selectedLoginUser === '원장' ? pins.directorPin : pins.teacherPin;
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

  const handleSaveWaitlistStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !waitName.trim()) return;
    const cleanName = waitName.trim();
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
      await setDoc(doc(db, WAITLIST_COLLECTION, `wait_${Date.now()}`), { ...payload, createdAt: Date.now() });
      showToast(`${cleanName} 학생이 대기학생 목록에 추가되었습니다.`);
    }
    setWaitName(''); setWaitSchool(''); setWaitPhone(''); setWaitExpectedDays([]); setWaitExpectedTime(''); setWaitExpectedTeacher(''); setWaitNote('');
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
    if (!isDirector || !window.confirm(`[${item.studentName}] 대기학생 기록을 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, WAITLIST_COLLECTION, item.id));
    if (editingWaitId === item.id) setEditingWaitId(null);
    showToast(`${item.studentName} 대기학생이 삭제되었습니다.`);
  };

  const openEnrollModal = (item) => {
    if (!isDirector) return;
    const parsed = parseWaitlistScheduleInfo(item);
    const dayKoMap = { MON: '월', TUE: '화', WED: '수', THU: '목', FRI: '금', SAT: '토' };
    const daysKoStr = parsed.days.map(d => dayKoMap[d] || '').join('');
    const tShort = parsed.teacher ? parsed.teacher.replace('수민T', 'T').replace('유민T', 'T').replace('옥선T', 'T').replace('세영T', 'T') : '';
    const autoClass = daysKoStr && parsed.timeStr ? `${tShort ? `${tShort}_` : ''}${daysKoStr}${parsed.timeStr.replace(/시$/, '')}` : '';
    setEnrollingWaitItem(item);
    setEnrollTeacher(parsed.teacher || '');
    setEnrollClass(autoClass);
  };

  const handleConfirmEnrollStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !enrollingWaitItem) return;
    const target = enrollingWaitItem;
    const docId = `${target.studentName}_${target.grade}`;
    const batch = writeBatch(db);
    batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: target.studentName,
      grade: target.grade,
      school: target.school || '',
      parentPhone: target.parentPhone || '',
      teacher: enrollTeacher || '',
      classTime: enrollClass.trim() || '',
      updatedAt: Date.now()
    }, { merge: true });
    batch.delete(doc(db, WAITLIST_COLLECTION, target.id));
    await batch.commit();
    setEnrollingWaitItem(null); setEnrollTeacher(''); setEnrollClass('');
    setGradeFilter('전체'); setSearchQuery(''); setActiveTab('assign');
    showToast(`${target.studentName}(${target.grade}) 학생이 정식 등록되어 학생 명단으로 이동했습니다.`);
  };

  const handleSaveTimetableTitle = async () => {
    if (!isDirector) return;
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: currentTimetableDoc.blocks || [],
      updatedAt: Date.now()
    }, { merge: true });
    showToast(`${ttTeacher} 시간표 제목이 저장되었습니다.`);
  };

  const openNewBlockModal = (dayKey = 'MON') => {
    if (!isDirector) return;
    setEditingBlockId(null); setBlockDays([dayKey]); setBlockTimeStr('3:00-4:20'); setBlockLabel(''); setBlockColor('pink'); setBlockStudentsText(''); setShowBlockModal(true);
  };

  const openEditBlockModal = (block) => {
    if (!isDirector) return;
    setEditingBlockId(block.id);
    setBlockDays(block.days && block.days.length > 0 ? block.days : [block.day || 'MON']);
    setBlockTimeStr(block.timeStr || ''); setBlockLabel(block.label || ''); setBlockColor(block.color || 'pink'); setBlockStudentsText(block.studentsText || ''); setShowBlockModal(true);
  };

  const handleSaveTimetableBlock = async (e) => {
    e.preventDefault();
    if (!isDirector || blockDays.length === 0) return;
    const existingBlocks = currentTimetableDoc.blocks || [];
    const newBlockObj = { id: editingBlockId || `blk_${Date.now()}`, days: blockDays, timeStr: blockTimeStr.trim(), label: blockLabel.trim(), color: blockColor, studentsText: blockStudentsText.trim() };
    const nextBlocks = editingBlockId ? existingBlocks.map(b => (b.id === editingBlockId ? newBlockObj : b)) : [...existingBlocks, newBlockObj];
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), { title: ttTitleEdit.trim() || defaultTimetableTitle, blocks: nextBlocks, updatedAt: Date.now() }, { merge: true });
    setShowBlockModal(false);
    showToast(editingBlockId ? '시간표 블록이 수정되었습니다.' : '새 수업 블록이 추가되었습니다.');
  };

  const handleDeleteTimetableBlock = async (blockId) => {
    if (!isDirector || !window.confirm('이 수업 블록을 시간표에서 삭제하시겠습니까?')) return;
    const nextBlocks = (currentTimetableDoc.blocks || []).filter(b => b.id !== blockId);
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), { title: ttTitleEdit.trim() || defaultTimetableTitle, blocks: nextBlocks, updatedAt: Date.now() }, { merge: true });
    setShowBlockModal(false);
    showToast('수업 블록이 삭제되었습니다.');
  };

  const handleSyncTimetableFromRoster = async () => {
    if (!isDirector) return;
    const teacherStudents = allRosterStudents.filter(s => s.assignedTeacher === ttTeacher && s.classTime);
    if (teacherStudents.length === 0) { alert(`${ttTeacher} 담당으로 반이 배정된 학생이 없습니다.`); return; }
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
      const formattedNames = stuList.map(s => (gradesInClass.length > 1 && s.grade ? `${s.studentName}(${s.grade.replace(/[^0-9]/g, '')})` : s.studentName)).join(', ');
      generatedBlocks.push({ id: `auto_${Date.now()}_${colorIdx}`, days, timeStr, label, color: colorKeys[colorIdx % colorKeys.length], studentsText: formattedNames });
      colorIdx++;
    });
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), { title: ttTitleEdit.trim() || defaultTimetableTitle, blocks: generatedBlocks, updatedAt: Date.now() }, { merge: true });
    showToast(`${ttTeacher} 담당 ${generatedBlocks.length}개 반 시간표를 생성했습니다!`);
  };

  const handleSendNotice = async (e) => {
    e.preventDefault();
    if (!isDirector || !noticeText.trim()) return;
    await setDoc(doc(db, NOTICES_COLLECTION, `notice_${Date.now()}`), { category: noticeCategory, isPinned: noticeCategory === 'pinned', content: noticeText.trim(), author: currentUser, checkedBy: [], createdAt: Date.now() });
    setNoticeText('');
    showToast('원장 공지가 등록되었습니다.');
  };

  const handleToggleNoticeReadCheck = async (notice) => {
    if (!currentUser) return;
    const currentChecked = Array.isArray(notice.checkedBy) ? notice.checkedBy : [];
    const alreadyChecked = currentChecked.includes(currentUser);
    const nextChecked = alreadyChecked ? currentChecked.filter((name) => name !== currentUser) : [...currentChecked, currentUser];
    await updateDoc(doc(db, NOTICES_COLLECTION, notice.id), { checkedBy: nextChecked });
    showToast(alreadyChecked ? '공지 확인 표시가 취소되었습니다.' : `🟥 ${currentUser} 공지 확인 표시되었습니다.`);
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

  const handleSendStaffChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    await setDoc(doc(db, STAFF_CHAT_COLLECTION, `chat_${Date.now()}`), { tag: chatTag, content: chatText.trim(), author: currentUser, checkedBy: [], replies: [], createdAt: Date.now() });
    setChatText('');
  };

  const handleToggleStaffChatReadCheck = async (msg) => {
    if (!currentUser) return;
    const currentChecked = Array.isArray(msg.checkedBy) ? msg.checkedBy : [];
    const alreadyChecked = currentChecked.includes(currentUser);
    const nextChecked = alreadyChecked ? currentChecked.filter((name) => name !== currentUser) : [...currentChecked, currentUser];
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), { checkedBy: nextChecked });
    showToast(alreadyChecked ? '전달사항 확인 표시가 취소되었습니다.' : `🟥 ${currentUser} 전달사항 확인 표시되었습니다.`);
  };

  const handleSendChatReply = async (e, msg) => {
    e.preventDefault();
    const replyText = (replyInputs[msg.id] || '').trim();
    if (!replyText) return;
    const nextReplies = [...(msg.replies || []), { id: `rep_${Date.now()}`, author: currentUser, content: replyText, createdAt: Date.now() }];
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), { replies: nextReplies });
    setReplyInputs(prev => ({ ...prev, [msg.id]: '' }));
    setOpenReplyId(null);
    showToast('답글이 등록되었습니다.');
  };

  const handleDeleteChatReply = async (msg, reply) => {
    if (!isDirector && reply.author !== currentUser) return;
    if (!window.confirm('이 답글을 삭제하시겠습니까?')) return;
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), { replies: (msg.replies || []).filter(r => r.id !== reply.id) });
    showToast('답글이 삭제되었습니다.');
  };

  const handleDeleteStaffChat = async (item) => {
    if (!isDirector && item.author !== currentUser) return;
    if (!window.confirm('이 메시지를 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, STAFF_CHAT_COLLECTION, item.id));
    showToast('메시지가 삭제되었습니다.');
  };

  const handleAddAbsenceMakeup = async (e) => {
    e.preventDefault();
    const cleanName = absStudentName.trim();
    if (!cleanName) return;
    const matchedStu = allRosterStudents.find(s => s.studentName === cleanName && (absGrade === '전체' || s.grade === absGrade));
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
    setAbsStudentName(''); setAbsReason(''); setAbsMakeupTime(''); setAbsMakeupContent('');
    showToast(`${cleanName}(${resolvedGrade}) 학생이 결석·보강 목록에 등록되었습니다.`);
  };

  const getMakeupDraftFields = (item) => makeupEdits[item.id] || { makeupDateTime: item.makeupDateTime || '', makeupTeacher: item.makeupTeacher || '원장', makeupContent: item.makeupContent || '' };
  const handleMakeupFieldChange = (id, item, field, value) => setMakeupEdits(prev => ({ ...prev, [id]: { ...getMakeupDraftFields(item), [field]: value } }));

  const handleSaveMakeupSchedule = async (item) => {
    const draft = getMakeupDraftFields(item);
    await updateDoc(doc(db, MAKEUPS_COLLECTION, item.id), { makeupDateTime: draft.makeupDateTime.trim(), makeupTeacher: draft.makeupTeacher, makeupContent: draft.makeupContent.trim(), updatedAt: Date.now() });
    setSelectedMakeup(null);
    showToast(`${item.studentName} 학생 보강 일정이 저장되었습니다.`);
  };

  const handleCompleteMakeup = async (item) => {
    const draft = getMakeupDraftFields(item);
    await updateDoc(doc(db, MAKEUPS_COLLECTION, item.id), { makeupDateTime: draft.makeupDateTime.trim(), makeupTeacher: draft.makeupTeacher, makeupContent: draft.makeupContent.trim(), status: 'completed', completedAt: Date.now() });
    if (selectedMakeup?.id === item.id) setSelectedMakeup(null);
    showToast(`${item.studentName} 학생 보강이 완료 처리되었습니다.`);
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

  const allRosterStudents = useMemo(() => {
    const latestClassFromLogs = {};
    dailyLogs.forEach(l => {
      if (l.studentName && l.classTime) {
        const key = `${l.studentName}_${l.grade || '미지정'}`;
        if (!latestClassFromLogs[key]) latestClassFromLogs[key] = l.classTime;
      }
    });
    const map = new Map();
    records.forEach(r => {
      const key = `${r.studentName}_${r.grade}`;
      if (!map.has(key)) map.set(key, { key, studentName: r.studentName, grade: r.grade, items: [], assignedTeacher: studentTeachers[key]?.teacher || '', classTime: studentTeachers[key]?.classTime || latestClassFromLogs[key] || '', school: studentTeachers[key]?.school || '', parentPhone: studentTeachers[key]?.parentPhone || '' });
      if (r.bookTitle && r.paymentStatus !== 'none') map.get(key).items.push(r);
    });
    dailyLogs.forEach(l => {
      const key = `${l.studentName}_${l.grade}`;
      if (!map.has(key) && l.studentName) map.set(key, { key, studentName: l.studentName, grade: l.grade || '미지정', items: [], assignedTeacher: studentTeachers[key]?.teacher || '', classTime: studentTeachers[key]?.classTime || l.classTime || '', school: studentTeachers[key]?.school || '', parentPhone: studentTeachers[key]?.parentPhone || '' });
    });
    Object.values(studentTeachers).forEach(st => {
      const key = `${st.studentName}_${st.grade}`;
      if (!map.has(key) && st.studentName) map.set(key, { key, studentName: st.studentName, grade: st.grade || '미지정', items: [], assignedTeacher: st.teacher || '', classTime: st.classTime || latestClassFromLogs[key] || '', school: st.school || '', parentPhone: st.parentPhone || '' });
    });
    return Array.from(map.values()).sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
  }, [records, dailyLogs, studentTeachers]);

  const availableClasses = useMemo(() => {
    const classMap = new Map();
    allRosterStudents.forEach(stu => { if (stu.classTime) classMap.set(stu.classTime, (classMap.get(stu.classTime) || 0) + 1); });
    dailyLogs.forEach(l => { if (l.classTime && !classMap.has(l.classTime)) classMap.set(l.classTime, 0); });
    return Array.from(classMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allRosterStudents, dailyLogs]);

  const studentsInBatchClass = useMemo(() => selectedBatchClass ? allRosterStudents.filter(s => s.classTime === selectedBatchClass) : [], [allRosterStudents, selectedBatchClass]);

  const handleRegisterNewStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !regStudentName.trim()) return;
    const cleanName = regStudentName.trim();
    const docId = `${cleanName}_${regStudentGrade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), { studentName: cleanName, school: regStudentSchool.trim(), grade: regStudentGrade, teacher: regStudentTeacher || '', classTime: regStudentClass.trim() || '', updatedAt: Date.now() }, { merge: true });
    setRegStudentName(''); setRegStudentSchool('');
    showToast(`신규 학생 ${cleanName}(${regStudentGrade})이 등록되었습니다.`);
  };

  const handleWithdrawStudent = async (studentName, grade) => {
    if (!isDirector || !window.confirm(`[${studentName} (${grade})] 학생을 퇴원 처리하시겠습니까?`)) return;
    const batch = writeBatch(db);
    batch.delete(doc(db, STUDENT_TEACHER_COLLECTION, `${studentName}_${grade}`));
    records.filter(r => r.studentName === studentName && r.grade === grade).forEach(r => batch.delete(doc(db, COLLECTION_NAME, r.id)));
    dailyLogs.filter(l => l.studentName === studentName && l.grade === grade).forEach(l => batch.delete(doc(db, LOGS_COLLECTION, l.id)));
    Object.keys(monthlyDrafts).filter(id => id.endsWith(`_${studentName}_${grade}`)).forEach(id => batch.delete(doc(db, REPORTS_COLLECTION, id)));
    await batch.commit();
    showToast(`${studentName}(${grade}) 학생이 퇴원 처리되었습니다.`);
  };

  const handleAssignTeacher = async (studentName, grade, teacherName) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), { studentName, grade, teacher: teacherName || '', classTime: studentTeachers[docId]?.classTime || '', updatedAt: Date.now() }, { merge: true });
    showToast(!teacherName ? `${studentName}(${grade}) 담당 해제됨` : `${studentName}(${grade}) → ${teacherName} 담당 배정됨`);
  };

  const handleUpdateStudentClass = async (studentName, grade, newClassVal) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), { studentName, grade, teacher: studentTeachers[docId]?.teacher || '', classTime: newClassVal.trim(), updatedAt: Date.now() }, { merge: true });
    showToast(newClassVal.trim() ? `${studentName}(${grade}) → [${newClassVal.trim()}] 반 설정됨` : `${studentName}(${grade}) 반 해제됨`);
  };

  const handleUpdateStudentSchool = async (studentName, grade, newSchoolVal) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), { studentName, grade, school: newSchoolVal.trim(), teacher: studentTeachers[docId]?.teacher || '', classTime: studentTeachers[docId]?.classTime || '', updatedAt: Date.now() }, { merge: true });
    showToast(newSchoolVal.trim() ? `${studentName}(${grade}) 학교가 [${newSchoolVal.trim()}]로 저장되었습니다.` : `${studentName}(${grade}) 학교 정보가 해제되었습니다.`);
  };

  const handleBulkAssignPaste = async () => {
    if (!isDirector || !assignPasteText.trim()) return;
    const batch = writeBatch(db);
    let count = 0;
    assignPasteText.trim().split('\n').forEach((line) => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length < 2 || !cols[0]) return;
      const studentName = cols[0];
      let grade = '미지정', teacherRaw = '', classRaw = '', schoolRaw = '';
      if (cols.length >= 3 && /^(초|중|고)\d/.test(cols[1])) {
        grade = cols[1]; teacherRaw = cols[2] || ''; classRaw = cols[3] || ''; schoolRaw = cols[4] || '';
      } else {
        const matched = allRosterStudents.find(s => s.studentName === studentName);
        if (matched) grade = matched.grade;
        teacherRaw = cols[1] || ''; classRaw = cols[2] || ''; schoolRaw = cols[3] || '';
      }
      const matchedStaff = STAFF_LIST.find(st => st === teacherRaw || st.replace('T', '') === teacherRaw.replace('T', ''));
      if (matchedStaff || classRaw || schoolRaw) {
        const docId = `${studentName}_${grade}`;
        const existing = studentTeachers[docId] || {};
        batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), { studentName, grade, teacher: matchedStaff || existing.teacher || '', classTime: classRaw || existing.classTime || '', school: schoolRaw || existing.school || '', updatedAt: Date.now() }, { merge: true });
        count++;
      }
    });
    if (count > 0) { await batch.commit(); setAssignPasteText(''); showToast(`총 ${count}명 일괄 배정 완료`); }
  };

  const togglePaymentStatus = async (item) => {
    if (!isDirector || item.paymentStatus === 'none') return;
    await updateDoc(doc(db, COLLECTION_NAME, item.id), { paymentStatus: item.paymentStatus === 'pending' ? 'paid' : 'pending' });
  };

  const toggleStudyStatus = async (item) => {
    await updateDoc(doc(db, COLLECTION_NAME, item.id), { studyStatus: item.studyStatus === 'using' ? 'completed' : 'using' });
  };

  const handlePriceChange = async (id, newPriceVal) => {
    if (!isDirector) return;
    await updateDoc(doc(db, COLLECTION_NAME, id), { price: parseInt(newPriceVal.replace(/[^0-9]/g, ''), 10) || 0 });
  };

  const handleBulkPaid = async () => {
    await Promise.all(selectedIds.map(id => updateDoc(doc(db, COLLECTION_NAME, id), { paymentStatus: 'paid' })));
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`선택한 ${selectedIds.length}건을 삭제하시겠습니까?`)) return;
    await Promise.all(selectedIds.map(id => deleteDoc(doc(db, COLLECTION_NAME, id))));
    setSelectedIds([]);
  };

  const copyBillingMessage = (item) => {
    navigator.clipboard.writeText(buildBillingMessageText([item]));
    showToast(`${item.studentName} 학부모님 청구 문자가 복사되었습니다.`);
  };

  const copySelectedBillingMessages = () => {
    const selectedItems = records.filter(r => selectedIds.includes(r.id) && r.bookTitle);
    const groupedByStudent = new Map();
    selectedItems.forEach((item) => {
      const key = `${item.studentName}_${item.grade}`;
      if (!groupedByStudent.has(key)) groupedByStudent.set(key, []);
      groupedByStudent.get(key).push(item);
    });
    navigator.clipboard.writeText(Array.from(groupedByStudent.values()).map(studentItems => buildBillingMessageText(studentItems)).join('\n\n--------------------\n\n'));
    showToast('청구 문자가 복사되었습니다.');
  };

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newBookTitle.trim()) return;
    await setDoc(doc(db, COLLECTION_NAME, `rec_${Date.now()}`), { studentName: newStudentName.trim(), grade: newGrade, bookTitle: newBookTitle.trim(), price: parseInt(newPrice, 10) || 15000, paymentStatus: 'pending', studyStatus: 'using', createdAt: Date.now() });
    setNewBookTitle('');
    setActiveTab('dashboard');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('이 내역을 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, COLLECTION_NAME, id));
    setSelectedIds(prev => prev.filter(item => item !== id));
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
  const uniqueStudents = useMemo(() => allRosterStudents.filter(s => (gradeFilter === '전체' || s.grade === gradeFilter) && (!searchQuery || s.studentName.includes(searchQuery))), [allRosterStudents, gradeFilter, searchQuery]);

  const pinnedNotices = useMemo(() => notices.filter(n => n.isPinned), [notices]);
  const filteredNotices = useMemo(() => notices.filter(n => {
    if (noticeFilter === '고정') return n.isPinned;
    if (noticeFilter === '이번주') return n.category === 'weekly';
    if (noticeFilter === '새친구') return n.category === 'newfriend';
    return true;
  }), [notices, noticeFilter]);

  const pendingMakeups = useMemo(() => makeups.filter(m => m.status !== 'completed').filter(m => {
    if (makeupTeacherFilter !== '전체' && m.makeupTeacher !== makeupTeacherFilter) return false;
    if (searchQuery && !(m.studentName || '').includes(searchQuery)) return false;
    return true;
  }), [makeups, makeupTeacherFilter, searchQuery]);

  const completedMakeups = useMemo(() => makeups.filter(m => m.status === 'completed').sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0)), [makeups]);

  const makeupCalendarData = useMemo(() => {
    const [yStr, mStr] = (makeupCalMonth || getCurrentMonthStr()).split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const firstDayIdx = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const byDate = {};

    makeups.forEach(item => {
      const matchedRoster = allRosterStudents.find(s => s.studentName === item.studentName && (!item.grade || item.grade === '미지정' || s.grade === item.grade));
      const effectiveTeacher = item.makeupTeacher || matchedRoster?.assignedTeacher || '원장';
      if (makeupTeacherFilter !== '전체' && effectiveTeacher !== makeupTeacherFilter) return;
      if (searchQuery && !(item.studentName || '').includes(searchQuery)) return;

      if (item.absenceDate && /^\d{4}-\d{2}-\d{2}$/.test(item.absenceDate)) {
        if (!byDate[item.absenceDate]) byDate[item.absenceDate] = [];
        byDate[item.absenceDate].push({ id: item.id, rawItem: item, calType: 'absence', studentName: item.studentName, grade: item.grade, reasonText: item.absenceReason || '', teacherName: effectiveTeacher, status: item.status, sortOrder: 0 });
      }
      const parsedMakeup = parseMakeupDateInfo(item.makeupDateTime, item.absenceDate);
      if (parsedMakeup) {
        if (!byDate[parsedMakeup.dateKey]) byDate[parsedMakeup.dateKey] = [];
        byDate[parsedMakeup.dateKey].push({ id: item.id, rawItem: item, calType: 'makeup', studentName: item.studentName, grade: item.grade, parsedTimeText: parsedMakeup.timeText, teacherName: effectiveTeacher, status: item.status, sortOrder: 1 });
      }
    });

    Object.values(byDate).forEach(arr => arr.sort((a, b) => a.sortOrder - b.sortOrder || (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0)));
    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateKey, items: byDate[dateKey] || [] });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    const todayKey = getTodayStr();
    return { year, month, cells, todayKey, todayItems: byDate[todayKey] || [] };
  }, [makeupCalMonth, makeups, allRosterStudents, makeupTeacherFilter, searchQuery]);

  const shiftMakeupCalMonth = (delta) => {
    const [yStr, mStr] = (makeupCalMonth || getCurrentMonthStr()).split('-');
    const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
    setMakeupCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const pendingCount = textbookRecords.filter(r => r.paymentStatus === 'pending').length;
  const paidCount = textbookRecords.filter(r => r.paymentStatus === 'paid').length;
  const grades = ['전체', '초2', '초3', '초4', '초5', '초6', '중1', '중2'];

  const renderHomeworkSelector = (selectedMark, onSelectMark, compact = false) => {
    const normalized = normalizeHomeworkMark(selectedMark);
    return (
      <div className={`grid grid-cols-3 gap-1 ${compact ? '' : 'mt-1'}`}>
        {HOMEWORK_MARKS.map((m) => {
          const active = normalized === m.symbol;
          return (
            <button key={m.symbol} type="button" onClick={() => onSelectMark(active ? '' : m.symbol)} className={`rounded-md border font-black flex items-center justify-center ${compact ? 'py-1 text-xs' : 'py-2 text-sm'} ${active ? m.activeClass : m.idleClass}`}>
              {m.symbol}
            </button>
          );
        })}
      </div>
    );
  };

  const renderHomeworkDisplayBadge = (hwVal) => {
    const mark = normalizeHomeworkMark(hwVal);
    if (!mark || !['○', '△', '✕'].includes(mark)) return null;
    const matched = HOMEWORK_MARKS.find((m) => m.symbol === mark);
    return <span className={`text-xs font-black px-1.5 py-0.5 rounded border shrink-0 leading-none ${matched ? matched.badgeClass : 'bg-indigo-50 text-indigo-800 border-indigo-200'}`}>{mark}</span>;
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
            <div className="grid grid-cols-3 gap-2">
              {STAFF_LIST.map((staff) => (
                <button key={staff} type="button" onClick={() => { setSelectedLoginUser(staff); setLoginError(''); }} className={`py-2.5 px-2 rounded-xl text-xs font-bold border ${selectedLoginUser === staff ? (staff === '원장' ? 'bg-slate-900 text-white border-slate-900' : 'bg-indigo-600 text-white border-indigo-600') : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                  {staff}
                </button>
              ))}
            </div>
            <input type="password" inputMode="numeric" placeholder="비밀번호 입력" value={pinInput} onChange={(e) => setPinInput(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-center text-lg tracking-widest font-bold" autoFocus />
            {loginError && <p className="text-xs text-red-600 font-semibold text-center">{loginError}</p>}
            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl text-sm">{selectedLoginUser}으로 접속하기</button>
          </form>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><RefreshCw className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  }

  const visibleWeekdays = ttShowSat ? WEEKDAYS : WEEKDAYS.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-full shadow-lg text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />{toastMsg}
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 text-white p-2 rounded-lg"><BookOpen className="w-5 h-5" /></div>
            <div>
              <h1 className="font-bold text-lg text-slate-900 leading-tight">{isDirector ? '이화수풀림수학학원 통합 관리' : '이화수풀림수학학원 수업일지'}</h1>
              <p className="text-xs text-slate-500">접속자: <strong className="text-indigo-600">{currentUser}</strong> · 실시간 동기화</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isDirector && <button onClick={() => setShowPinModal(true)} className="bg-slate-100 text-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" />비밀번호</button>}
            <button onClick={handleLogout} className="bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" />나가기</button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 flex border-t border-slate-100 overflow-x-auto">
          <button onClick={() => setActiveTab('notices')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'notices' ? 'border-amber-500 text-amber-700' : 'border-transparent text-slate-500'}`}><Megaphone className="w-4 h-4" />공지·소통방 ({notices.length + staffChats.length})</button>
          <button onClick={() => setActiveTab('timetable')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'timetable' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}><CalendarDays className="w-4 h-4" />시간표</button>
          <button onClick={() => setActiveTab('makeups')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'makeups' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500'}`}><UserX className="w-4 h-4" />결석·보강 ({pendingMakeups.length})</button>
          {isDirector && <button onClick={() => setActiveTab('waitlist')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'waitlist' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500'}`}><Hourglass className="w-4 h-4" />대기학생 ({waitlist.length})</button>}
          {isDirector && <button onClick={() => setActiveTab('dashboard')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}><Clock className="w-4 h-4" />교재 수납 ({textbookRecords.length})</button>}
          <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'students' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}><Users className="w-4 h-4" />학생별 교재 ({uniqueStudents.length})</button>
          {isDirector && <button onClick={() => setActiveTab('add')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'add' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}><Plus className="w-4 h-4" />교재등록</button>}
          <button onClick={() => setActiveTab('logs')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'logs' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}><ClipboardList className="w-4 h-4" />일일 수업일지 ({dailyLogs.length})</button>
          <button onClick={() => setActiveTab('report')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'report' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}><FileText className="w-4 h-4" />월말 보고서</button>
          <button onClick={() => setActiveTab('assign')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'assign' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}><UserCheck className="w-4 h-4" />{isDirector ? `학생 등록·배정 (${allRosterStudents.length})` : `학생 명단 (${allRosterStudents.length})`}</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5">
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
                <div><label className="block text-xs font-bold text-slate-600 mb-1">보강 일시 (날짜·시간)</label><input type="text" placeholder="예: 12/10(목) 5:10" value={absMakeupTime} onChange={(e) => setAbsMakeupTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1">보강 담당 선생님</label><select value={absMakeupTeacher} onChange={(e) => setAbsMakeupTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">{STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="sm:col-span-2"><label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label><input type="text" placeholder="예: 수력충전 4단원 진도 및 오답 클리닉" value={absMakeupContent} onChange={(e) => setAbsMakeupContent(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
              </div>
              <button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs">결석·보강 목록에 등록하기</button>
            </form>

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">담당별 보기:</span>
                  {['전체', ...STAFF_LIST].map(t => <button key={`mk_f_${t}`} type="button" onClick={() => setMakeupTeacherFilter(t)} className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${makeupTeacherFilter === t ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>)}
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
                    <span className="font-extrabold text-slate-900 text-sm sm:text-base">{makeupCalendarData.year}년 {makeupCalendarData.month}월 결석,보강달력</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => shiftMakeupCalMonth(-1)} className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700">◀ 이전달</button>
                      <button type="button" onClick={() => setMakeupCalMonth(getCurrentMonthStr())} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">오늘</button>
                      <button type="button" onClick={() => shiftMakeupCalMonth(1)} className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700">다음달 ▶</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-extrabold">결석(빨강)</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold">보강(담당별)</span>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 border border-amber-300 text-xs font-extrabold text-amber-950">
                      <span>📌 오늘({makeupCalendarData.todayKey.slice(5).replace('-', '/')}) 결석·보강:</span>
                      {makeupCalendarData.todayItems.length === 0 ? <span className="font-semibold text-amber-800">없음</span> : <span>{makeupCalendarData.todayItems.map(it => it.calType === 'absence' ? `결석:${it.studentName}` : `보강:${it.studentName}${it.parsedTimeText ? `(${it.parsedTimeText})` : ''}`).join(', ')}</span>}
                    </div>
                    <button type="button" onClick={() => setShowMakeupCalendar(!showMakeupCalendar)} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-1">{showMakeupCalendar ? <>달력 접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>달력 열기 <ChevronDown className="w-3.5 h-3.5" /></>}</button>
                  </div>
                </div>

                {showMakeupCalendar && (
                  <div className="overflow-x-auto">
                    <div className="min-w-[700px]">
                      <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-extrabold">
                        {DAY_KO_NAMES.map((dName, idx) => <div key={`cal_h_${dName}`} className={`py-2 ${idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-indigo-600' : 'text-slate-700'}`}>{dName}</div>)}
                      </div>
                      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-white">
                        {makeupCalendarData.cells.map((cell, idx) => {
                          if (!cell) return <div key={`cal_empty_${idx}`} className="min-h-[92px] bg-slate-50/60" />;
                          const isToday = cell.dateKey === makeupCalendarData.todayKey;
                          const dow = idx % 7;
                          return (
                            <div key={cell.dateKey} className={`min-h-[96px] p-1.5 flex flex-col gap-1 ${isToday ? 'bg-amber-50/90 ring-2 ring-inset ring-amber-400' : 'hover:bg-slate-50/70'}`}>
                              <div className="flex items-center justify-between px-0.5">
                                <span className={`text-xs font-extrabold ${isToday ? 'px-1.5 py-0.5 rounded-full bg-amber-500 text-white' : dow === 0 ? 'text-rose-600' : dow === 6 ? 'text-indigo-600' : 'text-slate-700'}`}>{cell.day}</span>
                                {isToday && <span className="text-[10px] font-extrabold text-amber-800">TODAY</span>}
                              </div>
                              <div className="space-y-1">
                                {cell.items.map((mk) => {
                                  const isAbsence = mk.calType === 'absence';
                                  const isDone = !isAbsence && mk.status === 'completed';
                                  const theme = getStaffTheme(mk.teacherName || '원장');
                                  const badgeStyle = isAbsence ? 'bg-rose-100 text-rose-900 border-rose-300 hover:bg-rose-200/80 shadow-2xs' : isDone ? 'bg-slate-100 text-slate-400 border-slate-200 line-through' : `${theme.badge} hover:opacity-85 shadow-2xs`;
                                  return (
                                    <button key={`cal_${mk.calType}_${mk.id}_${cell.dateKey}`} type="button" onClick={() => setSelectedMakeup(mk.rawItem)} className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-bold border leading-tight truncate ${badgeStyle}`}>
                                      {isAbsence ? <><span className="text-[10px] font-black text-rose-700 mr-1">결석</span><span className="font-extrabold">{mk.studentName}</span>{mk.reasonText ? ` (${mk.reasonText})` : ''}</> : <><span className="text-[10px] font-black opacity-85 mr-1">보강</span><span className="font-extrabold">{mk.studentName}</span>{mk.parsedTimeText ? ` ${mk.parsedTimeText}` : ''}<span className="text-[10px] opacity-80 ml-1">({(mk.teacherName || '원장').replace('T', '')})</span></>}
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

              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-extrabold text-rose-800 flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>보강 필요 / 예정 학생 ({pendingMakeups.length}명)</h3>
                <span className="text-[11px] text-slate-400">담임선생님 열별 정렬 · 위→아래 오래된 결석순(제일 최근 결석이 맨 아래)</span>
              </div>

              {pendingMakeups.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">현재 보강이 필요한 결석생이 없습니다.</div>
              ) : (() => {
                const getHomeroomTeacher = (mkItem) => {
                  const matched = allRosterStudents.find(s => s.studentName === mkItem.studentName && (!mkItem.grade || mkItem.grade === '미지정' || s.grade === mkItem.grade));
                  return matched?.assignedTeacher || mkItem.makeupTeacher || '원장';
                };
                const groupedByHomeroom = HOMEROOM_ORDER.map(teacherName => {
                  const list = pendingMakeups
                    .filter(mkItem => getHomeroomTeacher(mkItem) === teacherName)
                    .sort((a, b) => (a.absenceDate || '').localeCompare(b.absenceDate || '') || ((a.createdAt || 0) - (b.createdAt || 0)));
                  return { teacherName, list };
                });

                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 items-start">
                    {groupedByHomeroom.map(({ teacherName, list }) => {
                      const theme = getStaffTheme(teacherName);
                      return (
                        <div key={`mk_col_${teacherName}`} className="bg-slate-100/75 rounded-2xl border border-slate-200 p-2.5 flex flex-col gap-2.5 min-h-[140px]">
                          <div className={`px-3 py-2 rounded-xl border font-extrabold text-xs flex items-center justify-between ${theme.badge}`}>
                            <span>{teacherName}</span>
                            <span>{list.length}명</span>
                          </div>
                          {list.length === 0 ? (
                            <div className="py-8 text-center text-[11px] text-slate-400">보강 예정 없음</div>
                          ) : (
                            <div className="flex flex-col gap-2">
                              {list.map(item => {
                                const hasSchedule = Boolean((item.makeupDateTime || '').trim());
                                return (
                                  <div key={item.id} onClick={() => setSelectedMakeup(item)} className={`bg-white p-3 rounded-xl border cursor-pointer transition-all hover:shadow-md flex flex-col justify-between gap-2 ${hasSchedule ? 'border-indigo-200 hover:border-indigo-400' : 'border-rose-300 bg-rose-50/25 hover:border-rose-400'}`}>
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="flex items-center gap-1 min-w-0">
                                        <span className="font-extrabold text-sm text-slate-900 truncate">{item.studentName}</span>
                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{item.grade}</span>
                                      </div>
                                      <button type="button" onClick={(e) => { e.stopPropagation(); handleCompleteMakeup(item); }} className="px-1.5 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold flex items-center gap-0.5 shrink-0"><Check className="w-3 h-3" />완료</button>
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
                );
              })()}

              {completedMakeups.length > 0 && (
                <div className="pt-4 border-t border-dashed border-slate-200">
                  <button type="button" onClick={() => setShowCompletedMakeups(!showCompletedMakeups)} className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200/80 rounded-xl text-xs font-bold text-slate-600">
                    <span>보강 완료된 기록 ({completedMakeups.length}건)</span>
                    <span>{showCompletedMakeups ? <>접어두기 <ChevronUp className="w-4 h-4 inline" /></> : <>펼쳐보기 <ChevronDown className="w-4 h-4 inline" /></>}</span>
                  </button>
                  {showCompletedMakeups && (
                    <div className="mt-2.5 space-y-2">
                      {completedMakeups.map(item => (
                        <div key={item.id} className="bg-white/80 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-700 line-through">{item.studentName} ({item.grade})</span>
                            <span>결석: {item.absenceDate}</span>
                            {item.makeupDateTime && <span>· 보강: {item.makeupDateTime}</span>}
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
      </main>

      {selectedMakeup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedMakeup(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">{selectedMakeup.studentName} ({selectedMakeup.grade}) 보강 관리</h3>
                <p className="text-xs text-rose-600 font-semibold mt-0.5">결석일: {selectedMakeup.absenceDate} {selectedMakeup.absenceReason ? `(${selectedMakeup.absenceReason})` : ''}</p>
              </div>
              <button type="button" onClick={() => setSelectedMakeup(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            {(() => {
              const draft = getMakeupDraftFields(selectedMakeup);
              return (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 일시</label>
                    <input type="text" value={draft.makeupDateTime} onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupDateTime', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 담당 선생님</label>
                    <select value={draft.makeupTeacher} onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupTeacher', e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">
                      {STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label>
                    <textarea rows={2} value={draft.makeupContent} onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupContent', e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button type="button" onClick={() => handleDeleteMakeup(selectedMakeup.id)} className="px-3 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold">기록 삭제</button>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => handleSaveMakeupSchedule(selectedMakeup)} className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">일정 저장</button>
                      <button type="button" onClick={() => handleCompleteMakeup(selectedMakeup)} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">보강 완료</button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
