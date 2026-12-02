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
  Megaphone, Pin, Send, UserX, MessageSquare, CornerDownRight, Square,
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

const formatNoticeTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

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

  // 대기학생 목록 상태 (원장 전용)
  const [waitName, setWaitName] = useState('');
  const [waitSchool, setWaitSchool] = useState('');
  const [waitGrade, setWaitGrade] = useState('초5');
  const [waitPhone, setWaitPhone] = useState('');
  const [waitNote, setWaitNote] = useState('');
  const [editingWaitId, setEditingWaitId] = useState(null);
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

  const [newStudentName, setNewStudentName] = useState('');
  const [newGrade, setNewGrade] = useState('초5');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [pasteText, setPasteText] = useState('');

  const [regStudentName, setRegStudentName] = useState('');
  const [regStudentGrade, setRegStudentGrade] = useState('초5');
  const [regStudentTeacher, setRegStudentTeacher] = useState('');
  const [regStudentClass, setRegStudentClass] = useState('');

  const [logEntryMode, setLogEntryMode] = useState('batch');
  const [showLogInputForm, setShowLogInputForm] = useState(true);
  const [collapsedLogClasses, setCollapsedLogClasses] = useState({});
  const [logDate, setLogDate] = useState(getTodayStr());
  const [logTeacher, setLogTeacher] = useState('원장');
  const [logClassTime, setLogClassTime] = useState('');
  const [logGrade, setLogGrade] = useState('전체');
  const [logStudentName, setLogStudentName] = useState('');
  const [logProgress, setLogProgress] = useState('');
  const [logAttitude, setLogAttitude] = useState('');
  const [logHomework, setLogHomework] = useState('');
  const [editingLogId, setEditingLogId] = useState(null);
  const [showAllStudentsInLog, setShowAllStudentsInLog] = useState(false);

  const [selectedBatchClass, setSelectedBatchClass] = useState('');
  const [newBatchClassInput, setNewBatchClassInput] = useState('');
  const [batchEntries, setBatchEntries] = useState({});
  const [commonProgress, setCommonProgress] = useState('');
  const [commonHomework, setCommonHomework] = useState('');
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
      unsubBooks();
      unsubLogs();
      unsubReports();
      unsubAssign();
      unsubNotices();
      unsubStaffChats();
      unsubMakeups();
      unsubTimetables();
      unsubWaitlist();
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'notices' && !loading && currentUser) {
      const scrollToBottom = () => {
        if (staffChatContainerRef.current) {
          staffChatContainerRef.current.scrollTop = staffChatContainerRef.current.scrollHeight;
        }
      };
      scrollToBottom();
      const rafId = requestAnimationFrame(scrollToBottom);
      const timerId = setTimeout(scrollToBottom, 120);
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
      };
    }
  }, [staffChats, activeTab, currentUser, loading]);

  const defaultTimetableTitle = useMemo(() => {
    const yy = String(new Date().getFullYear()).slice(2);
    const mm = new Date().getMonth() + 1;
    return `${yy}년 ${mm}월 (${ttTeacher})`;
  }, [ttTeacher]);

  const currentTimetableDoc = useMemo(() => {
    return timetables[ttTeacher] || { title: defaultTimetableTitle, blocks: [] };
  }, [timetables, ttTeacher, defaultTimetableTitle]);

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

  // --- 대기학생 관리 및 정식 등록 전환 핸들러 (원장 전용) ---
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
    setWaitNote('');
  };

  const handleEditWaitlistStudent = (item) => {
    if (!isDirector) return;
    setEditingWaitId(item.id);
    setWaitName(item.studentName || '');
    setWaitSchool(item.school || '');
    setWaitGrade(item.grade || '초5');
    setWaitPhone(item.parentPhone || '');
    setWaitNote(item.note || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteWaitlistStudent = async (item) => {
    if (!isDirector) return;
    if (!window.confirm(`[${item.studentName}] 대기학생 기록을 삭제하시겠습니까?`)) return;
    await deleteDoc(doc(db, WAITLIST_COLLECTION, item.id));
    if (editingWaitId === item.id) setEditingWaitId(null);
    showToast(`${item.studentName} 대기학생이 삭제되었습니다.`);
  };

  const openEnrollModal = (item) => {
    if (!isDirector) return;
    setEnrollingWaitItem(item);
    setEnrollTeacher('');
    setEnrollClass('');
  };

  const handleConfirmEnrollStudent = async (e) => {
    e.preventDefault();
    if (!isDirector || !enrollingWaitItem) return;

    const target = enrollingWaitItem;
    const docId = `${target.studentName}_${target.grade}`;

    try {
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

  // --- 시간표 관리 핸들러 ---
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
    setEditingBlockId(null);
    setBlockDays([dayKey]);
    setBlockTimeStr('3:00-4:20');
    setBlockLabel('');
    setBlockColor('pink');
    setBlockStudentsText('');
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

    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: nextBlocks,
      updatedAt: Date.now()
    }, { merge: true });

    setShowBlockModal(false);
    showToast(editingBlockId ? '시간표 블록이 수정되었습니다.' : '새 수업 블록이 추가되었습니다.');
  };

  const handleDeleteTimetableBlock = async (blockId) => {
    if (!isDirector) return;
    if (!window.confirm('이 수업 블록을 시간표에서 삭제하시겠습니까?')) return;
    const nextBlocks = (currentTimetableDoc.blocks || []).filter(b => b.id !== blockId);
    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: nextBlocks,
      updatedAt: Date.now()
    }, { merge: true });
    setShowBlockModal(false);
    showToast('수업 블록이 삭제되었습니다.');
  };

  const handleSyncTimetableFromRoster = async () => {
    if (!isDirector) return;
    const teacherStudents = allRosterStudents.filter(s => s.assignedTeacher === ttTeacher && s.classTime);
    if (teacherStudents.length === 0) {
      alert(`${ttTeacher} 담당으로 반(예: 월수금3)이 배정된 학생이 없습니다.\n[학생 등록·배정] 탭에서 먼저 반을 입력해 주세요.`);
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

    await setDoc(doc(db, TIMETABLE_COLLECTION, ttTeacher), {
      title: ttTitleEdit.trim() || defaultTimetableTitle,
      blocks: generatedBlocks,
      updatedAt: Date.now()
    }, { merge: true });

    showToast(`${ttTeacher} 담당 ${generatedBlocks.length}개 반 시간표를 자동으로 생성했습니다!`);
  };

  // --- 공지·소통방 핸들러 ---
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
        : `✅ ${currentUser} 공지 확인 표시되었습니다.`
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

  const handleSendStaffChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    await setDoc(doc(db, STAFF_CHAT_COLLECTION, `chat_${Date.now()}`), {
      tag: chatTag,
      content: chatText.trim(),
      author: currentUser,
      directorChecked: false,
      replies: [],
      createdAt: Date.now()
    });
    setChatText('');
  };

  const handleToggleDirectorCheck = async (msg) => {
    if (!isDirector) return;
    const nextVal = !msg.directorChecked;
    await updateDoc(doc(db, STAFF_CHAT_COLLECTION, msg.id), { directorChecked: nextVal });
    showToast(nextVal ? '원장 확인 체크되었습니다.' : '원장 확인 체크가 해제되었습니다.');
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
    await deleteDoc(doc(db, STAFF_CHAT_COLLECTION, item.id));
    showToast('메시지가 삭제되었습니다.');
  };

  // --- 결석·보강 핸들러 ---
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
      if (!map.has(key)) {
        map.set(key, {
          key,
          studentName: r.studentName,
          grade: r.grade,
          items: [],
          assignedTeacher: studentTeachers[key]?.teacher || '',
          classTime: studentTeachers[key]?.classTime || latestClassFromLogs[key] || '',
          school: studentTeachers[key]?.school || '',
          parentPhone: studentTeachers[key]?.parentPhone || ''
        });
      }
      if (r.bookTitle && r.paymentStatus !== 'none') map.get(key).items.push(r);
    });
    dailyLogs.forEach(l => {
      const key = `${l.studentName}_${l.grade}`;
      if (!map.has(key) && l.studentName) {
        map.set(key, {
          key,
          studentName: l.studentName,
          grade: l.grade || '미지정',
          items: [],
          assignedTeacher: studentTeachers[key]?.teacher || '',
          classTime: studentTeachers[key]?.classTime || l.classTime || '',
          school: studentTeachers[key]?.school || '',
          parentPhone: studentTeachers[key]?.parentPhone || ''
        });
      }
    });
    Object.values(studentTeachers).forEach(st => {
      const key = `${st.studentName}_${st.grade}`;
      if (!map.has(key) && st.studentName) {
        map.set(key, {
          key,
          studentName: st.studentName,
          grade: st.grade || '미지정',
          items: [],
          assignedTeacher: st.teacher || '',
          classTime: st.classTime || latestClassFromLogs[key] || '',
          school: st.school || '',
          parentPhone: st.parentPhone || ''
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName)
    );
  }, [records, dailyLogs, studentTeachers]);

  const availableClasses = useMemo(() => {
    const classMap = new Map();
    allRosterStudents.forEach(stu => {
      if (stu.classTime) classMap.set(stu.classTime, (classMap.get(stu.classTime) || 0) + 1);
    });
    dailyLogs.forEach(l => {
      if (l.classTime && !classMap.has(l.classTime)) classMap.set(l.classTime, 0);
    });
    return Array.from(classMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allRosterStudents, dailyLogs]);

  const studentsInBatchClass = useMemo(() => {
    if (!selectedBatchClass) return [];
    return allRosterStudents.filter(s => s.classTime === selectedBatchClass);
  }, [allRosterStudents, selectedBatchClass]);

  const handleRegisterNewStudent = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    const cleanName = regStudentName.trim();
    if (!cleanName) return;
    const docId = `${cleanName}_${regStudentGrade}`;
    if (allRosterStudents.some(s => s.key === docId)) {
      alert(`${cleanName}(${regStudentGrade}) 학생은 이미 명단에 등록되어 있습니다.`);
      return;
    }
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: cleanName,
      grade: regStudentGrade,
      teacher: regStudentTeacher || '',
      classTime: regStudentClass.trim() || '',
      updatedAt: Date.now()
    });
    setRegStudentName('');
    showToast(`신규 학생 ${cleanName}(${regStudentGrade})이 등록되었습니다.`);
  };

  const handleWithdrawStudent = async (studentName, grade) => {
    if (!isDirector) return;
    if (!window.confirm(`[${studentName} (${grade})] 학생을 퇴원 처리(명단에서 삭제)하시겠습니까?\n삭제 후에는 복구할 수 없습니다.`)) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, STUDENT_TEACHER_COLLECTION, `${studentName}_${grade}`));
      records.filter(r => r.studentName === studentName && r.grade === grade).forEach(r => batch.delete(doc(db, COLLECTION_NAME, r.id)));
      dailyLogs.filter(l => l.studentName === studentName && l.grade === grade).forEach(l => batch.delete(doc(db, LOGS_COLLECTION, l.id)));
      Object.keys(monthlyDrafts).filter(id => id.endsWith(`_${studentName}_${grade}`)).forEach(id => batch.delete(doc(db, REPORTS_COLLECTION, id)));
      await batch.commit();
      showToast(`${studentName}(${grade}) 학생이 퇴원(삭제) 처리되었습니다.`);
    } catch (err) {
      alert('퇴원 처리 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const handleAssignTeacher = async (studentName, grade, teacherName) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      teacher: teacherName || '',
      classTime: studentTeachers[docId]?.classTime || '',
      updatedAt: Date.now()
    }, { merge: true });
    showToast(!teacherName ? `${studentName}(${grade}) 담당 해제됨` : `${studentName}(${grade}) → ${teacherName} 담당 배정됨`);
  };

  const handleUpdateStudentClass = async (studentName, grade, newClassVal) => {
    if (!isDirector) return;
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      teacher: studentTeachers[docId]?.teacher || '',
      classTime: newClassVal.trim(),
      updatedAt: Date.now()
    }, { merge: true });
    showToast(newClassVal.trim() ? `${studentName}(${grade}) → [${newClassVal.trim()}] 반 설정됨` : `${studentName}(${grade}) 반 해제됨`);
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
      let grade = '미지정', teacherRaw = '', classRaw = '';
      if (cols.length >= 3 && /^(초|중|고)\d/.test(cols[1])) {
        grade = cols[1]; teacherRaw = cols[2] || ''; classRaw = cols[3] || '';
      } else {
        const matched = allRosterStudents.find(s => s.studentName === studentName);
        if (matched) grade = matched.grade;
        teacherRaw = cols[1] || ''; classRaw = cols[2] || '';
      }
      const matchedStaff = STAFF_LIST.find(st => st === teacherRaw || st.replace('T', '') === teacherRaw.replace('T', ''));
      if (matchedStaff || classRaw) {
        const docId = `${studentName}_${grade}`;
        const existing = studentTeachers[docId] || {};
        batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
          studentName, grade,
          teacher: matchedStaff || existing.teacher || '',
          classTime: classRaw || existing.classTime || '',
          updatedAt: Date.now()
        }, { merge: true });
        count++;
      }
    });
    if (count > 0) {
      await batch.commit();
      setAssignPasteText('');
      showToast(`총 ${count}명의 담당 선생님·반 정보가 일괄 적용되었습니다.`);
    } else {
      alert('인식된 데이터가 없습니다. 엑셀에서 [학생명 / 학년 / 담당선생님 / 반] 열을 복사해 붙여넣어 주세요.');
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
      const sameStudentSelected = records.filter(
        r => selectedIds.includes(r.id) && r.studentName === item.studentName && r.grade === item.grade && r.bookTitle
      );
      if (sameStudentSelected.length > 1) targetItems = sameStudentSelected;
    }
    navigator.clipboard.writeText(buildBillingMessageText(targetItems));
    showToast(
      targetItems.length > 1
        ? `${item.studentName} 학생 교재 ${targetItems.length}권 합산 청구 문자가 복사되었습니다.`
        : `${item.studentName} 학부모님 청구 문자가 복사되었습니다.`
    );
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
    const isDuplicate = records.some(
      r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using' &&
           makeDuplicateKey(r.studentName, r.grade, r.bookTitle) === targetKey
    );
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
    const existingKeys = new Set(
      records.filter(r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using')
             .map(r => makeDuplicateKey(r.studentName, r.grade, r.bookTitle))
    );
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
          const nextCell = restCols[i + 1];
          const digitsOnly = nextCell.replace(/[,원\s]/g, '');
          if (digitsOnly.length > 0 && /^\d+$/.test(digitsOnly)) {
            parsedPrice = parseInt(digitsOnly, 10);
            i += 2;
          } else { i += 1; }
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
      [studentKey]: { ...(prev[studentKey] || { progress: '', attitude: '', homework: '' }), [field]: value }
    }));
  };

  const handleApplyCommonToBatch = () => {
    if (!commonProgress.trim() && !commonHomework.trim()) { alert('공통으로 채울 진도 또는 숙제를 먼저 입력해 주세요.'); return; }
    if (studentsInBatchClass.length === 0) return;
    setBatchEntries(prev => {
      const next = { ...prev };
      studentsInBatchClass.forEach(stu => {
        const cur = next[stu.key] || { progress: '', attitude: '', homework: '' };
        next[stu.key] = { ...cur, progress: commonProgress.trim() || cur.progress, homework: commonHomework.trim() || cur.homework };
      });
      return next;
    });
    showToast(`[${selectedBatchClass}] 반 ${studentsInBatchClass.length}명 칸에 공통 내용이 채워졌습니다.`);
  };

  const handleFillPreviousLog = (stu) => {
    const prevLog = dailyLogs.find(l => l.studentName === stu.studentName && l.grade === stu.grade);
    if (!prevLog) { showToast(`${stu.studentName} 학생의 이전 일지가 없습니다.`); return; }
    setBatchEntries(prev => ({ ...prev, [stu.key]: { progress: prevLog.progress || '', attitude: '', homework: prevLog.homework || '' } }));
    showToast(`${stu.studentName} 직전 수업(${prevLog.date}) 불러오기 완료`);
  };

  const handleSaveBatchLogs = async (e) => {
    e.preventDefault();
    if (!selectedBatchClass) { alert('먼저 위에서 반을 선택해 주세요.'); return; }
    const validItems = studentsInBatchClass
      .map(stu => ({ stu, entry: batchEntries[stu.key] || { progress: '', attitude: '', homework: '' } }))
      .filter(({ entry }) => (entry.progress || '').trim() || (entry.attitude || '').trim() || (entry.homework || '').trim());
    if (validItems.length === 0) { alert('입력된 내용이 없습니다.'); return; }

    const batch = writeBatch(db);
    const now = Date.now();
    validItems.forEach(({ stu, entry }, idx) => {
      batch.set(doc(db, LOGS_COLLECTION, `log_${now}_${idx}`), {
        date: logDate, teacher: logTeacher, classTime: selectedBatchClass, grade: stu.grade || '미지정',
        studentName: stu.studentName, progress: (entry.progress || '').trim(),
        attitude: (entry.attitude || '').trim(), homework: (entry.homework || '').trim(),
        createdAt: now + idx, updatedAt: now + idx
      });
    });
    await batch.commit();
    setBatchEntries(prev => {
      const next = { ...prev };
      validItems.forEach(({ stu }) => delete next[stu.key]);
      return next;
    });
    setCommonProgress(''); setCommonHomework('');
    showToast(`[${selectedBatchClass}] 반 ${validItems.length}명의 수업 일지가 저장되었습니다!`);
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
    if (!logProgress.trim() && !logAttitude.trim() && !logHomework.trim()) { alert('내용을 입력해 주세요.'); return; }
    const resolvedGrade = logGrade === '전체' ? '미지정' : logGrade;
    const trimmedClass = logClassTime.trim();
    const payload = {
      date: logDate, teacher: logTeacher, classTime: trimmedClass, grade: resolvedGrade,
      studentName: logStudentName.trim(), progress: logProgress.trim(),
      attitude: logAttitude.trim(), homework: logHomework.trim(), updatedAt: Date.now()
    };

    if (editingLogId) {
      await updateDoc(doc(db, LOGS_COLLECTION, editingLogId), payload);
      setEditingLogId(null);
      showToast(`${logStudentName.trim()} 학생 일지가 수정되었습니다.`);
    } else {
      await setDoc(doc(db, LOGS_COLLECTION, `log_${Date.now()}`), { ...payload, createdAt: Date.now() });
      if (isDirector && resolvedGrade !== '미지정') {
        const assignKey = `${logStudentName.trim()}_${resolvedGrade}`;
        const existing = studentTeachers[assignKey] || {};
        await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, assignKey), {
          studentName: logStudentName.trim(), grade: resolvedGrade,
          teacher: existing.teacher || logTeacher, classTime: trimmedClass || existing.classTime || '',
          updatedAt: Date.now()
        }, { merge: true });
      }
      showToast(`${logStudentName.trim()} 학생 일일 일지가 저장되었습니다.`);
    }
    setLogStudentName(''); setLogProgress(''); setLogAttitude(''); setLogHomework('');
  };

  const handleEditDailyLog = (log) => {
    setShowLogInputForm(true); setLogEntryMode('single'); setEditingLogId(log.id);
    setLogDate(log.date || getTodayStr()); setLogTeacher(log.teacher || currentUser);
    setLogClassTime(log.classTime || ''); setLogGrade(log.grade || '초5');
    setLogStudentName(log.studentName || ''); setLogProgress(log.progress || '');
    setLogAttitude(log.attitude || ''); setLogHomework(log.homework || '');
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

  const filteredDailyLogs = useMemo(() => dailyLogs.filter(l => {
    if (filterLogDate && l.date !== filterLogDate) return false;
    if (filterLogTeacher !== '전체' && l.teacher !== filterLogTeacher) return false;
    if (gradeFilter !== '전체' && l.grade !== gradeFilter) return false;
    if (searchQuery && !(l.studentName || '').includes(searchQuery) && !(l.progress || '').includes(searchQuery)) return false;
    return true;
  }), [dailyLogs, filterLogDate, filterLogTeacher, gradeFilter, searchQuery]);

  const groupedDailyLogsByClass = useMemo(() => {
    const map = new Map();
    filteredDailyLogs.forEach(log => {
      const className = (log.classTime || '').trim() || '반 미지정';
      if (!map.has(className)) map.set(className, []);
      map.get(className).push(log);
    });
    return Array.from(map.entries())
      .map(([className, logs]) => ({ className, logs }))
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
        const autoMessage = `[이화수풀림수학학원 ${monthNum}월 학습 안내]\n안녕하세요, ${stu.studentName} 학생 학부모님. ${monthNum}월 한 달간 학습 현황을 안내해 드립니다.\n\n■ 사용 교재\n• 진행 중: ${usingBooks.length > 0 ? usingBooks.join(', ') : '교재 확인 중'}\n${completedBooks.length > 0 ? `• 학습 완료: ${completedBooks.join(', ')}\n` : ''}\n■ ${monthNum}월 수업 진도\n${progressLines || '• 수업 진도 기록을 입력해 주세요.'}\n\n■ 수업 태도 및 특이사항\n${attitudeLines || '• 성실하게 수업에 참여하고 있습니다.'}\n\n궁금하신 점은 언제든 편하게 연락 주세요. 감사합니다.`;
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

  const filteredAssignStudents = useMemo(() => allRosterStudents.filter(stu => {
    if (gradeFilter !== '전체' && stu.grade !== gradeFilter) return false;
    if (searchQuery && !stu.studentName.includes(searchQuery)) return false;
    if (assignTeacherFilter === '미배정') return !stu.assignedTeacher;
    if (assignTeacherFilter !== '전체' && stu.assignedTeacher !== assignTeacherFilter) return false;
    return true;
  }), [allRosterStudents, gradeFilter, searchQuery, assignTeacherFilter]);

  const filteredWaitlist = useMemo(() => waitlist.filter(w => {
    if (gradeFilter !== '전체' && w.grade !== gradeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.trim();
      const matchName = (w.studentName || '').includes(q);
      const matchSchool = (w.school || '').includes(q);
      const matchNote = (w.note || '').includes(q);
      const matchPhone = (w.parentPhone || '').includes(q);
      if (!matchName && !matchSchool && !matchNote && !matchPhone) return false;
    }
    return true;
  }), [waitlist, gradeFilter, searchQuery]);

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
    return true;
  }), [notices, noticeFilter]);

  const pendingMakeups = useMemo(() => makeups.filter(m => m.status !== 'completed').filter(m => {
    if (makeupTeacherFilter !== '전체' && m.makeupTeacher !== makeupTeacherFilter) return false;
    if (searchQuery && !(m.studentName || '').includes(searchQuery)) return false;
    return true;
  }), [makeups, makeupTeacherFilter, searchQuery]);

  const completedMakeups = useMemo(() => makeups.filter(m => m.status === 'completed').sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0)), [makeups]);

  const pendingCount = textbookRecords.filter(r => r.paymentStatus === 'pending').length;
  const paidCount = textbookRecords.filter(r => r.paymentStatus === 'paid').length;
  const grades = ['전체', '초2', '초3', '초4', '초5', '초6', '중1', '중2'];

  const filledBatchStudentCount = useMemo(() => studentsInBatchClass.filter(stu => {
    const entry = batchEntries[stu.key];
    return entry && ((entry.progress || '').trim() || (entry.attitude || '').trim() || (entry.homework || '').trim());
  }).length, [studentsInBatchClass, batchEntries]);

  const handleOpenStudentBooksTab = (studentName, grade) => {
    setGradeFilter('전체'); setSearchQuery(''); setActiveTab('students');
    setSelectedStudent({ name: studentName, grade });
  };

  const selectedStudentRecords = useMemo(() => {
    if (!selectedStudent) return [];
    return records.filter(
      r => r.studentName === selectedStudent.name && r.grade === selectedStudent.grade && r.bookTitle && r.paymentStatus !== 'none'
    );
  }, [records, selectedStudent]);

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
                {STAFF_LIST.map((staff) => (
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
                {selectedLoginUser === '원장' ? '원장 전용 비밀번호' : '선생님 비밀번호'}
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
              <button onClick={() => setShowPinModal(true)} className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" />비밀번호
              </button>
            )}
            <button onClick={handleLogout} className="bg-slate-100 text-slate-600 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
              <LogOut className="w-3.5 h-3.5" />나가기
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 flex border-t border-slate-100 overflow-x-auto">
          <button onClick={() => setActiveTab('notices')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'notices' ? 'border-amber-500 text-amber-700' : 'border-transparent text-slate-500'}`}>
            <Megaphone className="w-4 h-4" />공지·소통방 ({notices.length + staffChats.length})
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
              <Clock className="w-4 h-4" />교재 수납 ({textbookRecords.length})
            </button>
          )}
          <button onClick={() => setActiveTab('students')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'students' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Users className="w-4 h-4" />학생별 교재 ({uniqueStudents.length})
          </button>
          {isDirector && (
            <button onClick={() => setActiveTab('add')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'add' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
              <Plus className="w-4 h-4" />교재등록
            </button>
          )}
          <button onClick={() => setActiveTab('logs')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'logs' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}>
            <ClipboardList className="w-4 h-4" />일일 수업일지 ({dailyLogs.length})
          </button>
          <button onClick={() => setActiveTab('report')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'report' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}>
            <FileText className="w-4 h-4" />월말 보고서
          </button>
          <button onClick={() => setActiveTab('assign')} className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'assign' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <UserCheck className="w-4 h-4" />{isDirector ? `학생 등록·배정 (${allRosterStudents.length})` : `학생 명단 (${allRosterStudents.length})`}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5">
        {/* ================= 0-1. 공지사항 2분할 창 ================= */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            {pinnedNotices.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                  <Pin className="w-4 h-4 text-amber-600 fill-amber-500" />상단 고정 공지 (계속 숙지할 사항)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {pinnedNotices.map(item => (
                    <div key={`pin_${item.id}`} className="bg-white/95 border border-amber-200 rounded-xl p-2.5 flex items-start justify-between gap-2">
                      <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-wrap leading-relaxed font-medium">{item.content}</div>
                      {isDirector && (
                        <button type="button" onClick={() => handleToggleNoticePin(item)} className="text-[11px] text-amber-700 hover:underline shrink-0 font-semibold">해제</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 왼쪽: 원장 공지 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><Megaphone className="w-4 h-4 text-amber-400" /><span className="font-bold text-sm">원장 공지 · 주간 할 일</span></div>
                  <div className="flex items-center gap-1">
                    {['전체', '이번주', '고정'].map(f => (
                      <button key={f} type="button" onClick={() => setNoticeFilter(f)} className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${noticeFilter === f ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                        {f === '이번주' ? '이번주' : f === '고정' ? '고정' : '전체'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-slate-100/80 h-[440px] overflow-y-auto space-y-3.5">
                  {filteredNotices.length === 0 ? (
                    <div className="text-center py-20 text-slate-400 text-xs">등록된 원장 공지사항이 없습니다.</div>
                  ) : (
                    filteredNotices.map(item => {
                      const isWeekly = item.category === 'weekly';
                      const isPinned = item.isPinned;
                      const checkedList = Array.isArray(item.checkedBy) ? item.checkedBy : [];
                      const amIChecked = checkedList.includes(currentUser);

                      return (
                        <div key={item.id} className="flex flex-col items-start">
                          <div className="flex items-center gap-1.5 mb-1 px-1">
                            <span className="text-xs font-extrabold text-slate-800">{item.author || '원장'}</span>
                            {isPinned && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-900">상시 고정</span>}
                            {isWeekly && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">이번주 할일</span>}
                            {!isPinned && !isWeekly && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">공지</span>}
                          </div>

                          <div className="flex items-end gap-1.5 max-w-full">
                            <div
                              onDoubleClick={() => handleToggleNoticeReadCheck(item)}
                              title="더블클릭하면 ✅ 확인 표시가 됩니다"
                              className={`rounded-2xl rounded-tl-xs px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-wrap leading-relaxed border select-none cursor-pointer transition-all ${
                                isPinned
                                  ? 'bg-amber-50 border-amber-300 text-slate-900 hover:border-amber-400'
                                  : isWeekly
                                    ? 'bg-white border-indigo-200 text-slate-900 hover:border-indigo-400'
                                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                              }`}
                            >
                              {item.content}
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
                            {checkedList.map((staffName) => (
                              <span
                                key={`${item.id}_chk_${staffName}`}
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs"
                              >
                                <span>✅</span>
                                <span>{staffName}</span>
                              </span>
                            ))}
                            <span className="text-[10px] text-slate-400 ml-0.5">
                              {amIChecked ? '(더블클릭 취소)' : '(더블클릭 확인)'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {isDirector ? (
                  <form onSubmit={handleSendNotice} className="p-3 bg-white border-t border-slate-200 space-y-2 mt-auto">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[{ k: 'weekly', l: '이번주 할일', a: 'bg-indigo-600 text-white border-indigo-600' }, { k: 'pinned', l: '상시 고정', a: 'bg-amber-400 text-slate-900 border-amber-500' }, { k: 'normal', l: '일반 공지', a: 'bg-slate-800 text-white border-slate-800' }].map(b => (
                        <button key={b.k} type="button" onClick={() => setNoticeCategory(b.k)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${noticeCategory === b.k ? b.a : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{b.l}</button>
                      ))}
                    </div>
                    <div className="flex gap-2 items-end">
                      <textarea rows={2} placeholder="원장 공지 입력... (Enter 전송)" value={noticeText} onChange={(e) => setNoticeText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendNotice(e); } }} className="flex-1 p-2 border border-slate-300 rounded-xl text-xs sm:text-sm resize-none focus:outline-none focus:border-indigo-600" />
                      <button type="submit" className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"><Send className="w-3.5 h-3.5" />공지</button>
                    </div>
                  </form>
                ) : (
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 text-center mt-auto">
                    공지를 확인하셨다면 위 공지 말풍선을 <strong>더블클릭</strong>해 주세요 (✅ 표시됨)
                  </div>
                )}
              </div>

              {/* 오른쪽: 선생님 소통 실시간 전달방 */}
              <div className="bg-white rounded-2xl border border-indigo-200 shadow-2xs overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-indigo-600 text-white flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-indigo-200" /><span className="font-bold text-sm">선생님 소통 · 실시간 전달방</span></div>
                  <span className="text-[11px] text-indigo-100">원장 확인 체크 · 답글 지원</span>
                </div>

                <div ref={staffChatContainerRef} className="p-4 bg-[#e9eef5] h-[440px] overflow-y-auto space-y-3.5">
                  {staffChats.length === 0 ? (
                    <div className="text-center py-20 text-slate-500 text-xs">새 교재 배정, 교재 완료, 학생 결석 등 전달할 내용을 자유롭게 적어주세요.</div>
                  ) : (
                    staffChats.map(msg => {
                      const isMine = msg.author === currentUser;
                      const isChecked = Boolean(msg.directorChecked);
                      const replies = msg.replies || [];
                      const isReplyBoxOpen = openReplyId === msg.id;
                      const tagStyle = msg.tag === '새교재' ? 'bg-orange-500 text-white' : msg.tag === '교재완료' ? 'bg-emerald-600 text-white' : msg.tag === '결석' ? 'bg-rose-600 text-white' : 'bg-slate-600 text-white';

                      return (
                        <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 mb-1 px-1">
                            <span className="text-xs font-extrabold text-slate-800">{msg.author}</span>
                            {msg.tag && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tagStyle}`}>{msg.tag}</span>}
                          </div>

                          <div className={`flex items-end gap-1.5 max-w-[92%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className={`rounded-2xl px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm whitespace-pre-wrap leading-relaxed border ${isMine ? 'bg-indigo-600 text-white border-indigo-600 rounded-tr-xs' : 'bg-white text-slate-900 border-slate-200 rounded-tl-xs'}`}>
                              {msg.content}
                            </div>
                            <div className={`flex flex-col gap-0.5 shrink-0 pb-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
                              <span className="text-[10px] text-slate-500">{formatNoticeTime(msg.createdAt)}</span>
                              {(isDirector || isMine) && (
                                <button type="button" onClick={() => handleDeleteStaffChat(msg)} className="p-0.5 rounded text-slate-400 hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                              )}
                            </div>
                          </div>

                          <div className={`flex items-center gap-1.5 mt-1.5 px-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                            {isDirector ? (
                              <button type="button" onClick={() => handleToggleDirectorCheck(msg)} className={`px-2 py-0.5 rounded-md text-[11px] font-bold border flex items-center gap-1 transition-colors ${isChecked ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-white text-slate-600 border-slate-300 hover:border-emerald-500 hover:text-emerald-700'}`}>
                                {isChecked ? <><CheckSquare className="w-3.5 h-3.5" />원장 확인완료</> : <><Square className="w-3.5 h-3.5" />원장 확인</>}
                              </button>
                            ) : (
                              isChecked && <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1"><Check className="w-3 h-3" />원장 확인완료</span>
                            )}
                            <button type="button" onClick={() => setOpenReplyId(isReplyBoxOpen ? null : msg.id)} className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border flex items-center gap-1 transition-colors ${isReplyBoxOpen ? 'bg-slate-800 text-white border-slate-800' : 'bg-white/90 text-slate-600 border-slate-200 hover:bg-white hover:text-indigo-600'}`}>
                              <CornerDownRight className="w-3 h-3" />{replies.length > 0 ? `답글 (${replies.length})` : '답글'}
                            </button>
                          </div>

                          {replies.length > 0 && (
                            <div className={`mt-1.5 space-y-1 max-w-[88%] ${isMine ? 'pr-1' : 'pl-2'}`}>
                              {replies.map(rep => (
                                <div key={rep.id} className="bg-white/95 border border-slate-200 rounded-xl px-3 py-1.5 text-xs flex items-start justify-between gap-2 shadow-2xs">
                                  <div className="flex items-start gap-1.5 min-w-0">
                                    <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                      <span className="font-extrabold text-indigo-700 mr-1.5">{rep.author}:</span>
                                      <span className="text-slate-800 break-words whitespace-pre-wrap">{rep.content}</span>
                                      <span className="text-[10px] text-slate-400 ml-1.5">{formatNoticeTime(rep.createdAt)}</span>
                                    </div>
                                  </div>
                                  {(isDirector || rep.author === currentUser) && (
                                    <button type="button" onClick={() => handleDeleteChatReply(msg, rep)} className="text-slate-400 hover:text-red-500 shrink-0 p-0.5"><X className="w-3 h-3" /></button>
                                  )}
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
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSendStaffChat} className="p-3 bg-white border-t border-slate-200 space-y-2 mt-auto">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400 mr-0.5">말머리:</span>
                    {[{ label: '전달', active: 'bg-slate-800 text-white border-slate-800' }, { label: '새교재', active: 'bg-orange-500 text-white border-orange-500' }, { label: '교재완료', active: 'bg-emerald-600 text-white border-emerald-600' }, { label: '결석', active: 'bg-rose-600 text-white border-rose-600' }].map(t => (
                      <button key={t.label} type="button" onClick={() => setChatTag(t.label)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${chatTag === t.label ? t.active : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{t.label}</button>
                    ))}
                  </div>
                  <div className="flex gap-2 items-end">
                    <textarea rows={2} placeholder={`${currentUser} 이름으로 전달할 내용을 입력하세요... (Enter 전송)`} value={chatText} onChange={(e) => setChatText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendStaffChat(e); } }} className="flex-1 p-2 border border-slate-300 rounded-xl text-xs sm:text-sm resize-none focus:outline-none focus:border-indigo-600" />
                    <button type="submit" className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"><Send className="w-3.5 h-3.5" />전송</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ================= 0-1B. 선생님별 시간표 탭 ================= */}
        {activeTab === 'timetable' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-500 mr-1">선생님 시간표:</span>
                  {STAFF_LIST.map(staff => (
                    <button
                      key={`tt_tab_${staff}`}
                      type="button"
                      onClick={() => setTtTeacher(staff)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                        ttTeacher === staff
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {staff}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ttShowSat}
                      onChange={(e) => setTtShowSat(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    토요일(SAT) 표시
                  </label>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    인쇄
                  </button>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  {isDirector ? (
                    <>
                      <input
                        type="text"
                        value={ttTitleEdit}
                        onChange={(e) => setTtTitleEdit(e.target.value)}
                        onBlur={handleSaveTimetableTitle}
                        placeholder="예: 26년 12월 (원장)"
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-extrabold text-slate-900 w-56 bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-600"
                      />
                      <button
                        type="button"
                        onClick={handleSaveTimetableTitle}
                        className="px-2.5 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold"
                      >
                        제목 저장
                      </button>
                    </>
                  ) : (
                    <span className="text-base font-extrabold text-slate-900">{currentTimetableDoc.title}</span>
                  )}
                </div>

                {isDirector && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleSyncTimetableFromRoster}
                      className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      학생 배정 명단에서 자동 불러오기
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewBlockModal('MON')}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs"
                    >
                      <Plus className="w-4 h-4" />
                      수업 블록 추가
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-2 border-slate-800 shadow-sm overflow-x-auto">
              <div className="px-5 py-3.5 border-b-2 border-slate-800 flex items-center justify-between bg-white">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {currentTimetableDoc.title || `${ttTeacher} 시간표`}
                </h2>
                {isDirector && (
                  <span className="text-xs text-slate-400 print:hidden">
                    블록을 클릭하면 수정·삭제할 수 있습니다
                  </span>
                )}
              </div>

              <div className={`min-w-[780px] grid ${ttShowSat ? 'grid-cols-6' : 'grid-cols-5'} divide-x-2 divide-slate-800`}>
                {visibleWeekdays.map(day => {
                  const blocksForDay = (currentTimetableDoc.blocks || [])
                    .filter(b => (b.days || [b.day]).includes(day.key))
                    .map(b => ({ ...b, parsed: parseTimeRangeMinutes(b.timeStr) }))
                    .sort((a, b) => {
                      if (a.parsed && b.parsed) return a.parsed.startMin - b.parsed.startMin;
                      if (a.parsed) return -1;
                      if (b.parsed) return 1;
                      return (a.timeStr || '').localeCompare(b.timeStr || '');
                    });

                  const allParsed = (currentTimetableDoc.blocks || [])
                    .map(b => parseTimeRangeMinutes(b.timeStr))
                    .filter(Boolean);
                  const baseStartMin = allParsed.length > 0 ? Math.min(...allParsed.map(p => p.startMin)) : 14 * 60;
                  let cursorMin = baseStartMin;

                  return (
                    <div key={day.key} className="flex flex-col bg-white">
                      <div className="py-2.5 text-center font-black text-sm sm:text-base tracking-wider text-slate-900 border-b-2 border-slate-800 bg-slate-50 flex items-center justify-center gap-1.5">
                        <span>{day.label}</span>
                        {isDirector && (
                          <button
                            type="button"
                            onClick={() => openNewBlockModal(day.key)}
                            title={`${day.ko}요일 수업 추가`}
                            className="w-5 h-5 rounded-full bg-slate-200 hover:bg-indigo-600 text-slate-700 hover:text-white text-xs font-bold flex items-center justify-center transition-colors print:hidden"
                          >
                            +
                          </button>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col divide-y divide-slate-300 min-h-[460px]">
                        {blocksForDay.length === 0 ? (
                          <div
                            onClick={() => isDirector && openNewBlockModal(day.key)}
                            className={`flex-1 flex items-center justify-center text-xs text-slate-300 ${isDirector ? 'cursor-pointer hover:bg-slate-50' : ''}`}
                          >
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
                                const duration = blk.parsed.endMin - blk.parsed.startMin;
                                blockMinHeight = Math.max(96, Math.round(duration * 1.45));
                                cursorMin = blk.parsed.endMin;
                              }

                              return (
                                <React.Fragment key={`${day.key}_${blk.id}`}>
                                  {gapHeight > 0 && <div style={{ minHeight: `${gapHeight}px` }} className="bg-white" />}
                                  <div
                                    onClick={() => openEditBlockModal(blk)}
                                    style={{ minHeight: `${blockMinHeight}px` }}
                                    className={`p-3 flex flex-col items-center justify-center text-center transition-opacity ${colorObj.bg} ${colorObj.text} ${
                                      isDirector ? 'cursor-pointer hover:opacity-90' : ''
                                    }`}
                                  >
                                    {(blk.timeStr || blk.label) && (
                                      <div className="font-extrabold text-sm sm:text-[15px] mb-1.5 leading-snug">
                                        {blk.timeStr}{blk.label ? ` (${blk.label})` : ''}
                                      </div>
                                    )}
                                    {blk.studentsText && (
                                      <div className="text-xs sm:text-[13px] font-semibold whitespace-pre-wrap leading-relaxed break-keep">
                                        {blk.studentsText}
                                      </div>
                                    )}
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

        {/* ================= 0-2. 결석 · 보강 확인 탭 ================= */}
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
                  {grades.map(g => (
                    <button key={`abs_g_${g}`} type="button" onClick={() => setAbsGrade(g)} className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${absGrade === g ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{g}</button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {allRosterStudents.filter(s => absGrade === '전체' || s.grade === absGrade).map(stu => (
                    <button key={`abs_pick_${stu.key}`} type="button" onClick={() => { setAbsStudentName(stu.studentName); if (stu.grade && stu.grade !== '미지정') setAbsGrade(stu.grade); if (stu.assignedTeacher) setAbsMakeupTeacher(stu.assignedTeacher); }} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${absStudentName === stu.studentName ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-400'}`}>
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
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">보강 일시 (날짜·시간)</label>
                  <input type="text" placeholder="예: 12/3(목) 4:30" value={absMakeupTime} onChange={(e) => setAbsMakeupTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">보강 담당 선생님</label>
                  <select value={absMakeupTeacher} onChange={(e) => setAbsMakeupTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">
                    {STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label>
                  <input type="text" placeholder="예: 수력충전 4단원 진도 및 오답 클리닉" value={absMakeupContent} onChange={(e) => setAbsMakeupContent(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                </div>
              </div>

              <button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs">결석·보강 목록에 등록하기</button>
            </form>

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">담당별 보기:</span>
                  {['전체', ...STAFF_LIST].map(t => (
                    <button key={`mk_f_${t}`} type="button" onClick={() => setMakeupTeacherFilter(t)} className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${makeupTeacherFilter === t ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>
                  ))}
                </div>
                <div className="relative w-full sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" placeholder="학생 이름 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                </div>
              </div>

              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-extrabold text-rose-800 flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>보강 필요 / 예정 학생 ({pendingMakeups.length}명)</h3>
                <span className="text-[11px] text-slate-400">최근 등록순 · 카드를 클릭하면 상세 내용 확인 및 일정 입력</span>
              </div>

              {pendingMakeups.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">현재 보강이 필요한 결석생이 없습니다.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {pendingMakeups.map(item => {
                    const hasSchedule = Boolean((item.makeupDateTime || '').trim());
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedMakeup(item)}
                        className={`bg-white p-3 rounded-xl border cursor-pointer transition-all hover:shadow-md flex flex-col justify-between gap-2 ${
                          hasSchedule ? 'border-indigo-200 hover:border-indigo-400' : 'border-rose-300 bg-rose-50/25 hover:border-rose-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="font-extrabold text-sm text-slate-900 truncate">{item.studentName}</span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{item.grade}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleCompleteMakeup(item); }}
                            className="px-1.5 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold flex items-center gap-0.5 shrink-0 transition-colors"
                          >
                            <Check className="w-3 h-3" />완료
                          </button>
                        </div>
                        <div className="space-y-1 text-[11px]">
                          <div className="text-rose-700 font-semibold truncate">
                            결석: {item.absenceDate ? item.absenceDate.slice(5) : ''}{item.absenceReason ? ` (${item.absenceReason})` : ''}
                          </div>
                          {hasSchedule ? (
                            <div className="text-indigo-700 font-bold truncate">보강: {item.makeupDateTime} · {item.makeupTeacher || '원장'}</div>
                          ) : (
                            <div className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">일정 미정 · 클릭</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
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

        {/* ================= 0-3. 대기학생 목록 탭 (원장 전용) ================= */}
        {isDirector && activeTab === 'waitlist' && (
          <div className="space-y-5">
            <form onSubmit={handleSaveWaitlistStudent} className="bg-white p-5 rounded-2xl border border-purple-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <UserPlus className="w-5 h-5 text-purple-600" />
                  {editingWaitId ? '대기학생 정보 수정' : '신규 대기학생 등록 (원장 전용)'}
                </h2>
                {editingWaitId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWaitId(null);
                      setWaitName('');
                      setWaitSchool('');
                      setWaitPhone('');
                      setWaitNote('');
                    }}
                    className="text-xs text-slate-500 underline"
                  >
                    수정 취소
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">
                    등록 확정 시 카드의 [정식 등록] 버튼을 누르면 대기 목록에서 사라지고 학생 명단으로 바로 이동합니다
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학생 이름 *</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 김하늘"
                    value={waitName}
                    onChange={(e) => setWaitName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학교</label>
                  <input
                    type="text"
                    placeholder="예: 상동초, 부천중"
                    value={waitSchool}
                    onChange={(e) => setWaitSchool(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학년</label>
                  <select
                    value={waitGrade}
                    onChange={(e) => setWaitGrade(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                  >
                    {grades.filter(g => g !== '전체').map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학부모 전화번호</label>
                  <input
                    type="tel"
                    placeholder="예: 010-1234-5678"
                    value={waitPhone}
                    onChange={(e) => setWaitPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">내용 (상담 내역 · 희망 요일/시간 · 학습 수준 등)</label>
                <textarea
                  rows={2}
                  placeholder="예: 월수금 3시 타임 대기 희망 / 현재 연산 위주 학습 중, 1월 개강 시 합류 예정"
                  value={waitNote}
                  onChange={(e) => setWaitNote(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs"
              >
                {editingWaitId ? '수정 내용 저장하기' : '대기학생 목록에 추가하기'}
              </button>
            </form>

            <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="학생 이름, 학교, 전화번호 또는 내용 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                {grades.map((g) => (
                  <button
                    key={`wait_f_${g}`}
                    type="button"
                    onClick={() => setGradeFilter(g)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      gradeFilter === g ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {filteredWaitlist.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                현재 등록된 대기학생이 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredWaitlist.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-2xl border border-purple-200/90 shadow-2xs flex flex-col justify-between gap-3 hover:border-purple-400 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="font-extrabold text-base text-slate-900 truncate">{item.studentName}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                            {item.grade}
                          </span>
                          {item.school && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 flex items-center gap-1">
                              <School className="w-3 h-3 text-slate-500" />
                              {item.school}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditWaitlistStudent(item)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            title="수정"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWaitlistStudent(item)}
                            className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg"
                            title="삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {item.parentPhone && (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span>{item.parentPhone}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(item.parentPhone);
                              showToast('전화번호가 복사되었습니다.');
                            }}
                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 underline ml-1"
                          >
                            복사
                          </button>
                        </div>
                      )}

                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed min-h-[54px]">
                        {item.note || '기록된 상담 내용이 없습니다.'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-400">
                        접수: {formatNoticeTime(item.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEnrollModal(item)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-2xs"
                      >
                        <ArrowRightCircle className="w-4 h-4" />
                        정식 등록 (명단 이동)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 1. 교재 수납 현황 ================= */}
        {isDirector && activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <button onClick={() => setStatusFilter(statusFilter === '대기' ? '전체' : '대기')} className={`p-4 rounded-xl border text-left transition-all ${statusFilter === '대기' ? 'bg-orange-500 text-white border-orange-600 shadow-md' : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'}`}>
                <div className="text-xs font-semibold opacity-90 mb-1">주황색 · 입금요청 / 대기</div>
                <div className="text-2xl font-extrabold">{pendingCount}건</div>
              </button>
              <button onClick={() => setStatusFilter(statusFilter === '완료' ? '전체' : '완료')} className={`p-4 rounded-xl border text-left transition-all ${statusFilter === '완료' ? 'bg-amber-400 text-slate-900 border-amber-500 shadow-md' : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'}`}>
                <div className="text-xs font-semibold opacity-90 mb-1">노란색 · 입금완료</div>
                <div className="text-2xl font-extrabold">{paidCount}건</div>
              </button>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 mb-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="학생 이름 또는 교재명 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">보기:</span>
                {grades.map((g) => (
                  <button key={g} onClick={() => setGradeFilter(g)} className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${gradeFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{g}</button>
                ))}
              </div>
              <div className="pt-2.5 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-indigo-600 mr-1 whitespace-nowrap flex items-center gap-1"><CheckSquare className="w-3.5 h-3.5" />미납 일괄체크:</span>
                {grades.map((g) => {
                  const gradePendingItems = textbookRecords.filter(r => r.paymentStatus === 'pending' && (g === '전체' || r.grade === g));
                  const count = gradePendingItems.length;
                  const isChecked = count > 0 && gradePendingItems.every(r => selectedIds.includes(r.id));
                  return (
                    <button key={`bulk_${g}`} onClick={() => handleToggleGradeSelect(g)} className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${isChecked ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-indigo-50/70 text-indigo-700 border-indigo-200 hover:bg-indigo-100'}`}>
                      {isChecked ? `✓ ${g}(${count})` : `${g}(${count})`}
                    </button>
                  );
                })}
                {selectedIds.length > 0 && (
                  <button onClick={() => setSelectedIds([])} className="ml-auto px-2 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 underline whitespace-nowrap">전체해제</button>
                )}
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl mb-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                <span className="text-sm font-medium">{selectedIds.length}건 선택됨</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={copySelectedBillingMessages}
                    className="bg-white text-indigo-900 px-3 py-1.5 rounded-lg text-xs font-extrabold hover:bg-indigo-50 flex items-center gap-1 shadow-2xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    선택 교재 청구문자 복사
                  </button>
                  <button type="button" onClick={handleBulkPaid} className="bg-amber-300 text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-200">선택 항목 노란색(입금완료) 변경</button>
                  <button type="button" onClick={handleBulkDelete} className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-600 flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" />선택 항목 일괄 삭제</button>
                </div>
              </div>
            )}

            {statusFilter !== '완료' && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <h2 className="text-sm font-bold text-orange-800 flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block"></span>입금 대기 목록 ({pendingList.length}건)</h2>
                </div>
                {pendingList.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">현재 입금 대기 중인 교재가 없습니다.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {pendingList.map(renderRecordCard)}
                  </div>
                )}
              </div>
            )}

            {statusFilter !== '대기' && (
              <div className="pt-5 border-t-2 border-dashed border-slate-200">
                <button type="button" onClick={() => setShowPaidSection(!showPaidSection)} className="w-full flex items-center justify-between mb-3 px-3 py-2.5 bg-amber-100/80 hover:bg-amber-100 rounded-xl border border-amber-200 transition-colors">
                  <span className="text-sm font-bold text-amber-950 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-600 inline-block"></span>입금 완료 목록 ({paidList.length}건)</span>
                  <span className="text-xs font-semibold text-amber-800 flex items-center gap-1">{showPaidSection ? <>접어두기 <ChevronUp className="w-4 h-4" /></> : <>펼쳐보기 <ChevronDown className="w-4 h-4" /></>}</span>
                </button>
                {showPaidSection && (
                  paidList.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">입금 완료된 내역이 없습니다.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 opacity-95">
                      {paidList.map(renderRecordCard)}
                    </div>
                  )
                )}
              </div>
            )}
          </>
        )}

        {/* ================= 2. 학생별 교재이력 ================= */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="학생 이름으로 찾기..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                {grades.map((g) => (
                  <button key={g} onClick={() => setGradeFilter(g)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${gradeFilter === g ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {uniqueStudents.map((stu) => {
                const usingBooks = stu.items.filter(i => i.studyStatus === 'using');
                const completedBooks = stu.items.filter(i => i.studyStatus === 'completed');
                return (
                  <div
                    key={stu.key}
                    onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                    className="bg-white p-3 rounded-xl border border-slate-200 hover:border-indigo-400 cursor-pointer transition-all shadow-2xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="font-bold text-slate-900 text-sm truncate">{stu.studentName}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {stu.assignedTeacher && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">{stu.assignedTeacher}</span>}
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{stu.grade}</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        <span>진행: <strong className="text-slate-800">{usingBooks.length}권</strong></span>
                        <span>완료: <strong className="text-slate-600">{completedBooks.length}권</strong></span>
                      </div>
                    </div>
                    {usingBooks.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                        {usingBooks.map(b => (
                          <span
                            key={b.id}
                            className={`text-[10px] px-1.5 py-0.5 rounded font-medium truncate max-w-full ${
                              isDirector ? (b.paymentStatus === 'paid' ? 'bg-amber-200 text-amber-950' : 'bg-orange-100 text-orange-800') : 'bg-indigo-50 text-indigo-800'
                            }`}
                          >
                            {b.bookTitle}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 3. 새 교재 / 엑셀등록 (원장 전용) ================= */}
        {isDirector && activeTab === 'add' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <form onSubmit={handleAddSingle} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2"><Plus className="w-5 h-5 text-indigo-600" />새 교재 개별 등록</h2>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">학생 이름</label>
                  <input type="text" required placeholder="예: 김서율" value={newStudentName} onChange={(e) => setNewStudentName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">학년</label>
                  <select value={newGrade} onChange={(e) => setNewGrade(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                    {grades.filter(g => g !== '전체').map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">새 교재명</label>
                <input type="text" required placeholder="예: 리피트개념1-1" value={newBookTitle} onChange={(e) => setNewBookTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">교재비 (원)</label>
                <input type="number" placeholder="15000" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-sm">주황색(입금대기)으로 등록하기</button>
            </form>

            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="w-5 h-5 text-emerald-600" />엑셀 데이터 복사 · 붙여넣기</h2>
              <p className="text-xs text-slate-500 leading-relaxed">엑셀에서 <strong>[학생명 / 학년 / 교재명 / 가격]</strong> 영역을 복사(Ctrl+C)한 뒤 붙여넣으세요. 중복은 자동 제외됩니다.</p>
              <textarea rows={6} placeholder={`손아윤\t중1\t리피트개념1-1\t16000\n박서후\t초4\t수력4-1\t14500`} value={pasteText} onChange={(e) => setPasteText(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg text-xs font-mono bg-slate-50" />
              <button type="button" onClick={handlePasteImport} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-sm">붙여넣은 명단(중복 자동 제외) 일괄 등록하기</button>
            </div>
          </div>
        )}

        {/* ================= 4. 일일 수업일지 ================= */}
        {activeTab === 'logs' && (
          <div className="space-y-5">
            <div className="bg-white p-2 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-2 shadow-2xs">
              <button type="button" onClick={() => { setShowLogInputForm(true); setLogEntryMode('batch'); setEditingLogId(null); }} className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${showLogInputForm && logEntryMode === 'batch' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
                <Layers className="w-4 h-4" />반별 연속 일괄 입력
              </button>
              <button type="button" onClick={() => { setShowLogInputForm(true); setLogEntryMode('single'); }} className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${showLogInputForm && logEntryMode === 'single' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
                <ClipboardList className="w-4 h-4" />개별 학생 1명 입력
              </button>
              <button type="button" onClick={() => setShowLogInputForm(!showLogInputForm)} className="py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 whitespace-nowrap">
                {showLogInputForm ? <>입력창 접기 <ChevronUp className="w-4 h-4" /></> : <>입력창 열기 <ChevronDown className="w-4 h-4" /></>}
              </button>
            </div>

            {showLogInputForm && logEntryMode === 'batch' && (
              <form onSubmit={handleSaveBatchLogs} className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base"><Layers className="w-5 h-5 text-emerald-600" />반별 수업 일지 연속 입력</h2>
                  <span className="text-xs text-slate-500">반을 누르면 해당 반 학생 전체가 한 줄에 5개씩 펼쳐집니다</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">수업 날짜</label>
                    <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님</label>
                    <select value={logTeacher} onChange={(e) => setLogTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">
                      {STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">1단계 · 수업 반 선택</span>
                    {isDirector && selectedBatchClass && (
                      <button type="button" onClick={() => setShowClassRosterPicker(!showClassRosterPicker)} className="text-xs font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 hover:bg-indigo-50">
                        {showClassRosterPicker ? '학생 추가창 닫기' : `+ [${selectedBatchClass}] 반 학생 추가/편집`}
                      </button>
                    )}
                  </div>

                  {availableClasses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {availableClasses.map(cls => (
                        <button key={cls.name} type="button" onClick={() => { setSelectedBatchClass(cls.name); setShowClassRosterPicker(false); }} className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${selectedBatchClass === cls.name ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'}`}>
                          {cls.name} ({cls.count}명)
                        </button>
                      ))}
                    </div>
                  )}

                  {isDirector && (
                    <div className="flex gap-2 pt-1">
                      <input type="text" placeholder="새 반 이름 입력 (예: 월수금3, 화목4:30)" value={newBatchClassInput} onChange={(e) => setNewBatchClassInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCreateNewBatchClass(); } }} className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                      <button type="button" onClick={handleCreateNewBatchClass} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold whitespace-nowrap">반 열기 / 만들기</button>
                    </div>
                  )}
                </div>

                {isDirector && selectedBatchClass && showClassRosterPicker && (
                  <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-950">[{selectedBatchClass}] 반에 포함할 학생 클릭</span>
                      <input type="text" placeholder="이름 검색..." value={classPickerSearch} onChange={(e) => setClassPickerSearch(e.target.value)} className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-xs w-36" />
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                      {allRosterStudents.filter(s => !classPickerSearch || s.studentName.includes(classPickerSearch)).map(stu => {
                        const isInThisClass = stu.classTime === selectedBatchClass;
                        return (
                          <button key={`pick_${stu.key}`} type="button" onClick={() => handleUpdateStudentClass(stu.studentName, stu.grade, isInThisClass ? '' : selectedBatchClass)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${isInThisClass ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'}`}>
                            {isInThisClass ? `✓ ${stu.studentName}(${stu.grade})` : `${stu.studentName}(${stu.grade})`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedBatchClass && (
                  <div className="space-y-3 pt-1">
                    {studentsInBatchClass.length === 0 ? (
                      <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-2">
                        <p className="text-xs text-slate-600 font-medium">아직 <strong>[{selectedBatchClass}]</strong> 반에 배정된 학생이 없습니다.</p>
                        {isDirector && <button type="button" onClick={() => setShowClassRosterPicker(true)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">+ 이 반에 학생 추가하기</button>}
                      </div>
                    ) : (
                      <>
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-amber-500" />반 공통 내용 한 번에 채우기</div>
                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                            <input type="text" placeholder="공통 진도 (예: 단원평가 3회)" value={commonProgress} onChange={(e) => setCommonProgress(e.target.value)} className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                            <input type="text" placeholder="공통 숙제 (예: 프린트 3장)" value={commonHomework} onChange={(e) => setCommonHomework(e.target.value)} className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                            <button type="button" onClick={handleApplyCommonToBatch} className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold">전체 칸 채우기</button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                          {studentsInBatchClass.map((stu, idx) => {
                            const entry = batchEntries[stu.key] || { progress: '', attitude: '', homework: '' };
                            const hasContent = Boolean((entry.progress || '').trim() || (entry.attitude || '').trim() || (entry.homework || '').trim());
                            return (
                              <div key={`batch_row_${stu.key}`} className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between gap-1.5 ${hasContent ? 'bg-emerald-50/40 border-emerald-400 shadow-2xs' : 'bg-white border-slate-200'}`}>
                                <div className="flex items-center justify-between gap-1">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="text-[11px] font-bold text-slate-400">{idx + 1}.</span>
                                    <span className="font-extrabold text-xs text-slate-900 truncate">{stu.studentName}</span>
                                    <span className="text-[10px] font-semibold px-1 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{stu.grade}</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button type="button" onClick={() => handleFillPreviousLog(stu)} className="px-1 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200">직전</button>
                                    <button type="button" onClick={() => handleBatchFieldChange(stu.key, 'attitude', '결석')} className="px-1 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100">결석</button>
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <input type="text" placeholder="1. 진도 상황" value={entry.progress} onChange={(e) => handleBatchFieldChange(stu.key, 'progress', e.target.value)} className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-emerald-600" />
                                  <input type="text" placeholder="2. 태도 / 특이사항" value={entry.attitude} onChange={(e) => handleBatchFieldChange(stu.key, 'attitude', e.target.value)} className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-emerald-600" />
                                  <input type="text" placeholder="3. 숙제" value={entry.homework} onChange={(e) => handleBatchFieldChange(stu.key, 'homework', e.target.value)} className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-emerald-600" />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3.5 rounded-xl text-sm shadow-sm sticky bottom-4 z-20">
                          [{selectedBatchClass}] 반 수업 일지 한 번에 저장하기 ({filledBatchStudentCount}명 입력됨)
                        </button>
                      </>
                    )}
                  </div>
                )}
              </form>
            )}

            {showLogInputForm && logEntryMode === 'single' && (
              <form onSubmit={handleSaveDailyLog} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base"><ClipboardList className="w-5 h-5 text-emerald-600" />{editingLogId ? '수업 일지 수정하기' : '개별 학생 수업 일지 작성'}</h2>
                  {editingLogId && <button type="button" onClick={() => { setEditingLogId(null); setLogStudentName(''); setLogProgress(''); setLogAttitude(''); setLogHomework(''); }} className="text-xs text-slate-500 underline">수정 취소</button>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><label className="block text-xs font-bold text-slate-600 mb-1">수업 날짜</label><input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white" /></div>
                  <div><label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님</label><select value={logTeacher} onChange={(e) => setLogTeacher(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold">{STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                  <div><label className="block text-xs font-bold text-slate-600 mb-1">반</label><input type="text" placeholder="예: 월수금3" value={logClassTime} onChange={(e) => setLogClassTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" /></div>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-700">{showAllStudentsInLog ? `전체 학생 (${allRosterStudents.length}명)` : `${logTeacher} 담당 (${myAssignedCount}명)`}</span>
                    <button type="button" onClick={() => setShowAllStudentsInLog(!showAllStudentsInLog)} className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">{showAllStudentsInLog ? `${logTeacher} 담당만` : '전체 학생 보기'}</button>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {grades.map(g => <button key={g} type="button" onClick={() => setLogGrade(g)} className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${logGrade === g ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{g}</button>)}
                  </div>
                  {quickSelectStudentsForLog.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-1">
                      {quickSelectStudentsForLog.map(stu => (
                        <button key={stu.key} type="button" onClick={() => { setLogStudentName(stu.studentName); if (stu.grade && stu.grade !== '미지정') setLogGrade(stu.grade); if (stu.classTime && !logClassTime) setLogClassTime(stu.classTime); }} className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${logStudentName === stu.studentName ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                          {stu.studentName} ({stu.grade})
                        </button>
                      ))}
                    </div>
                  )}
                  <input type="text" required placeholder="학생 이름 입력" value={logStudentName} onChange={(e) => setLogStudentName(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-900" />
                </div>
                <div className="space-y-3">
                  <input type="text" placeholder="1. 진도 상황" value={logProgress} onChange={(e) => setLogProgress(e.target.value)} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm" />
                  <input type="text" placeholder="2. 수업 태도 및 특이사항" value={logAttitude} onChange={(e) => setLogAttitude(e.target.value)} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm" />
                  <input type="text" placeholder="3. 숙제" value={logHomework} onChange={(e) => setLogHomework(e.target.value)} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm">{editingLogId ? '수정 내용 저장하기' : '수업 일지 저장하기'}</button>
              </form>
            )}

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type="text" placeholder="학생명 또는 진도 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <input type="date" value={filterLogDate} onChange={(e) => setFilterLogDate(e.target.value)} className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                    {filterLogDate && <button type="button" onClick={() => setFilterLogDate('')} className="text-xs text-slate-400 hover:text-slate-700 underline">전체날짜</button>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">선생님:</span>
                    {['전체', ...STAFF_LIST].map(t => (
                      <button key={t} type="button" onClick={() => setFilterLogTeacher(t)} className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${filterLogTeacher === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>
                    ))}
                  </div>
                  {groupedDailyLogsByClass.length > 0 && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button type="button" onClick={() => handleSetAllLogClassesCollapsed(true)} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700">반 전체 접기</button>
                      <button type="button" onClick={() => handleSetAllLogClassesCollapsed(false)} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200">반 전체 펼치기</button>
                    </div>
                  )}
                </div>
              </div>

              {groupedDailyLogsByClass.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">표시할 수업 일지가 없습니다.</div>
              ) : (
                <div className="space-y-3">
                  {groupedDailyLogsByClass.map(group => {
                    const isCollapsed = Boolean(collapsedLogClasses[group.className]);
                    return (
                      <div key={`grp_${group.className}`} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                        <button type="button" onClick={() => toggleCollapseLogClass(group.className)} className="w-full px-4 py-3 bg-emerald-50/80 hover:bg-emerald-100/70 flex items-center justify-between gap-2 transition-colors text-left">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-emerald-950">{group.className}</span>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">{group.logs.length}건</span>
                          </div>
                          <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                            {isCollapsed ? <>펼쳐보기 <ChevronDown className="w-4 h-4" /></> : <>접어두기 <ChevronUp className="w-4 h-4" /></>}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="p-2.5 bg-slate-50/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                            {group.logs.map(log => (
                              <div key={log.id} className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between gap-1.5">
                                <div className="flex items-center justify-between gap-1 pb-1 border-b border-slate-100">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="text-[10px] font-bold px-1 py-0.5 rounded bg-slate-800 text-white shrink-0">{log.date ? log.date.slice(5) : ''}</span>
                                    <span className="font-extrabold text-xs text-slate-900 truncate">{log.studentName}</span>
                                    <span className="text-[10px] font-semibold px-1 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{log.grade}</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button type="button" onClick={() => handleEditDailyLog(log)} className="p-0.5 text-slate-400 hover:text-indigo-600" title="수정"><Edit3 className="w-3 h-3" /></button>
                                    <button type="button" onClick={() => handleDeleteDailyLog(log.id)} className="p-0.5 text-slate-400 hover:text-red-500" title="삭제"><Trash2 className="w-3 h-3" /></button>
                                  </div>
                                </div>
                                <div className="space-y-1 text-[11px]">
                                  {log.progress && <div className="flex items-start gap-1"><span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1 rounded shrink-0">진도</span><span className="text-slate-800 break-words leading-snug">{log.progress}</span></div>}
                                  {log.attitude && <div className="flex items-start gap-1"><span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1 rounded shrink-0">태도</span><span className="text-slate-800 break-words leading-snug">{log.attitude}</span></div>}
                                  {log.homework && <div className="flex items-start gap-1"><span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1 rounded shrink-0">숙제</span><span className="text-slate-700 break-words leading-snug">{log.homework}</span></div>}
                                </div>
                              </div>
                            ))}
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

        {/* ================= 5. 월말 보고서 ================= */}
        {activeTab === 'report' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900 text-base">월말 학부모 보고서 ({reportTeacherFilter === '전체' ? '전체 학생' : `${reportTeacherFilter} 담당`})</h2>
                  <p className="text-xs text-slate-500">선생님별로 배정된 학생들의 일일 일지와 사용 중인 교재가 자동으로 합쳐집니다.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-600">대상 월:</label>
                  <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold bg-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
                <div className="relative lg:col-span-4">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" placeholder="학생 이름 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                </div>

                <div className="flex items-center gap-1 overflow-x-auto lg:col-span-5">
                  {['전체', ...STAFF_LIST, '미배정'].map(t => (
                    <button key={t} type="button" onClick={() => setReportTeacherFilter(t)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${reportTeacherFilter === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{t}</button>
                  ))}
                </div>

                <div className="flex items-center gap-1 lg:col-span-3 lg:justify-end">
                  {[
                    { key: '전체', label: `전체 (${baseMonthlyReportList.length})` },
                    { key: '미발송', label: `미발송 (${unsentReportCount})` },
                    { key: '발송완료', label: `발송완료 (${sentReportCount})` }
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setReportSentFilter(item.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                        reportSentFilter === item.key
                          ? item.key === '발송완료'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : item.key === '미발송'
                              ? 'bg-orange-500 text-white border-orange-500'
                              : 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {grades.map(g => (
                  <button key={g} type="button" onClick={() => setGradeFilter(g)} className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${gradeFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>
                ))}
              </div>
            </div>

            {monthlyReportList.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">해당 조건에 맞는 학생 보고서가 없습니다.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {monthlyReportList.map(stu => {
                  const currentText = editedMessages[stu.draftId] !== undefined ? editedMessages[stu.draftId] : stu.defaultMessage;
                  return (
                    <div
                      key={stu.draftId}
                      className={`p-3.5 rounded-2xl border shadow-2xs flex flex-col justify-between gap-2.5 transition-colors ${
                        stu.isSent ? 'bg-emerald-50/35 border-emerald-300' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="font-extrabold text-sm text-slate-900 truncate">{stu.studentName}</span>

                            <label
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer select-none transition-colors shrink-0 ${
                                stu.isSent
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-slate-50 text-slate-600 border-slate-300 hover:border-emerald-500 hover:text-emerald-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={stu.isSent}
                                onChange={() => handleToggleReportSent(stu, currentText)}
                                className="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer"
                              />
                              <span>발송완료</span>
                            </label>

                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{stu.grade}</span>
                            {stu.assignedTeacher && <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{stu.assignedTeacher}</span>}
                            <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${stu.logs.length > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>일지 {stu.logs.length}회</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button type="button" onClick={() => handleSaveMonthlyDraft(stu, currentText)} className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11px] font-bold">{stu.isSaved ? '재저장' : '저장'}</button>
                            <button type="button" onClick={() => { navigator.clipboard.writeText(currentText); showToast(`${stu.studentName} 학부모님 월말 보고서 문자가 복사되었습니다.`); }} className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"><Copy className="w-3 h-3" />복사</button>
                          </div>
                        </div>

                        {stu.logs.length > 0 && (
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1 max-h-24 overflow-y-auto">
                            <div className="text-[10px] font-bold text-slate-500">이번 달 누적 일지 ({stu.logs.length}건)</div>
                            {stu.logs.map(l => (
                              <div key={l.id} className="text-[11px] text-slate-700 leading-snug">
                                <span className="font-bold text-slate-500 mr-1">[{l.date.slice(5)}]</span>
                                {l.progress && <span>{l.progress}</span>}
                                {l.attitude && <span className="text-amber-800"> / {l.attitude}</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">학부모 발송용 문자 (수정 가능)</label>
                        <textarea rows={7} value={currentText} onChange={(e) => setEditedMessages({ ...editedMessages, [stu.draftId]: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-xs leading-relaxed text-slate-800 bg-white focus:outline-none focus:border-emerald-600" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= 6. 학생 등록·배정 탭 ================= */}
        {activeTab === 'assign' && (
          <div className="space-y-5">
            {isDirector && (
              <form onSubmit={handleRegisterNewStudent} className="bg-white p-4 rounded-xl border border-indigo-200 shadow-2xs space-y-3">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><UserPlus className="w-4 h-4 text-indigo-600" />신규 학생 등록</h2>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input type="text" required placeholder="학생 이름 (예: 홍길동)" value={regStudentName} onChange={(e) => setRegStudentName(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                  <select value={regStudentGrade} onChange={(e) => setRegStudentGrade(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                    {grades.filter(g => g !== '전체').map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <select value={regStudentTeacher} onChange={(e) => setRegStudentTeacher(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                    <option value="">담당 선생님 선택</option>
                    {STAFF_LIST.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <input type="text" placeholder="반 (예: 월수금3)" value={regStudentClass} onChange={(e) => setRegStudentClass(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-1"><Plus className="w-4 h-4" />신규 등록</button>
                </div>
              </form>
            )}

            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base flex items-center gap-1.5">
                  <UserCheck className="w-5 h-5 text-indigo-600" />
                  {isDirector ? `담당 선생님 · 반 배정 · 퇴원생 삭제 (${allRosterStudents.length}명)` : `학원 전체 학생 명단 조회 (${allRosterStudents.length}명)`}
                </h2>
                <p className="text-xs text-slate-500">
                  {isDirector ? '학생 이름을 누르면 바로 [학생별 교재] 화면이 열립니다. 담당 선생님과 반을 지정하거나 퇴원생을 삭제할 수 있습니다.' : '학생 이름을 누르면 바로 [학생별 교재] 화면이 열립니다. (담당·반 배정 및 퇴원 처리는 원장님 계정 전용입니다.)'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['전체', ...STAFF_LIST, '미배정'].map(t => {
                  const cnt = t === '전체' ? allRosterStudents.length : t === '미배정' ? allRosterStudents.filter(s => !s.assignedTeacher).length : allRosterStudents.filter(s => s.assignedTeacher === t).length;
                  return (
                    <button key={`assign_tab_${t}`} type="button" onClick={() => setAssignTeacherFilter(t)} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${assignTeacherFilter === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}>
                      {t} ({cnt}명)
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" placeholder="학생 이름으로 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs" />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {grades.map(g => <button key={g} type="button" onClick={() => setGradeFilter(g)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${gradeFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {filteredAssignStudents.map(stu => (
                <div key={`assign_row_${stu.key}`} className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button type="button" onClick={() => handleOpenStudentBooksTab(stu.studentName, stu.grade)} className="font-bold text-slate-900 hover:text-indigo-600 underline decoration-slate-300 underline-offset-4 text-base text-left">
                      {stu.studentName}
                    </button>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">{stu.grade}</span>
                    {stu.school && <span className="text-xs font-medium px-2 py-0.5 rounded bg-purple-50 text-purple-700">{stu.school}</span>}
                    {stu.assignedTeacher ? <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">담당: {stu.assignedTeacher}</span> : <span className="text-xs text-slate-400">미배정</span>}
                    {isDirector ? (
                      <input type="text" key={`cls_${stu.key}_${stu.classTime}`} defaultValue={stu.classTime || ''} placeholder="반 입력 (예: 월수금3)" onBlur={(e) => { if (e.target.value.trim() !== (stu.classTime || '')) handleUpdateStudentClass(stu.studentName, stu.grade, e.target.value); }} className="w-28 px-2 py-1 text-xs font-semibold bg-emerald-50/50 border border-emerald-200 rounded-lg text-emerald-900 placeholder:text-slate-400" />
                    ) : (
                      stu.classTime && <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">{stu.classTime}</span>
                    )}
                  </div>

                  {isDirector && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {STAFF_LIST.map(staff => {
                        const isSelected = stu.assignedTeacher === staff;
                        return (
                          <button key={staff} type="button" onClick={() => handleAssignTeacher(stu.studentName, stu.grade, isSelected ? '' : staff)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${isSelected ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'}`}>
                            {staff}
                          </button>
                        );
                      })}
                      <button type="button" onClick={() => handleWithdrawStudent(stu.studentName, stu.grade)} className="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 flex items-center gap-1">
                        <UserMinus className="w-3.5 h-3.5" />퇴원(삭제)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isDirector && (
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><FileSpreadsheet className="w-4 h-4 text-emerald-600" />엑셀 붙여넣기로 신규 등록 및 담당·반 일괄 배정하기</h3>
                <p className="text-xs text-slate-500 leading-relaxed">엑셀에서 <strong>[학생명 / 학년 / 담당선생님 / 반]</strong> 열을 복사(Ctrl+C)해서 붙여넣으세요.</p>
                <textarea rows={4} placeholder={`손아윤\t중1\t박수민T\t월수금3\n박서안\t초2\t최유민T\t화목3`} value={assignPasteText} onChange={(e) => setAssignPasteText(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg text-xs font-mono bg-slate-50" />
                <button type="button" onClick={handleBulkAssignPaste} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-xs">붙여넣은 명단 일괄 적용하기</button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 대기학생 -> 정식 학생 전환 모달 (원장 전용) */}
      {isDirector && enrollingWaitItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEnrollingWaitItem(null)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                <ArrowRightCircle className="w-5 h-5 text-emerald-600" />
                정식 학생 명단으로 전환
              </h3>
              <button type="button" onClick={() => setEnrollingWaitItem(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs space-y-1">
              <div className="font-extrabold text-sm text-slate-900">
                {enrollingWaitItem.studentName} ({enrollingWaitItem.grade})
                {enrollingWaitItem.school ? ` · ${enrollingWaitItem.school}` : ''}
              </div>
              {enrollingWaitItem.parentPhone && (
                <div className="text-slate-600">연락처: {enrollingWaitItem.parentPhone}</div>
              )}
              <div className="text-purple-800 font-semibold pt-1">
                확인 시 대기 목록에서 사라지고 [학생 등록·배정] 명단으로 바로 이동합니다.
              </div>
            </div>

            <form onSubmit={handleConfirmEnrollStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님 지정 (선택)</label>
                <select
                  value={enrollTeacher}
                  onChange={(e) => setEnrollTeacher(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                >
                  <option value="">미배정 (나중에 지정)</option>
                  {STAFF_LIST.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">반 지정 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 월수금3, 화목4:30"
                  value={enrollClass}
                  onChange={(e) => setEnrollClass(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEnrollingWaitItem(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-xs"
                >
                  정식 등록 확정
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 결석·보강 상세 및 일정 수정 모달 */}
      {selectedMakeup && (() => {
        const draft = getMakeupDraftFields(selectedMakeup);
        return (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedMakeup(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">
                    {selectedMakeup.studentName} <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 ml-1">{selectedMakeup.grade}</span>
                  </h3>
                  <p className="text-xs text-rose-600 font-semibold mt-0.5">
                    결석일: {selectedMakeup.absenceDate || '-'}{selectedMakeup.absenceReason ? ` · 사유: ${selectedMakeup.absenceReason}` : ''}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedMakeup(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">보강 일시</label>
                  <input
                    type="text"
                    placeholder="예: 12/3(목) 4:30"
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
                    {STAFF_LIST.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">보강 내용</label>
                  <textarea
                    rows={3}
                    placeholder="보강 진도나 클리닉 내용을 입력하세요"
                    value={draft.makeupContent}
                    onChange={(e) => handleMakeupFieldChange(selectedMakeup.id, selectedMakeup, 'makeupContent', e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleDeleteMakeup(selectedMakeup.id)}
                  className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold"
                >
                  삭제
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveMakeupSchedule(selectedMakeup)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold"
                  >
                    일정 저장
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompleteMakeup(selectedMakeup)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />보강 완료
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 학생별 교재 상세 모달 */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedStudent(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl max-h-[85vh] overflow-y-auto space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">
                  {selectedStudent.name} <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 ml-1">{selectedStudent.grade}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">교재 진행 상태 및 수납 내역</p>
              </div>
              <button type="button" onClick={() => setSelectedStudent(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedStudentRecords.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">등록된 교재 내역이 없습니다.</div>
            ) : (
              <div className="space-y-2.5">
                {selectedStudentRecords.map(bk => {
                  const isPaid = bk.paymentStatus === 'paid';
                  const isCompleted = bk.studyStatus === 'completed';
                  return (
                    <div key={bk.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className={`font-bold text-sm ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {bk.bookTitle}
                        </div>
                        {isDirector && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            교재비: <strong>{(Number(bk.price) || 0).toLocaleString()}원</strong>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleStudyStatus(bk)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            isCompleted ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {isCompleted ? '완료됨 (진행으로)' : '진행중 (완료로)'}
                        </button>
                        {isDirector && (
                          <button
                            type="button"
                            onClick={() => togglePaymentStatus(bk)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                              isPaid ? 'bg-amber-300 text-amber-950' : 'bg-orange-500 text-white'
                            }`}
                          >
                            {isPaid ? '입금완료' : '입금대기'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 시간표 블록 추가/수정 모달 (원장 전용) */}
      {isDirector && showBlockModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowBlockModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h3 className="font-extrabold text-base text-slate-900">
                {editingBlockId ? '수업 블록 수정' : '새 수업 블록 추가'} ({ttTeacher})
              </h3>
              <button type="button" onClick={() => setShowBlockModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTimetableBlock} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">요일 선택 (복수 선택 가능)</label>
                <div className="grid grid-cols-6 gap-1.5">
                  {WEEKDAYS.map(d => {
                    const active = blockDays.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => {
                          setBlockDays(prev =>
                            prev.includes(d.key) ? prev.filter(k => k !== d.key) : [...prev, d.key]
                          );
                        }}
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

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">시간대</label>
                  <input
                    type="text"
                    placeholder="예: 3:00-4:20"
                    value={blockTimeStr}
                    onChange={(e) => setBlockTimeStr(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">학년·구분 라벨 (선택)</label>
                  <input
                    type="text"
                    placeholder="예: 중1, 초5"
                    value={blockLabel}
                    onChange={(e) => setBlockLabel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">블록 색상</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {BLOCK_COLORS.map(c => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setBlockColor(c.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                        blockColor === c.key ? 'border-slate-900 ring-2 ring-slate-900/20 bg-slate-50' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full ${c.dot}`} />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">수강 학생 명단</label>
                <textarea
                  rows={3}
                  placeholder="예: 손아윤, 박세은, 박은비"
                  value={blockStudentsText}
                  onChange={(e) => setBlockStudentsText(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                {editingBlockId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteTimetableBlock(editingBlockId)}
                    className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold"
                  >
                    블록 삭제
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBlockModal(false)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold"
                  >
                    저장하기
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 비밀번호 변경 모달 (원장 전용) */}
      {isDirector && showPinModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowPinModal(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                접속 비밀번호 변경
              </h3>
              <button type="button" onClick={() => setShowPinModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePins} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">새 원장 비밀번호 (현재: {pins.directorPin})</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="변경할 원장 PIN 입력"
                  value={newDirectorPin}
                  onChange={(e) => setNewDirectorPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">새 선생님 공통 비밀번호 (현재: {pins.teacherPin})</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="변경할 선생님 PIN 입력"
                  value={newTeacherPin}
                  onChange={(e) => setNewTeacherPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold"
                >
                  비밀번호 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
