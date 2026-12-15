# Academy Manager Workspace Guide

이 프로젝트는 학원 운영 관리 웹 애플리케이션(**학원 교재 및 수납 관리**)입니다.

## 프로젝트 정보
- **GitHub 저장소**: `https://github.com/ewhasupulim/academy_manager` (기본 브랜치: `main`)
- **운영 배포 URL**: `https://academy-manager-lilac.vercel.app` (`main` 브랜치에 push 시 Vercel 자동 배포)
- **기술 스택**: React 18 + Vite 6 + Tailwind CSS v4 + Firebase Firestore 11 + `lucide-react`

## 디렉터리 및 파일 구조
- `index.html`: 진입 HTML (`<title>학원 교재 및 수납 관리</title>`)
- `vite.config.js`: Vite + React + Tailwind v4 플러그인 설정
- `src/main.jsx`: React 루트 마운트
- `src/index.css`: Tailwind CSS 진입 파일
- `src/App.jsx`: 핵심 애플리케이션 코드 (약 4,650줄 단일 파일, UTF-8 인코딩)

## Firebase Firestore 컬렉션 (실운영 데이터)
Firebase 프로젝트(`ewhasu`)의 실데이터가 연결되어 있습니다. **기존 컬렉션 이름, 문서 키 구조, 기존 필드 호환성을 임의로 변경하거나 삭제하지 마세요.**
- `academy_textbooks_v1` — 교재 및 수납 관리
- `academy_daily_logs_v1` — 일일 수업 기록
- `academy_monthly_reports_v1` — 월간 보고서
- `academy_student_teachers_v1` — 학생-담당 강사 매핑
- `academy_notices_v1` — 공지사항
- `academy_staff_chat_v1` — 강사 소통방
- `academy_makeups_v1` — 결석·보강 관리
- `academy_timetables_v1` — 시간표
- `academy_draft_timetables_v1` — 원장 전용 예비 시간표 (비공개)
- `academy_waitlist_v1` — 대기자 관리
- `academy_director_calendar_v1` — 원장 전용 일정 달력
- `academy_settings/auth_v1` — 인증 설정

## 로컬 개발 및 배포 규칙
1. **명령어 실행 (Windows PowerShell 기준)**
   - 패키지 설치: `npm.cmd install`
   - 로컬 개발 서버: `npm.cmd run dev`
   - 프로덕션 빌드 검증: `npm.cmd run build`
2. **수정 전/후 필수 검증**
   - `src/App.jsx`는 파일 크기가 크므로 전체 덮어쓰기 대신 필요한 부분만 정확하게 수정합니다.
   - 한글 깨짐 방지를 위해 항상 UTF-8 인코딩을 유지합니다.
   - Git 커밋/푸시 전에 반드시 `npm.cmd run build`가 오류 없이 통과하는지 확인합니다.
3. **배포 절차**
   - `main` 브랜치에 `git push origin main` 하면 Vercel이 자동으로 새 버전을 배포합니다.
   - 사용자의 명시적 요청 없이 `git push`를 임의로 실행하지 않습니다.
4. **파일 산출물 저장 위치**
   - 엑셀(시간표, 명단 등)이나 문서 파일을 생성해 전달할 때는 로컬 PC(바탕화면 등)에 남기지 않고 **구글드라이브 - 내 드라이브**에 직접 업로드합니다(`gdrive` 플러그인 사용).

