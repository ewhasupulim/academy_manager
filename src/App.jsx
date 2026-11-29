import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, 
  onSnapshot, writeBatch 
} from 'firebase/firestore';
import { 
  BookOpen, CheckCircle2, Clock, Copy, Plus, Search, 
  Users, FileSpreadsheet, Trash2, X, Check, RefreshCw, CheckSquare,
  ChevronDown, ChevronUp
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
김정윤\t초6\t수력6-1\t
김지아\t초6\t\t
박가은\t초6\t\t
이서연\t초6\t\t
김하준\t초6\t수력6-1\t리더기본6-1
노민찬\t초6\t수력6-1\t리더기본6-1
박서아\t초6\t\t
이준서\t초6\t\t
이하준\t초6\t\t
이현준\t초6\t\t`;

export default function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [gradeFilter, setGradeFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [showPaidSection, setShowPaidSection] = useState(true);

  const [newStudentName, setNewStudentName] = useState('');
  const [newGrade, setNewGrade] = useState('초5');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [pasteText, setPasteText] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  useEffect(() => {
    const colRef = collection(db, COLLECTION_NAME);
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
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

    return () => unsubscribe();
  }, []);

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
      alert('데이터 저장 중 오류가 발생했습니다. Firebase 규칙을 확인해주세요.\n' + err.message);
    }
  };

  const togglePaymentStatus = async (item) => {
    if (item.paymentStatus === 'none') return;
    const nextStatus = item.paymentStatus === 'pending' ? 'paid' : 'pending';
    await updateDoc(doc(db, COLLECTION_NAME, item.id), {
      paymentStatus: nextStatus
    });
    showToast(nextStatus === 'paid' ? '노란색(입금완료) 구역으로 이동했습니다.' : '주황색(입금대기) 구역으로 이동했습니다.');
  };

  const toggleStudyStatus = async (item) => {
    const nextStudy = item.studyStatus === 'using' ? 'completed' : 'using';
    await updateDoc(doc(db, COLLECTION_NAME, item.id), {
      studyStatus: nextStudy
    });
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
    const msg = `[학원 안내] 안녕하세요, ${item.studentName} 학생 학부모님.\n새 교재 <${item.bookTitle}>가 배정되어 안내드립니다.\n■ 교재비: ${priceText}\n확인 후 입금 부탁드립니다. 감사합니다.`;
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

  // 위쪽(입금대기)과 아래쪽(입금완료)으로 목록 자동 분리
  const pendingList = useMemo(() => {
    return filteredRecords.filter(r => r.paymentStatus === 'pending');
  }, [filteredRecords]);

  const paidList = useMemo(() => {
    return filteredRecords.filter(r => r.paymentStatus === 'paid');
  }, [filteredRecords]);

  // 일괄체크는 미납자(입금대기) 기준으로 먼저 선택되도록 개선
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

  const uniqueStudents = useMemo(() => {
    const map = new Map();
    records.forEach(r => {
      const key = `${r.studentName}_${r.grade}`;
      if (!map.has(key)) {
        map.set(key, { studentName: r.studentName, grade: r.grade, items: [] });
      }
      if (r.bookTitle && r.paymentStatus !== 'none') {
        map.get(key).items.push(r);
      }
    });
    return Array.from(map.values()).filter(s => 
      (gradeFilter === '전체' || s.grade === gradeFilter) &&
      (!searchQuery || s.studentName.includes(searchQuery))
    );
  }, [records, gradeFilter, searchQuery]);

  const pendingCount = textbookRecords.filter(r => r.paymentStatus === 'pending').length;
  const paidCount = textbookRecords.filter(r => r.paymentStatus === 'paid').length;
  const grades = ['전체', '초2', '초3', '초4', '초5', '초6', '중1', '중2'];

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
              <h1 className="font-bold text-lg text-slate-900 leading-tight">학원 교재비 · 이력 관리</h1>
              <p className="text-xs text-slate-500">PC · 모바일 실시간 동기화</p>
            </div>
          </div>

          {records.length === 0 && (
            <button
              onClick={handleSeedInitialData}
              className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-indigo-200"
            >
              <FileSpreadsheet className="w-4 h-4" />
              초기 명단(79명) 불러오기
            </button>
          )}
        </div>

        <div className="max-w-5xl mx-auto px-4 flex border-t border-slate-100">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            <Clock className="w-4 h-4" />
            교재 수납 현황 ({textbookRecords.length})
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === 'students' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            <Users className="w-4 h-4" />
            학생별 교재이력 ({uniqueStudents.length})
          </button>
          <button
            onClick={() => setActiveTab('add')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === 'add' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'
            }`}
          >
            <Plus className="w-4 h-4" />
            새 교재 / 엑셀등록
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5">
        {activeTab === 'dashboard' && (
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

            {/* 1. 위쪽 구역: 주황색 · 입금 대기 목록 */}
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

            {/* 2. 아래쪽 구역: 노란색 · 입금 완료 목록 (구분선 및 접기/펼치기 지원) */}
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

        {activeTab === 'students' && (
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
                    key={`${stu.studentName}_${stu.grade}`}
                    onClick={() => setSelectedStudent({ name: stu.studentName, grade: stu.grade })}
                    className="bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-400 cursor-pointer transition-all shadow-2xs"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-900 text-base">{stu.studentName}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {stu.grade}
                      </span>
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

        {activeTab === 'add' && (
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
      </main>

      {selectedStudent && (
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
