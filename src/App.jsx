import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, 
  onSnapshot, writeBatch 
} from 'firebase/firestore';
import { 
  BookOpen, CheckCircle2, Clock, Copy, Plus, Search, 
  Users, FileSpreadsheet, Trash2, X, Check, RefreshCw, CheckSquare,
  ChevronDown, ChevronUp, Lock, LogOut, ClipboardList, FileText,
  KeyRound, Edit3, Calendar, UserCheck, UserPlus, UserMinus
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
const SETTINGS_DOC = doc(db, 'academy_settings', 'auth_v1');

const STAFF_LIST = ['원장', '박수민T', '최유민T', '임옥선T', '문세영T'];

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
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getCurrentMonthStr = () => getTodayStr().slice(0, 7);

export default function App() {
  // 인증 및 권한 상태
  const [currentUser, setCurrentUser] = useState(() => sessionStorage.getItem('academy_user') || '');
  const [selectedLoginUser, setSelectedLoginUser] = useState('원장');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [pins, setPins] = useState({ directorPin: '0000', teacherPin: '1111' });
  const [showPinModal, setShowPinModal] = useState(false);
  const [newDirectorPin, setNewDirectorPin] = useState('');
  const [newTeacherPin, setNewTeacherPin] = useState('');

  const isDirector = currentUser === '원장';

  // 데이터 상태
  const [records, setRecords] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [monthlyDrafts, setMonthlyDrafts] = useState({});
  const [studentTeachers, setStudentTeachers] = useState({});
  const [loading, setLoading] = useState(true);

  // 탭 및 공통 UI 상태
  const [activeTab, setActiveTab] = useState('logs');
  const [gradeFilter, setGradeFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [showPaidSection, setShowPaidSection] = useState(true);

  // 교재 등록 상태
  const [newStudentName, setNewStudentName] = useState('');
  const [newGrade, setNewGrade] = useState('초5');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [pasteText, setPasteText] = useState('');

  // 신규 학생 등록 상태 (담당 학생 배정 탭)
  const [regStudentName, setRegStudentName] = useState('');
  const [regStudentGrade, setRegStudentGrade] = useState('초5');
  const [regStudentTeacher, setRegStudentTeacher] = useState('');

  // 일일 수업일지 입력 상태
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

  // 일일 일지 조회 필터
  const [filterLogDate, setFilterLogDate] = useState('');
  const [filterLogTeacher, setFilterLogTeacher] = useState('전체');

  // 월말 보고서 상태
  const [reportMonth, setReportMonth] = useState(getCurrentMonthStr());
  const [reportTeacherFilter, setReportTeacherFilter] = useState('전체');
  const [editedMessages, setEditedMessages] = useState({});

  // 담당 학생 배정 탭 상태
  const [assignTeacherFilter, setAssignTeacherFilter] = useState('전체');
  const [assignPasteText, setAssignPasteText] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  // 비밀번호 설정 구독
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

  // 로그인한 사용자에 따라 기본 탭 및 필터 동기화
  useEffect(() => {
    if (currentUser) {
      setLogTeacher(currentUser);
      setRegStudentTeacher(currentUser === '원장' ? '' : currentUser);
      if (currentUser === '원장') {
        setActiveTab('dashboard');
        setFilterLogTeacher('전체');
        setReportTeacherFilter('전체');
        setShowAllStudentsInLog(false);
      } else {
        setActiveTab('logs');
        setFilterLogTeacher(currentUser);
        setReportTeacherFilter(currentUser);
        setShowAllStudentsInLog(false);
      }
    }
  }, [currentUser]);

  // Firestore 데이터 구독
  useEffect(() => {
    const unsubBooks = onSnapshot(collection(db, COLLECTION_NAME), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      list.sort((a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
      setRecords(list);
      const validSet = new Set(list.map(item => item.id));
      setSelectedIds(prev => prev.filter(id => validSet.has(id)));
      setLoading(false);
    }, (error) => {
      console.error("Firebase 연결 오류:", error);
      setLoading(false);
    });

    const unsubLogs = onSnapshot(collection(db, LOGS_COLLECTION), (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
      setDailyLogs(list);
    }, () => {});

    const unsubReports = onSnapshot(collection(db, REPORTS_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => {
        map[docSnap.id] = docSnap.data();
      });
      setMonthlyDrafts(map);
    }, () => {});

    const unsubAssign = onSnapshot(collection(db, STUDENT_TEACHER_COLLECTION), (snapshot) => {
      const map = {};
      snapshot.forEach((docSnap) => {
        map[docSnap.id] = docSnap.data();
      });
      setStudentTeachers(map);
    }, () => {});

    return () => {
      unsubBooks();
      unsubLogs();
      unsubReports();
      unsubAssign();
    };
  }, []);

  // 로그인 처리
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
    const updatedDirector = newDirectorPin.trim() || pins.directorPin;
    const updatedTeacher = newTeacherPin.trim() || pins.teacherPin;
    await setDoc(SETTINGS_DOC, {
      directorPin: updatedDirector,
      teacherPin: updatedTeacher
    }, { merge: true });
    setShowPinModal(false);
    setNewDirectorPin('');
    setNewTeacherPin('');
    showToast('비밀번호가 변경되었습니다.');
  };

  // --- 신규 학생 등록 & 퇴원생 삭제 로직 ---
  const handleRegisterNewStudent = async (e) => {
    e.preventDefault();
    const cleanName = regStudentName.trim();
    if (!cleanName) return;

    const docId = `${cleanName}_${regStudentGrade}`;
    const alreadyExists = allRosterStudents.some(s => s.key === docId);
    if (alreadyExists) {
      alert(`${cleanName}(${regStudentGrade}) 학생은 이미 명단에 등록되어 있습니다.`);
      return;
    }

    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName: cleanName,
      grade: regStudentGrade,
      teacher: regStudentTeacher || '',
      updatedAt: Date.now()
    });

    setRegStudentName('');
    showToast(
      regStudentTeacher
        ? `신규 학생 ${cleanName}(${regStudentGrade}) → ${regStudentTeacher} 담당으로 등록되었습니다.`
        : `신규 학생 ${cleanName}(${regStudentGrade})이 명단에 등록되었습니다.`
    );
  };

  const handleWithdrawStudent = async (studentName, grade) => {
    if (!window.confirm(
      `[${studentName} (${grade})] 학생을 퇴원 처리(명단에서 삭제)하시겠습니까?\n\n` +
      `• 전체 학생 명단, 일지, 월말 보고서에서 모두 삭제됩니다.\n` +
      `• 삭제 후에는 복구할 수 없습니다.`
    )) return;

    try {
      const batch = writeBatch(db);
      const assignDocId = `${studentName}_${grade}`;
      batch.delete(doc(db, STUDENT_TEACHER_COLLECTION, assignDocId));

      records
        .filter(r => r.studentName === studentName && r.grade === grade)
        .forEach(r => batch.delete(doc(db, COLLECTION_NAME, r.id)));

      dailyLogs
        .filter(l => l.studentName === studentName && l.grade === grade)
        .forEach(l => batch.delete(doc(db, LOGS_COLLECTION, l.id)));

      Object.keys(monthlyDrafts)
        .filter(id => id.endsWith(`_${studentName}_${grade}`))
        .forEach(id => batch.delete(doc(db, REPORTS_COLLECTION, id)));

      await batch.commit();
      showToast(`${studentName}(${grade}) 학생이 퇴원(삭제) 처리되었습니다.`);
    } catch (err) {
      alert('퇴원 처리 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  // --- 담당 학생 배정 로직 ---
  const handleAssignTeacher = async (studentName, grade, teacherName) => {
    const docId = `${studentName}_${grade}`;
    await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
      studentName,
      grade,
      teacher: teacherName || '',
      updatedAt: Date.now()
    });
    if (!teacherName) {
      showToast(`${studentName}(${grade}) 학생의 담당 배정이 해제되었습니다.`);
    } else {
      showToast(`${studentName}(${grade}) → ${teacherName} 담당으로 배정되었습니다.`);
    }
  };

  const handleBulkAssignPaste = async () => {
    if (!assignPasteText.trim()) return;
    const batch = writeBatch(db);
    const lines = assignPasteText.trim().split('\n');
    let count = 0;

    lines.forEach((line) => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length < 2) return;
      const studentName = cols[0];
      if (!studentName || studentName === '학생명' || studentName === '이름') return;

      let grade = '미지정';
      let teacherRaw = '';

      if (cols.length >= 3 && /^(초|중|고)\d/.test(cols[1])) {
        grade = cols[1];
        teacherRaw = cols[2];
      } else {
        const matched = allRosterStudents.find(s => s.studentName === studentName);
        if (matched) grade = matched.grade;
        teacherRaw = cols[1];
      }

      const matchedStaff = STAFF_LIST.find(
        st => st === teacherRaw || st.replace('T', '') === teacherRaw.replace('T', '')
      );

      if (matchedStaff) {
        const docId = `${studentName}_${grade}`;
        batch.set(doc(db, STUDENT_TEACHER_COLLECTION, docId), {
          studentName,
          grade,
          teacher: matchedStaff,
          updatedAt: Date.now()
        });
        count++;
      }
    });

    if (count > 0) {
      await batch.commit();
      setAssignPasteText('');
      showToast(`총 ${count}명의 담당 선생님이 일괄 배정되었습니다.`);
    } else {
      alert('인식된 데이터가 없습니다. 엑셀에서 [학생명 / 학년 / 담당선생님] 열을 복사해 붙여넣어 주세요.\n(선생님 이름: 원장, 박수민T, 최유민T, 임옥선T, 문세영T)');
    }
  };

  // --- 교재 관리 로직 (원장 전용) ---
  const handleSeedInitialData = async () => {
    if (!window.confirm('초기 79명 학생 및 교재 명단을 불러오시겠습니까?')) return;
    try {
      const batch = writeBatch(db);
      const lines = INITIAL_RAW_DATA.trim().split('\n');
      
      lines.forEach((line, idx) => {
        const cols = line.split('\t').map(c => c.trim());
        const studentName = cols[0];
        const grade = cols[1] || '미지정';
        const books = cols.slice(2).filter(b => b && b.length > 0).map(b => b.replace(/,$/, ''));

        if (!studentName) return;

        if (books.length === 0) {
          const docId = `init_${idx}_empty`;
          batch.set(doc(db, COLLECTION_NAME, docId), {
            studentName,
            grade,
            bookTitle: '',
            price: 0,
            paymentStatus: 'none',
            studyStatus: 'none',
            createdAt: Date.now() + idx
          });
        } else {
          books.forEach((bookTitle, bIdx) => {
            const docId = `init_${idx}_${bIdx}`;
            batch.set(doc(db, COLLECTION_NAME, docId), {
              studentName,
              grade,
              bookTitle,
              price: 15000,
              paymentStatus: 'pending',
              studyStatus: 'using',
              createdAt: Date.now() + idx * 10 + bIdx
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
    if (item.paymentStatus === 'none') return;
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
    const num = parseInt(newPriceVal.replace(/[^0-9]/g, ''), 10) || 0;
    await updateDoc(doc(db, COLLECTION_NAME, id), { price: num });
  };

  const handleBulkPaid = async () => {
    const validIds = selectedIds.filter(id => records.some(r => r.id === id));
    if (validIds.length === 0) {
      setSelectedIds([]);
      return;
    }
    try {
      await Promise.all(
        validIds.map((id) => updateDoc(doc(db, COLLECTION_NAME, id), { paymentStatus: 'paid' }))
      );
      setSelectedIds([]);
      showToast(`${validIds.length}건 일괄 입금완료 처리되었습니다.`);
    } catch (err) {
      alert('일괄 입금완료 처리 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const handleBulkDelete = async () => {
    const validIds = selectedIds.filter(id => records.some(r => r.id === id));
    if (validIds.length === 0) {
      setSelectedIds([]);
      return;
    }
    if (!window.confirm(`선택한 ${validIds.length}건의 교재 내역을 정말 삭제하시겠습니까?\n(삭제 후에는 복구할 수 없습니다.)`)) return;
    try {
      await Promise.all(
        validIds.map((id) => deleteDoc(doc(db, COLLECTION_NAME, id)))
      );
      setSelectedIds([]);
      showToast(`${validIds.length}건이 일괄 삭제되었습니다.`);
    } catch (err) {
      alert('일괄 삭제 중 오류가 발생했습니다.\n' + err.message);
    }
  };

  const copyBillingMessage = (item) => {
    const priceText = item.price ? `${item.price.toLocaleString()}원` : '교재비';
    const msg = `[이화수풀림수학학원] 안녕하세요, ${item.studentName} 학생 학부모님.\n새 교재 <${item.bookTitle}>가 배정되어 안내드립니다.\n■ 교재비: ${priceText}\n확인 후 입금 부탁드립니다. 감사합니다.`;
    navigator.clipboard.writeText(msg);
    showToast(`${item.studentName} 학부모님 청구 문자가 복사되었습니다.`);
  };

  const makeDuplicateKey = (name, grade, book) => {
    const cleanName = (name || '').replace(/\s+/g, '');
    const cleanGrade = (grade || '').replace(/\s+/g, '');
    const cleanBook = (book || '').replace(/\s+/g, '').toLowerCase();
    return `${cleanName}|${cleanGrade}|${cleanBook}`;
  };

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newBookTitle.trim()) return;

    const targetKey = makeDuplicateKey(newStudentName, newGrade, newBookTitle);
    const isDuplicate = records.some(
      r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using' &&
           makeDuplicateKey(r.studentName, r.grade, r.bookTitle) === targetKey
    );

    if (isDuplicate) {
      if (!window.confirm(`${newStudentName.trim()}(${newGrade}) 학생에게 <${newBookTitle.trim()}> 교재가 이미 사용 중으로 등록되어 있습니다.\n그래도 추가로 등록하시겠습니까?`)) {
        return;
      }
    }

    const newId = `rec_${Date.now()}`;
    await setDoc(doc(db, COLLECTION_NAME, newId), {
      studentName: newStudentName.trim(),
      grade: newGrade,
      bookTitle: newBookTitle.trim(),
      price: parseInt(newPrice, 10) || 15000,
      paymentStatus: 'pending',
      studyStatus: 'using',
      createdAt: Date.now()
    });
    setNewBookTitle('');
    showToast('새 교재가 주황색(입금대기)으로 등록되었습니다.');
    setActiveTab('dashboard');
  };

  const handlePasteImport = async () => {
    if (!pasteText.trim()) return;

    const existingKeys = new Set(
      records
        .filter(r => r.bookTitle && r.paymentStatus !== 'none' && r.studyStatus === 'using')
        .map(r => makeDuplicateKey(r.studentName, r.grade, r.bookTitle))
    );

    const batch = writeBatch(db);
    const lines = pasteText.trim().split('\n');
    let addedCount = 0;
    let skippedCount = 0;

    lines.forEach((line, idx) => {
      const cols = line.split('\t').map(c => c.trim());
      if (cols.length < 2) return;
      const studentName = cols[0];
      if (!studentName || studentName === '학생명' || studentName === '이름') return;

      const isGradeCol = /^(초|중|고)\d/.test(cols[1]);
      const grade = isGradeCol ? cols[1] : '미지정';
      const restCols = isGradeCol ? cols.slice(2) : cols.slice(1);

      let i = 0;
      let bIdx = 0;
      while (i < restCols.length) {
        const currentCell = restCols[i];
        if (!currentCell) {
          i++;
          continue;
        }

        const bookTitle = currentCell.replace(/,$/, '');
        let parsedPrice = 15000;

        if (i + 1 < restCols.length) {
          const nextCell = restCols[i + 1];
          const digitsOnly = nextCell.replace(/[,원\s]/g, '');
          if (digitsOnly.length > 0 && /^\d+$/.test(digitsOnly)) {
            parsedPrice = parseInt(digitsOnly, 10);
            i += 2;
          } else {
            i += 1;
          }
        } else {
          i += 1;
        }

        const dupKey = makeDuplicateKey(studentName, grade, bookTitle);
        if (existingKeys.has(dupKey)) {
          skippedCount++;
          bIdx++;
          continue;
        }

        existingKeys.add(dupKey);

        const docId = `paste_${Date.now()}_${idx}_${bIdx}`;
        batch.set(doc(db, COLLECTION_NAME, docId), {
          studentName,
          grade,
          bookTitle,
          price: parsedPrice,
          paymentStatus: 'pending',
          studyStatus: 'using',
          createdAt: Date.now() + addedCount
        });
        addedCount++;
        bIdx++;
      }
    });

    if (addedCount > 0) {
      await batch.commit();
      setPasteText('');
      if (skippedCount > 0) {
        showToast(`새 교재 ${addedCount}건 등록 완료! (기존 중복 ${skippedCount}건 자동 제외)`);
      } else {
        showToast(`총 ${addedCount}건의 교재 내역이 가격과 함께 일괄 등록되었습니다.`);
      }
      setActiveTab('dashboard');
    } else if (skippedCount > 0) {
      setPasteText('');
      showToast(`붙여넣은 ${skippedCount}건이 모두 이미 등록된 교재여서 중복 등록을 건너뛰었습니다.`);
    } else {
      alert('인식된 교재 데이터가 없습니다. 엑셀에서 [학생명 / 학년 / 교재명 / 가격] 열을 복사해 붙여넣어 주세요.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('이 내역을 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, COLLECTION_NAME, id));
    setSelectedIds(prev => prev.filter(item => item !== id));
    showToast('삭제되었습니다.');
  };

  // --- 일일 수업일지 저장/수정/삭제 ---
  const handleSaveDailyLog = async (e) => {
    e.preventDefault();
    if (!logStudentName.trim()) {
      alert('학생 이름을 입력하거나 명단에서 선택해 주세요.');
      return;
    }
    if (!logProgress.trim() && !logAttitude.trim() && !logHomework.trim()) {
      alert('진도 상황, 수업 태도 및 특이사항, 숙제 중 최소 한 칸은 입력해 주세요.');
      return;
    }

    const resolvedGrade = logGrade === '전체' ? '미지정' : logGrade;

    const payload = {
      date: logDate,
      teacher: logTeacher,
      classTime: logClassTime.trim(),
      grade: resolvedGrade,
      studentName: logStudentName.trim(),
      progress: logProgress.trim(),
      attitude: logAttitude.trim(),
      homework: logHomework.trim(),
      updatedAt: Date.now()
    };

    if (editingLogId) {
      await updateDoc(doc(db, LOGS_COLLECTION, editingLogId), payload);
      setEditingLogId(null);
      showToast(`${logStudentName.trim()} 학생 일지가 수정되었습니다.`);
    } else {
      const newId = `log_${Date.now()}`;
      await setDoc(doc(db, LOGS_COLLECTION, newId), {
        ...payload,
        createdAt: Date.now()
      });

      const assignKey = `${logStudentName.trim()}_${resolvedGrade}`;
      if (!studentTeachers[assignKey]?.teacher && resolvedGrade !== '미지정') {
        await setDoc(doc(db, STUDENT_TEACHER_COLLECTION, assignKey), {
          studentName: logStudentName.trim(),
          grade: resolvedGrade,
          teacher: logTeacher,
          updatedAt: Date.now()
        });
      }

      showToast(`${logStudentName.trim()} 학생 일일 일지가 저장되었습니다.`);
    }

    setLogStudentName('');
    setLogProgress('');
    setLogAttitude('');
    setLogHomework('');
  };

  const handleEditDailyLog = (log) => {
    setEditingLogId(log.id);
    setLogDate(log.date || getTodayStr());
    setLogTeacher(log.teacher || currentUser);
    setLogClassTime(log.classTime || '');
    setLogGrade(log.grade || '초5');
    setLogStudentName(log.studentName || '');
    setLogProgress(log.progress || '');
    setLogAttitude(log.attitude || '');
    setLogHomework(log.homework || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteDailyLog = async (id) => {
    if (!window.confirm('이 수업 일지를 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, LOGS_COLLECTION, id));
    if (editingLogId === id) setEditingLogId(null);
    showToast('수업 일지가 삭제되었습니다.');
  };

  // --- 데이터 계산 및 필터링 ---
  const textbookRecords = useMemo(() => {
    return records.filter(r => r.bookTitle && r.paymentStatus !== 'none');
  }, [records]);

  const filteredRecords = useMemo(() => {
    return textbookRecords.filter(r => {
      if (gradeFilter !== '전체' && r.grade !== gradeFilter) return false;
      if (statusFilter === '대기' && r.paymentStatus !== 'pending') return false;
      if (statusFilter === '완료' && r.paymentStatus !== 'paid') return false;
      if (searchQuery && !r.studentName.includes(searchQuery) && !r.bookTitle.includes(searchQuery)) return false;
      return true;
    });
  }, [textbookRecords, gradeFilter, statusFilter, searchQuery]);

  const pendingList = useMemo(() => filteredRecords.filter(r => r.paymentStatus === 'pending'), [filteredRecords]);
  const paidList = useMemo(() => filteredRecords.filter(r => r.paymentStatus === 'paid'), [filteredRecords]);

  const handleToggleGradeSelect = (targetGrade) => {
    const pendingTargetIds = textbookRecords
      .filter(r => r.paymentStatus === 'pending' && (targetGrade === '전체' || r.grade === targetGrade))
      .map(r => r.id);

    const targetIds = pendingTargetIds.length > 0
      ? pendingTargetIds
      : textbookRecords.filter(r => targetGrade === '전체' || r.grade === targetGrade).map(r => r.id);

    if (targetIds.length === 0) {
      showToast(`${targetGrade} 학년에 등록된 교재가 없습니다.`);
      return;
    }

    const isAllSelected = targetIds.every(id => selectedIds.includes(id));

    if (isAllSelected) {
      setSelectedIds(selectedIds.filter(id => !targetIds.includes(id)));
      showToast(`${targetGrade} 학년 선택이 해제되었습니다.`);
    } else {
      const merged = Array.from(new Set([...selectedIds, ...targetIds]));
      setSelectedIds(merged);
      setGradeFilter(targetGrade);
      showToast(`${targetGrade} 학년 ${targetIds.length}건이 선택되었습니다.`);
    }
  };

  // 전체 학생 명단 (교재 DB + 일지 DB + 배정 DB 통합)
  const allRosterStudents = useMemo(() => {
    const map = new Map();
    records.forEach(r => {
      const key = `${r.studentName}_${r.grade}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          studentName: r.studentName,
          grade: r.grade,
          items: [],
          assignedTeacher: studentTeachers[key]?.teacher || ''
        });
      }
      if (r.bookTitle && r.paymentStatus !== 'none') {
        map.get(key).items.push(r);
      }
    });
    dailyLogs.forEach(l => {
      const key = `${l.studentName}_${l.grade}`;
      if (!map.has(key) && l.studentName) {
        map.set(key, {
          key,
          studentName: l.studentName,
          grade: l.grade || '미지정',
          items: [],
          assignedTeacher: studentTeachers[key]?.teacher || ''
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
          assignedTeacher: st.teacher || ''
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName)
    );
  }, [records, dailyLogs, studentTeachers]);

  const uniqueStudents = useMemo(() => {
    return allRosterStudents.filter(s => 
      (gradeFilter === '전체' || s.grade === gradeFilter) &&
      (!searchQuery || s.studentName.includes(searchQuery))
    );
  }, [allRosterStudents, gradeFilter, searchQuery]);

  const quickSelectStudentsForLog = useMemo(() => {
    const baseList = showAllStudentsInLog
      ? allRosterStudents
      : allRosterStudents.filter(s => s.assignedTeacher === logTeacher);

    if (logGrade === '전체') return baseList;
    return baseList.filter(s => s.grade === logGrade);
  }, [allRosterStudents, showAllStudentsInLog, logTeacher, logGrade]);

  const myAssignedCount = useMemo(() => {
    return allRosterStudents.filter(s => s.assignedTeacher === logTeacher).length;
  }, [allRosterStudents, logTeacher]);

  const recentClasses = useMemo(() => {
    const set = new Set();
    dailyLogs.forEach(l => {
      if (l.classTime) set.add(l.classTime);
    });
    return Array.from(set).slice(0, 8);
  }, [dailyLogs]);

  const filteredDailyLogs = useMemo(() => {
    return dailyLogs.filter(l => {
      if (filterLogDate && l.date !== filterLogDate) return false;
      if (filterLogTeacher !== '전체' && l.teacher !== filterLogTeacher) return false;
      if (gradeFilter !== '전체' && l.grade !== gradeFilter) return false;
      if (searchQuery && !(l.studentName || '').includes(searchQuery) && !(l.progress || '').includes(searchQuery)) return false;
      return true;
    });
  }, [dailyLogs, filterLogDate, filterLogTeacher, gradeFilter, searchQuery]);

  const monthlyReportList = useMemo(() => {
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
          if (reportTeacherFilter === '미배정') {
            return !stu.assignedTeacher;
          }
          return stu.assignedTeacher === reportTeacherFilter || stuLogs.some(l => l.teacher === reportTeacherFilter);
        }
        return true;
      })
      .map(stu => {
        const stuLogs = logsByStudent.get(stu.key) || [];
        const usingBooks = stu.items.filter(i => i.studyStatus === 'using').map(i => i.bookTitle);
        const completedBooks = stu.items.filter(i => i.studyStatus === 'completed').map(i => i.bookTitle);
        const teachers = Array.from(new Set(stuLogs.map(l => l.teacher).filter(Boolean)));
        const monthNum = parseInt(reportMonth.split('-')[1], 10);

        const draftId = `${reportMonth}_${stu.studentName}_${stu.grade}`;
        const savedDraft = monthlyDrafts[draftId];

        const progressLines = stuLogs
          .filter(l => l.progress)
          .map(l => `• ${l.date.slice(5).replace('-', '/')}: ${l.progress}`)
          .join('\n');

        const attitudeLines = stuLogs
          .filter(l => l.attitude)
          .map(l => `• ${l.date.slice(5).replace('-', '/')}: ${l.attitude}`)
          .join('\n');

        const autoMessage = `[이화수풀림수학학원 ${monthNum}월 학습 안내]
안녕하세요, ${stu.studentName} 학생 학부모님. ${monthNum}월 한 달간 학습 현황을 안내해 드립니다.

■ 사용 교재
• 진행 중: ${usingBooks.length > 0 ? usingBooks.join(', ') : '교재 확인 중'}
${completedBooks.length > 0 ? `• 학습 완료: ${completedBooks.join(', ')}\n` : ''}
■ ${monthNum}월 수업 진도
${progressLines || '• 수업 진도 기록을 입력해 주세요.'}

■ 수업 태도 및 특이사항
${attitudeLines || '• 성실하게 수업에 참여하고 있습니다.'}

궁금하신 점은 언제든 편하게 연락 주세요. 감사합니다.`;

        return {
          ...stu,
          draftId,
          logs: stuLogs,
          usingBooks,
          completedBooks,
          teachers,
          defaultMessage: savedDraft?.message || autoMessage,
          isSaved: Boolean(savedDraft?.message)
        };
      })
      .sort((a, b) => (b.logs.length > 0 ? 1 : 0) - (a.logs.length > 0 ? 1 : 0) || a.grade.localeCompare(b.grade) || a.studentName.localeCompare(b.studentName));
  }, [allRosterStudents, dailyLogs, reportMonth, gradeFilter, searchQuery, reportTeacherFilter, monthlyDrafts]);

  const filteredAssignStudents = useMemo(() => {
    return allRosterStudents.filter(stu => {
      if (gradeFilter !== '전체' && stu.grade !== gradeFilter) return false;
      if (searchQuery && !stu.studentName.includes(searchQuery)) return false;
      if (assignTeacherFilter === '미배정') return !stu.assignedTeacher;
      if (assignTeacherFilter !== '전체' && stu.assignedTeacher !== assignTeacherFilter) return false;
      return true;
    });
  }, [allRosterStudents, gradeFilter, searchQuery, assignTeacherFilter]);

  const handleSaveMonthlyDraft = async (item, text) => {
    await setDoc(doc(db, REPORTS_COLLECTION, item.draftId), {
      month: reportMonth,
      studentName: item.studentName,
      grade: item.grade,
      message: text,
      updatedBy: currentUser,
      updatedAt: Date.now()
    });
    showToast(`${item.studentName} 학생 ${reportMonth.split('-')[1]}월 보고서가 저장되었습니다.`);
  };

  const pendingCount = textbookRecords.filter(r => r.paymentStatus === 'pending').length;
  const paidCount = textbookRecords.filter(r => r.paymentStatus === 'paid').length;
  const grades = ['전체', '초2', '초3', '초4', '초5', '초6', '중1', '중2'];

  // --- 로그인 화면 ---
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-lg border border-slate-200">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="bg-indigo-600 text-white p-3 rounded-2xl mb-3 shadow-sm">
              <Lock className="w-6 h-6" />
            </div>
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
                    onClick={() => {
                      setSelectedLoginUser(staff);
                      setLoginError('');
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedLoginUser === staff
                        ? staff === '원장'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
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
              {loginError && (
                <p className="text-xs text-red-600 font-semibold mt-1.5 text-center">{loginError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl text-sm shadow-sm"
            >
              {selectedLoginUser}으로 접속하기
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-5">
            교재 수납 관리는 원장 계정 접속 시에만 표시됩니다.
          </p>
        </div>
      </div>
    );
  }

  const renderRecordCard = (item) => {
    const isPaid = item.paymentStatus === 'paid';
    return (
      <div
        key={item.id}
        className={`bg-white rounded-xl border p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isPaid ? 'border-amber-300 bg-amber-50/30' : 'border-orange-200 bg-orange-50/20'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <input
            type="checkbox"
            checked={selectedIds.includes(item.id)}
            onChange={(e) => {
              if (e.target.checked) setSelectedIds([...selectedIds, item.id]);
              else setSelectedIds(selectedIds.filter(id => id !== item.id));
            }}
            className="mt-1 sm:mt-0 w-4 h-4 rounded border-slate-300 text-indigo-600"
          />
          <div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedStudent({ name: item.studentName, grade: item.grade })}
                className="font-bold text-slate-900 hover:text-indigo-600 underline decoration-slate-300 underline-offset-4 text-base"
              >
                {item.studentName}
              </button>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {item.grade}
              </span>
              {item.studyStatus === 'completed' && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                  학습완료
                </span>
              )}
            </div>
            <div className="text-sm font-medium text-slate-700 mt-1">
              {item.bookTitle}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pl-7 sm:pl-0">
          <div className="relative w-24">
            <input
              type="text"
              key={`${item.id}_${item.price}`}
              defaultValue={item.price ? item.price.toLocaleString() : '15,000'}
              onBlur={(e) => handlePriceChange(item.id, e.target.value)}
              className="w-full text-right pr-5 pl-2 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            />
            <span className="text-[11px] text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2">원</span>
          </div>

          <button
            onClick={() => copyBillingMessage(item)}
            title="청구 안내 문자 복사"
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            onClick={() => togglePaymentStatus(item)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs min-w-[96px] justify-center ${
              isPaid
                ? 'bg-amber-300 text-amber-950 hover:bg-amber-400 border border-amber-400'
                : 'bg-orange-500 text-white hover:bg-orange-600'
            }`}
          >
            {isPaid ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                입금완료
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                입금대기
              </>
            )}
          </button>

          <button
            onClick={() => handleDelete(item.id)}
            className="p-1.5 text-slate-400 hover:text-red-500"
          >
            <Trash2 className="w-4 h-4" />
          </button>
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

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-full shadow-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          {toastMsg}
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900 leading-tight">
                {isDirector ? '이화수풀림수학학원 통합 관리' : '이화수풀림수학학원 수업일지'}
              </h1>
              <p className="text-xs text-slate-500">
                접속자: <strong className="text-indigo-600">{currentUser}</strong> · 실시간 동기화
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isDirector && records.length === 0 && (
              <button
                onClick={handleSeedInitialData}
                className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-indigo-200"
              >
                <FileSpreadsheet className="w-4 h-4" />
                초기 명단(79명) 불러오기
              </button>
            )}

            {isDirector && (
              <button
                onClick={() => setShowPinModal(true)}
                className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
                title="비밀번호 변경"
              >
                <KeyRound className="w-3.5 h-3.5" />
                비밀번호
              </button>
            )}

            <button
              onClick={handleLogout}
              className="bg-slate-100 text-slate-600 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              나가기
            </button>
          </div>
        </div>

        {/* 상단 탭 바 */}
        <div className="max-w-5xl mx-auto px-4 flex border-t border-slate-100 overflow-x-auto">
          {isDirector && (
            <>
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
                }`}
              >
                <Clock className="w-4 h-4" />
                교재 수납 ({textbookRecords.length})
              </button>
              <button
                onClick={() => setActiveTab('students')}
                className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'students' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
                }`}
              >
                <Users className="w-4 h-4" />
                학생별 교재 ({uniqueStudents.length})
              </button>
              <button
                onClick={() => setActiveTab('add')}
                className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'add' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
                }`}
              >
                <Plus className="w-4 h-4" />
                교재등록
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'logs' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            일일 수업일지 ({dailyLogs.length})
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'report' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'
            }`}
          >
            <FileText className="w-4 h-4" />
            월말 보고서
          </button>

          <button
            onClick={() => setActiveTab('assign')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'assign' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            학생 등록·배정 ({allRosterStudents.length})
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5">
        {/* ================= 1. 교재 수납 현황 (원장 전용) ================= */}
        {isDirector && activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <button
                onClick={() => setStatusFilter(statusFilter === '대기' ? '전체' : '대기')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  statusFilter === '대기' 
                    ? 'bg-orange-500 text-white border-orange-600 shadow-md' 
                    : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'
                }`}
              >
                <div className="text-xs font-semibold opacity-90 mb-1">주황색 · 입금요청 / 대기</div>
                <div className="text-2xl font-extrabold">{pendingCount}건</div>
              </button>

              <button
                onClick={() => setStatusFilter(statusFilter === '완료' ? '전체' : '완료')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  statusFilter === '완료' 
                    ? 'bg-amber-400 text-slate-900 border-amber-500 shadow-md' 
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <div className="text-xs font-semibold opacity-90 mb-1">노란색 · 입금완료</div>
                <div className="text-2xl font-extrabold">{paidCount}건</div>
              </button>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 mb-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="학생 이름 또는 교재명 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">보기:</span>
                {grades.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGradeFilter(g)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                      gradeFilter === g
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold text-indigo-600 mr-1 whitespace-nowrap flex items-center gap-1">
                  <CheckSquare className="w-3.5 h-3.5" />
                  미납 일괄체크:
                </span>
                {grades.map((g) => {
                  const gradePendingItems = textbookRecords.filter(
                    r => r.paymentStatus === 'pending' && (g === '전체' || r.grade === g)
                  );
                  const count = gradePendingItems.length;
                  const isChecked = count > 0 && gradePendingItems.every(r => selectedIds.includes(r.id));
                  return (
                    <button
                      key={`bulk_${g}`}
                      onClick={() => handleToggleGradeSelect(g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                        isChecked
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-indigo-50/70 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                      }`}
                    >
                      {isChecked ? `✓ ${g}(${count})` : `${g}(${count})`}
                    </button>
                  );
                })}
                {selectedIds.length > 0 && (
                  <button
                    onClick={() => setSelectedIds([])}
                    className="ml-auto px-2 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 underline whitespace-nowrap"
                  >
                    전체해제
                  </button>
                )}
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl mb-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                <span className="text-sm font-medium">{selectedIds.length}건 선택됨</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBulkPaid}
                    className="bg-amber-300 text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-200"
                  >
                    선택 항목 노란색(입금완료) 변경
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    선택 항목 일괄 삭제
                  </button>
                </div>
              </div>
            )}

            {statusFilter !== '완료' && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <h2 className="text-sm font-bold text-orange-800 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block"></span>
                    입금 대기 목록 ({pendingList.length}건)
                  </h2>
                </div>

                {pendingList.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                    현재 입금 대기 중인 교재가 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pendingList.map(renderRecordCard)}
                  </div>
                )}
              </div>
            )}

            {statusFilter !== '대기' && (
              <div className="pt-5 border-t-2 border-dashed border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowPaidSection(!showPaidSection)}
                  className="w-full flex items-center justify-between mb-3 px-3 py-2.5 bg-amber-100/80 hover:bg-amber-100 rounded-xl border border-amber-200 transition-colors"
                >
                  <span className="text-sm font-bold text-amber-950 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-600 inline-block"></span>
                    입금 완료 목록 ({paidList.length}건)
                  </span>
                  <span className="text-xs font-semibold text-amber-800 flex items-center gap-1">
                    {showPaidSection ? (
                      <>
                        접어두기 <ChevronUp className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        펼쳐보기 <ChevronDown className="w-4 h-4" />
                      </>
                    )}
                  </span>
                </button>

                {showPaidSection && (
                  paidList.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                      입금 완료된 내역이 없습니다.
                    </div>
                  ) : (
                    <div className="space-y-2.5 opacity-95">
                      {paidList.map(renderRecordCard)}
                    </div>
                  )
                )}
              </div>
            )}
          </>
        )}

        {/* ================= 2. 학생별 교재이력 (원장 전용) ================= */}
        {isDirector && activeTab === 'students' && (
          <div className="space-y-4">
            <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="학생 이름으로 찾기..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                {grades.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGradeFilter(g)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      gradeFilter === g ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {uniqueStudents.map((stu) => {
                const usingBooks = stu.items.filter(i => i.studyStatus === 'using');
                const completedBooks = stu.items.filter(i => i.studyStatus === 'completed');
                return (
                  <div
                    key={stu.key}
                    onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                    className="bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-400 cursor-pointer transition-all shadow-2xs"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-900 text-base">{stu.studentName}</span>
                      <div className="flex items-center gap-1">
                        {stu.assignedTeacher && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {stu.assignedTeacher}
                          </span>
                        )}
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {stu.grade}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 space-y-1">
                      <div>사용 중인 교재: <strong className="text-slate-800">{usingBooks.length}권</strong></div>
                      <div>사용 완료 교재: <strong className="text-slate-600">{completedBooks.length}권</strong></div>
                    </div>
                    {usingBooks.length > 0 && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1">
                        {usingBooks.map(b => (
                          <span
                            key={b.id}
                            className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              b.paymentStatus === 'paid'
                                ? 'bg-amber-200 text-amber-950'
                                : 'bg-orange-100 text-orange-800'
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
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                새 교재 개별 등록
              </h2>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">학생 이름</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 김서율"
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">학년</label>
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {grades.filter(g => g !== '전체').map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">새 교재명</label>
                <input
                  type="text"
                  required
                  placeholder="예: 리피트개념1-1"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">교재비 (원)</label>
                <input
                  type="number"
                  placeholder="15000"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-sm"
              >
                주황색(입금대기)으로 등록하기
              </button>
            </form>

            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                엑셀 데이터 복사 · 붙여넣기
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                엑셀에서 <strong>[학생명 / 학년 / 교재명 / 가격]</strong> 영역을 드래그해 복사(Ctrl+C)한 뒤 아래 칸에 붙여넣기(Ctrl+V) 하세요. 이미 사용 중으로 등록된 교재는 자동으로 중복 제외됩니다.
              </p>
              <textarea
                rows={6}
                placeholder={`손아윤\t중1\t리피트개념1-1\t16000\n박서후\t초4\t수력4-1\t14500`}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg text-xs font-mono bg-slate-50"
              />
              <button
                type="button"
                onClick={handlePasteImport}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-sm"
              >
                붙여넣은 명단(중복 자동 제외) 일괄 등록하기
              </button>
            </div>
          </div>
        )}

        {/* ================= 4. 일일 수업일지 ================= */}
        {activeTab === 'logs' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveDailyLog} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <ClipboardList className="w-5 h-5 text-emerald-600" />
                  {editingLogId ? '수업 일지 수정하기' : '오늘의 수업 일지 작성'}
                </h2>
                {editingLogId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLogId(null);
                      setLogStudentName('');
                      setLogProgress('');
                      setLogAttitude('');
                      setLogHomework('');
                    }}
                    className="text-xs text-slate-500 underline"
                  >
                    수정 취소
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">수업 날짜</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">담당 선생님</label>
                  <select
                    value={logTeacher}
                    onChange={(e) => setLogTeacher(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                  >
                    {STAFF_LIST.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">반 (선택/입력)</label>
                  <input
                    type="text"
                    placeholder="예: 월수금3, 화목3"
                    value={logClassTime}
                    onChange={(e) => setLogClassTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {recentClasses.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400">자주 쓰는 반:</span>
                  {recentClasses.map(cls => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setLogClassTime(cls)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        logClassTime === cls
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              )}

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-emerald-700">
                      {showAllStudentsInLog
                        ? `전체 학생 명단 (${allRosterStudents.length}명)`
                        : `${logTeacher} 담당 학생 (${myAssignedCount}명)`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAllStudentsInLog(!showAllStudentsInLog)}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                    >
                      {showAllStudentsInLog ? `${logTeacher} 담당만 보기` : '전체 학생 보기 (대강)'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="text-[11px] font-bold text-slate-500 mr-1 whitespace-nowrap">학년:</span>
                  {grades.map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setLogGrade(g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                        logGrade === g ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                {quickSelectStudentsForLog.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-1">
                    {quickSelectStudentsForLog.map(stu => (
                      <button
                        key={stu.key}
                        type="button"
                        onClick={() => {
                          setLogStudentName(stu.studentName);
                          if (stu.grade && stu.grade !== '미지정') setLogGrade(stu.grade);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                          logStudentName === stu.studentName
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <span>{stu.studentName}</span>
                        <span className={`text-[10px] ${logStudentName === stu.studentName ? 'text-emerald-100' : 'text-slate-400'}`}>
                          {stu.grade}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 bg-white p-3 rounded-lg border border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {showAllStudentsInLog
                        ? '해당 학년에 등록된 학생이 없습니다.'
                        : `${logTeacher} 담당으로 배정된 학생이 아직 없습니다.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('assign')}
                      className="text-indigo-600 font-bold underline"
                    >
                      학생 등록·배정하러 가기 →
                    </button>
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    required
                    placeholder="위에서 학생 이름을 클릭하거나 직접 입력해 주세요"
                    value={logStudentName}
                    onChange={(e) => setLogStudentName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. 진도 상황 <span className="font-normal text-slate-400">(당일 수업한 내용)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="예: 수력충전 4단원 완료, 리더기본 4단원 진행"
                    value={logProgress}
                    onChange={(e) => setLogProgress(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. 수업 태도 및 특이사항 <span className="font-normal text-slate-400">(점수, 집중도, 결석, 숙제미제출 등)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="예: 연습 3회 83점, 오답 꼼꼼히 수정함"
                    value={logAttitude}
                    onChange={(e) => setLogAttitude(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    3. 숙제 <span className="font-normal text-slate-400">(다음 시간 과제)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="예: 5단원 프린트 3장, 리더기본 4단원 마무리"
                    value={logHomework}
                    onChange={(e) => setLogHomework(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs"
              >
                {editingLogId ? '수정 내용 저장하기' : '수업 일지 저장하기'}
              </button>
            </form>

            <div className="space-y-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="학생명 또는 진도 검색..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={filterLogDate}
                      onChange={(e) => setFilterLogDate(e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                    {filterLogDate && (
                      <button
                        type="button"
                        onClick={() => setFilterLogDate('')}
                        className="text-xs text-slate-400 hover:text-slate-700 underline"
                      >
                        전체날짜
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">선생님:</span>
                  {['전체', ...STAFF_LIST].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFilterLogTeacher(t)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        filterLogTeacher === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {filteredDailyLogs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                  표시할 수업 일지가 없습니다.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredDailyLogs.map(log => (
                    <div key={log.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                            {log.date}
                          </span>
                          <span className="font-bold text-base text-slate-900">{log.studentName}</span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {log.grade}
                          </span>
                          {log.classTime && (
                            <span className="text-xs font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                              {log.classTime}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-indigo-600">
                            담당: {log.teacher}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditDailyLog(log)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600"
                            title="수정"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDailyLog(log.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500"
                            title="삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-sm">
                        {log.progress && (
                          <div className="flex gap-2">
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded shrink-0 h-fit">진도</span>
                            <span className="text-slate-800">{log.progress}</span>
                          </div>
                        )}
                        {log.attitude && (
                          <div className="flex gap-2">
                            <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded shrink-0 h-fit">태도/특이</span>
                            <span className="text-slate-800">{log.attitude}</span>
                          </div>
                        )}
                        {log.homework && (
                          <div className="flex gap-2">
                            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded shrink-0 h-fit">숙제</span>
                            <span className="text-slate-700">{log.homework}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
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
                  <h2 className="font-bold text-slate-900 text-base">
                    월말 학부모 보고서 ({reportTeacherFilter === '전체' ? '전체 학생' : `${reportTeacherFilter} 담당`})
                  </h2>
                  <p className="text-xs text-slate-500">
                    선생님별로 배정된 학생들의 일일 일지와 사용 중인 교재가 자동으로 합쳐집니다.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-600">대상 월:</label>
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="학생 이름 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="flex items-center gap-1 overflow-x-auto">
                  {['전체', ...STAFF_LIST, '미배정'].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReportTeacherFilter(t)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        reportTeacherFilter === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {grades.map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGradeFilter(g)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                      gradeFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {monthlyReportList.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                해당 조건에 맞는 담당 학생이 없습니다. [학생 등록·배정] 탭에서 학생을 배정해 주세요.
              </div>
            ) : (
              <div className="space-y-4">
                {monthlyReportList.map(stu => {
                  const currentText = editedMessages[stu.draftId] !== undefined
                    ? editedMessages[stu.draftId]
                    : stu.defaultMessage;

                  return (
                    <div key={stu.draftId} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-base text-slate-900">{stu.studentName}</span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {stu.grade}
                          </span>
                          {stu.assignedTeacher && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                              담당: {stu.assignedTeacher}
                            </span>
                          )}
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                            stu.logs.length > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'
                          }`}>
                            {reportMonth.split('-')[1]}월 일지 {stu.logs.length}회
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSaveMonthlyDraft(stu, currentText)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold"
                          >
                            {stu.isSaved ? '저장됨 (재저장)' : '내용 저장'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(currentText);
                              showToast(`${stu.studentName} 학부모님 월말 보고서 문자가 복사되었습니다.`);
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            문자 복사
                          </button>
                        </div>
                      </div>

                      {stu.logs.length > 0 && (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 max-h-36 overflow-y-auto">
                          <div className="text-[11px] font-bold text-slate-500 mb-1">
                            이번 달 누적 일지 기록 ({stu.logs.length}건)
                          </div>
                          {stu.logs.map(l => (
                            <div key={l.id} className="text-xs text-slate-700 flex flex-wrap gap-1.5">
                              <span className="font-bold text-slate-500">[{l.date.slice(5)}]</span>
                              {l.progress && <span>진도: {l.progress}</span>}
                              {l.attitude && <span className="text-amber-800">/ 태도: {l.attitude}</span>}
                            </div>
                          ))}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          학부모 발송용 문자 내용 (직접 수정 후 복사 가능)
                        </label>
                        <textarea
                          rows={8}
                          value={currentText}
                          onChange={(e) => setEditedMessages({ ...editedMessages, [stu.draftId]: e.target.value })}
                          className="w-full p-3 border border-slate-300 rounded-xl text-xs leading-relaxed text-slate-800 bg-white focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= 6. 신규 학생 등록 · 담당 배정 · 퇴원생 삭제 탭 ================= */}
        {activeTab === 'assign' && (
          <div className="space-y-5">
            {/* 신규 학생 등록 카드 */}
            <form onSubmit={handleRegisterNewStudent} className="bg-white p-4 rounded-xl border border-indigo-200 shadow-2xs space-y-3">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-indigo-600" />
                신규 학생 등록
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  placeholder="학생 이름 (예: 홍길동)"
                  value={regStudentName}
                  onChange={(e) => setRegStudentName(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <select
                  value={regStudentGrade}
                  onChange={(e) => setRegStudentGrade(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {grades.filter(g => g !== '전체').map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <select
                  value={regStudentTeacher}
                  onChange={(e) => setRegStudentTeacher(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">담당 선생님 선택 (미배정)</option>
                  {STAFF_LIST.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  신규 등록
                </button>
              </div>
            </form>

            {/* 선생님별 배정 현황 요약 및 필터 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base flex items-center gap-1.5">
                  <UserCheck className="w-5 h-5 text-indigo-600" />
                  선생님별 담당 배정 · 퇴원생 삭제 ({allRosterStudents.length}명)
                </h2>
                <p className="text-xs text-slate-500">
                  학생별 담당 선생님을 지정하거나, 퇴원한 학생은 오른쪽 [퇴원(삭제)] 버튼으로 명단에서 제외하세요.
                </p>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['전체', ...STAFF_LIST, '미배정'].map(t => {
                  const cnt = t === '전체'
                    ? allRosterStudents.length
                    : t === '미배정'
                      ? allRosterStudents.filter(s => !s.assignedTeacher).length
                      : allRosterStudents.filter(s => s.assignedTeacher === t).length;
                  return (
                    <button
                      key={`assign_tab_${t}`}
                      type="button"
                      onClick={() => setAssignTeacherFilter(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                        assignTeacherFilter === t
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t} ({cnt}명)
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="학생 이름으로 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {grades.map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGradeFilter(g)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        gradeFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 학생별 담당 선생님 선택 및 퇴원(삭제) 버튼 목록 */}
            <div className="space-y-2">
              {filteredAssignStudents.map(stu => (
                <div
                  key={`assign_row_${stu.key}`}
                  className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">{stu.studentName}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {stu.grade}
                    </span>
                    {stu.assignedTeacher ? (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        담당: {stu.assignedTeacher}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">미배정</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {STAFF_LIST.map(staff => {
                      const isSelected = stu.assignedTeacher === staff;
                      return (
                        <button
                          key={staff}
                          type="button"
                          onClick={() => handleAssignTeacher(stu.studentName, stu.grade, isSelected ? '' : staff)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          {staff}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleWithdrawStudent(stu.studentName, stu.grade)}
                      className="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 flex items-center gap-1"
                      title="퇴원 처리 (전체 명단에서 삭제)"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      퇴원(삭제)
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 엑셀로 담당 선생님 한 번에 일괄 배정하기 */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                엑셀 붙여넣기로 신규 등록 및 담당 선생님 일괄 배정하기
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                엑셀에서 <strong>[학생명 / 학년 / 담당선생님]</strong> 열을 복사(Ctrl+C)해서 붙여넣으세요. 기존에 없는 신규 학생도 자동으로 함께 등록됩니다.
              </p>
              <textarea
                rows={4}
                placeholder={`손아윤\t중1\t박수민T\n박서안\t초2\t최유민T`}
                value={assignPasteText}
                onChange={(e) => setAssignPasteText(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg text-xs font-mono bg-slate-50"
              />
              <button
                type="button"
                onClick={handleBulkAssignPaste}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-xs"
              >
                붙여넣은 명단 일괄 적용하기
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 원장 전용 비밀번호 변경 모달 */}
      {isDirector && showPinModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                접속 비밀번호 변경
              </h3>
              <button onClick={() => setShowPinModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePins} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  원장 비밀번호 (현재: {pins.directorPin})
                </label>
                <input
                  type="text"
                  placeholder="새 원장 비밀번호 (비워두면 유지)"
                  value={newDirectorPin}
                  onChange={(e) => setNewDirectorPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  선생님 공용 비밀번호 (현재: {pins.teacherPin})
                </label>
                <input
                  type="text"
                  placeholder="새 선생님 비밀번호 (비워두면 유지)"
                  value={newTeacherPin}
                  onChange={(e) => setNewTeacherPin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-sm"
              >
                비밀번호 저장하기
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 학생별 교재 상세 모달 (원장 전용) */}
      {isDirector && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">{selectedStudent.name}</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                  {selectedStudent.grade}
                </span>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const studentBooks = textbookRecords.filter(
                r => r.studentName === selectedStudent.name && r.grade === selectedStudent.grade
              );
              const usingList = studentBooks.filter(r => r.studyStatus === 'using');
              const doneList = studentBooks.filter(r => r.studyStatus === 'completed');

              return (
                <div className="mt-4 space-y-5">
                  <div>
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-2">
                      현재 사용 중인 교재 ({usingList.length}권)
                    </h4>
                    {usingList.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 bg-slate-50 rounded-lg text-center">
                        현재 사용 중인 교재가 없습니다.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {usingList.map(book => (
                          <div key={book.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-sm text-slate-900">{book.bookTitle}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <button
                                  onClick={() => togglePaymentStatus(book)}
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                    book.paymentStatus === 'paid'
                                      ? 'bg-amber-300 text-amber-950'
                                      : 'bg-orange-500 text-white'
                                  }`}
                                >
                                  {book.paymentStatus === 'paid' ? '입금완료(노랑)' : '입금대기(주황)'}
                                </button>
                                <span className="text-xs text-slate-500">{book.price?.toLocaleString()}원</span>
                              </div>
                            </div>
                            <button
                              onClick={() => toggleStudyStatus(book)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                            >
                              사용완료 처리
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      사용 완료한 교재 이력 ({doneList.length}권)
                    </h4>
                    {doneList.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 bg-slate-50 rounded-lg text-center">
                        완료된 교재 이력이 없습니다.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {doneList.map(book => (
                          <div key={book.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <div>
                              <div className="font-medium text-sm text-slate-600 line-through">{book.bookTitle}</div>
                              <span className="text-[11px] text-slate-400">
                                {book.paymentStatus === 'paid' ? '입금완료' : '미입금'}
                              </span>
                            </div>
                            <button
                              onClick={() => toggleStudyStatus(book)}
                              className="text-xs text-indigo-600 hover:underline font-medium"
                            >
                              다시 사용중으로
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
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
