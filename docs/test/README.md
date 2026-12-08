# 해킹닥터 테스트 화면(보상 기대 중심 플로우) — 접근·구조

## 접근 방법
- 운영자 패널: `https://hackingdoctor365.co.kr/#/test/_switch`
  - "테스트 화면으로 보기" → 이 기기에서 홈(`#/`) 진입 시 `#/test`로 이동 (localStorage `hd_ui_variant`=test)
  - "기존 화면으로 보기" → 기본값(legacy). 일반 이용자는 영향 없음
  - URL로도 가능: `/?ui=test` 또는 `/?ui=legacy`
  - 로그인 강제 토글(mock), 새 사고 알림 만들기, 첫 신청 건 다음 단계로, 초기화
- 화면: T1 `#/test` · T2 `#/test/feed` · 사고 전체 `#/test/list` · T3 `#/test/inc/:id` · T4 `#/test/applied`, `#/test/applied/:id` · T5 `#/test/notice`

## 파일
| 파일 | 역할 |
|---|---|
| `test/flow.js` | 테스트 화면 전체(T0~T5), 저장소(applicationRepo/notificationRepo), 알림톡 스텁 |
| `test/flow.css` | 테스트 화면 전용 스타일(기존 토큰만 사용) |
| `test/estimate.js` | 예상 보상액 추정 순수 함수(v1 규칙 기반) + LLM 스텁 |
| `test/estimate.test.js` | 단위 테스트 (`node test/estimate.test.js`) |
| `data/test/major_breaches.json` | T1 카드(최근 1년·100만 명 이상). 관리자 수동 갱신 |
| `data/test/past_cases.json` | 과거 분쟁조정 사례(추정 근거). 사례집 2024·2025에서 요약 |
| `data/test/incident_ext.json` | 사고 확장 필드(유출 한 줄, 신청자 수 mock) |
| `docs/test/alimtalk_templates.md` | 알림톡 템플릿 초안·서버 제안 |

## index.html 변경(불가피, 9줄)
단일 파일 IIFE 구조라 외부 모듈이 상태·헬퍼에 접근할 길이 없어 아래만 추가했다. 기존 화면 로직·스타일은 손대지 않았고, 기존 9개 라우트 스크린샷이 변경 전과 픽셀 동일함을 확인했다.
1. `<link rel="stylesheet" href="/test/flow.css">`, `<script src="/test/estimate.js" defer>`, `<script src="/test/flow.js" defer>`
2. `window.HD = {S, esc, byId, sorted, vic, …, need, render}` 읽기 전용 브리지
3. 라우터: `r==='test'`면 `HDT.view()` 결과를 그리고, `#/` 진입 시 `hd_ui_variant`가 test면 `#/test`로 보냄, `?ui=` 파라미터 저장

## 저장(localStorage, 접두 hd_test_)
`hd_test_apps`(신청), `hd_test_notis`(알림), `hd_test_settings`(알림 토글), `hd_test_mocklogin`, `hd_test_phone`, `hd_ui_variant`

## 채워야 할 데이터
- `past_cases.json`: 사례집 실제 값. 지금은 프로젝트 보관 사례집(2024·2025)에서 금액이 확인된 5건 + 금액 미확인 1건(VMS). 사례 번호가 "확인 필요"로 표시된 항목은 쪽수로만 특정됨
- `major_breaches.json`: `expectedCompensationMax`는 null(=추정 로직 사용). 수동 값을 넣으면 그 값이 우선

## 법무 확인 필요(코드가 판단하지 않음)
- "최대 N만원 보상 가능" 문구의 표시 가능 여부(추정치·면책 포함)
- 유출 여부 "확인 중"인 사고에도 참여 신청을 받는지
- 알림톡 수신 번호 저장 시 개인정보처리방침 반영
