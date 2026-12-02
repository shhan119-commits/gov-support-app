# 나에게 맞는 정부지원사업 찾기

재도전사관학교용 맞춤 정부지원사업 매칭 앱입니다. 안드로이드와 iOS에서 같은 코드로 동작하는 웹앱(PWA)이며, 필요하면 Capacitor로 앱 스토어용 앱으로 감쌀 수 있습니다.

## 폴더 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 화면 뼈대 |
| `css/style.css` | 디자인 (색상은 맨 위 `:root`에서 한 번에 변경) |
| `js/config.js` | **카카오톡 상담 링크, 자료 기준일 설정** |
| `js/programs.js` | **지원사업 데이터베이스** (중앙정부, 관련기관, 지자체 유형) |
| `js/matcher.js` | 매칭 엔진 (조건 확인, 점수 계산) |
| `js/app.js` | 질문 흐름, 입력 검사, 결과 화면 |
| `assets/brand/` | **CI 로고와 마스터 캐릭터 이미지를 넣는 곳** |
| `manifest.webmanifest`, `sw.js`, `icons/` | 홈 화면 설치, 오프라인 사용 |

## 1. 먼저 바꿔야 할 것

1. **카카오톡 상담 링크**: 설정 완료 (`js/config.js`, 오픈채팅 주소). 주소를 바꿀 때는 이 파일만 수정하면 됩니다.
2. **브랜드 이미지**: CI 로고, 마스터 캐릭터, 한상하 교장 사진을 `assets/brand/`에 넣어 두었습니다. 교체하려면 같은 파일명으로 덮어쓰면 됩니다.
3. **지원사업 데이터 검증**: `js/programs.js`의 사업명, 기관, 링크, 조건은 **유형 예시**입니다. 신청 전에 기업마당, K-Startup, 소상공인시장진흥공단 등 공식 공고로 현재 내용을 확인하고 고쳐 주세요. 지자체 사업은 시·도별 공고를 따로 확인해야 합니다.

## 2. 로컬에서 실행해 보기

```bash
cd gov-support-app
python3 -m http.server 8080
```

브라우저에서 `http://localhost:8080`을 열면 됩니다. 휴대폰에서 보려면 같은 Wi-Fi에서 PC의 IP 주소로 접속하세요.

## 3. 휴대폰에 설치하기

- **안드로이드(크롬)**: 호스팅 주소를 열고 메뉴의 "홈 화면에 추가" 또는 "앱 설치"를 누릅니다.
- **iPhone(사파리)**: 공유 버튼 → "홈 화면에 추가"를 누릅니다.

HTTPS 주소에서 열어야 홈 화면 설치와 오프라인 사용이 됩니다. Netlify, Vercel, GitHub Pages 같은 곳에 올리면 무료로 HTTPS 주소를 얻을 수 있습니다.

## 4. 앱 스토어용 앱으로 만들기 (선택)

Capacitor를 사용하면 같은 파일로 안드로이드 앱과 iOS 앱을 만들 수 있습니다.

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "정부지원 찾기" kr.재도전사관학교.govsupport --web-dir=.
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Android Studio 열기 (APK·AAB 빌드)
npx cap open ios       # Xcode 열기 (macOS 필요, 시뮬레이터·App Store 제출)
```

- 앱 스토어 제출에는 개발자 계정이 필요합니다 (Google Play 개발자 등록, Apple Developer Program).
- `--web-dir`에는 빌드 결과 폴더를 지정합니다. 이 프로젝트는 빌드 과정이 없으므로 `.` 그대로 씁니다.

## 5. 데이터 갱신 방법

`js/programs.js`에서 항목 하나가 사업 하나입니다. 같은 형식으로 복사해서 추가하면 매칭에 바로 반영됩니다. 수정 후에는 `sw.js`의 `CACHE` 값을 올려야 기존 설치 사용자에게도 새 내용이 전달됩니다.

## 6. 검증한 내용

- 안드로이드(Galaxy S9+, 360×740)와 iPhone 13(390×844) 화면 크기로 질문 전체 흐름을 자동 테스트했습니다.
- 지역, 사업 상태, 업종 등 필수 질문을 비우면 다음으로 넘어가지 않고 안내 문구가 나옵니다.
- 이름 2글자 이상, 휴대폰 번호 형식, 개인정보 동의를 모두 통과해야 결과가 나옵니다.
- 결과 화면은 가로 넘침 없이 표시되고, 콘솔 오류는 없었습니다.
- **아직 하지 않은 것**: 실제 iOS 기기와 안드로이드 기기에서의 테스트, Capacitor 네이티브 빌드, 실제 카카오 채널 연결 확인.
