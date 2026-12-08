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
`hd_test_apps`(신청), `hd_test_notis`(알림), `hd_test_settings`(알림 토글), `hd_test_mocklogin`, `hd_test_kch`(채널 추가했어요 표시), `hd_test_sort`, `hd_ui_variant`

## 예상 보상액 추정 v2 (사례집 2022~2025 분석 반영)
- 근거 사례: `data/test/past_cases.json` — 분쟁조정 사례집 2024·2025의 해킹 사례 11건(유출 항목별 그룹을 나눠 16행) + 2022·2023 조정 전 합의 2건(금액 없음, 제외). 2018·2019 「개인정보 보호 상담 사례집」은 상담 Q&A라 금액 사례 없음. 개별 노출·오발송 사례(5만~300만원)는 대량 해킹과 성격이 달라 제외.
- 위원회가 실제로 쓰는 기준을 그대로 규칙화: ① 유출 항목 등급 T1 일반 / T2 중요(학력·경력·직업·소득·차량·자격·이력서·사진·CI·민감) / T3 고유식별(주민번호·여권·면허·신분증) ② 일반 항목 2개 이하 vs 3개 이상 ③ 규모 구간 ④ 최근 3년 가중. "유출되지 않았다"고 적힌 항목은 등급에서 뺀다.
- 결과: `max`(상위 3건 최댓값, 만원 올림), `min`, `typical`, `basis`(사례·항목·가중 사유·출처), `tierLabel`. 사례집 관찰 범위: 일반 2개 이하 5만~15만원, 일반 3개 이상 5만~15만원, 중요 포함 15만~30만원, 주민번호 포함 25만원. 매칭 0건·항목 미공개면 "산정 중".
- 한계: 사례집 금액은 모두 위원회 조정안이며 해킹 사례 전부가 피신청인 불수락으로 불성립. 실제 지급액이 아님을 면책에 명시.

## 화면 규칙(12-08 추가)
- 유출 내역은 빨간 글씨 `.lk`(카드·상세·보상 블록)
- 기업명 옆 디데이 칩: `incident_ext.json`의 `deadline` 기준. 기준은 추후 확정(지금은 nhnpayco·lottecard만 `_mockDeadline` 임시값)
- 기업명 아래 "최초 피해 YYYY-MM-DD": data.json `occurred`에서 날짜 추출, 없으면 공개일(사고일)로 표시하고 "(공개일 기준)" 표기
- 정렬: 최신순(최초 피해일) · 보상액 높은순 · 참여자 많은순 · 디데이순 — T2 홈 "피해 사건"과 `#/test/list`에 칩, `hd_test_sort` 저장
- 공유하기: 내 참여 목록·참여 완료·신청한 사고 상세에 버튼. 폰은 OS 공유 시트(navigator.share: 카톡·문자·SNS), PC는 문구 복사. 카카오톡 전용 버튼은 카카오 JS SDK·앱 키 등록 뒤 `doShare()`에 추가

## 진행 현황 중앙값·예상 완료 일정 (12-08)
- `data/test/stage_stats.json`: 단계별 중앙값(일)·법정 기한·근거. 사례집은 날짜가 마스킹돼 단계별 기간을 뽑을 수 없어, 공개된 전체 일정이 확인되는 SKT 2025 집단분쟁조정(유출 확인 4/18 → 접수 5/14 → 조정안 11/3 → 통지 11/5 → 불수락 11/20, 216일)을 n=1 기준으로 둠. "모임 성립 → 조정 신청" 45일은 개시 의결 날짜가 미확인이라 '추정' 표시
- 참여 완료 화면: 진행 현황(현재 단계 "N일째 진행 중 (중앙값 M일)") + 예상 완료 일정 표(단계 전이·예상 완료 연월·중앙값·법정 기한) + 남은 단계 합계·예상 결과 연월
- 해킹닥터 신청 데이터(접수·모임 성립 시각)가 쌓이면 중앙값을 자체 집계로 교체. 집계 지점: `stage_stats.json`만 갱신하면 됨

## 홈 목록 기준 (12-08)
- 정렬 칩에 따라 상위 5건 + "○○순 상위 5건 · 전체 N건" 문구 + 전체 폭 버튼 "피해 사건 전체 보기 (N건)"
- 최신순 = 최초 피해일(없으면 공개일) 늦은 순 / 보상액 높은순 = 추정 max / 참여자 많은순 = applicantCount / 디데이순 = 남은 일수 적은 순(없으면 뒤)

## 채워야 할 데이터
- `past_cases.json`: 사례집 실제 값. 지금은 프로젝트 보관 사례집(2024·2025)에서 금액이 확인된 5건 + 금액 미확인 1건(VMS). 사례 번호가 "확인 필요"로 표시된 항목은 쪽수로만 특정됨
- `major_breaches.json`: `expectedCompensationMax`는 null(=추정 로직 사용). 수동 값을 넣으면 그 값이 우선

## 법무 확인 필요(코드가 판단하지 않음)
- "최대 N만원 보상 가능" 문구의 표시 가능 여부(추정치·면책 포함)
- 유출 여부 "확인 중"인 사고에도 참여 신청을 받는지
- 전화번호는 받지 않기로 결정(12-08). 진행 상황 알림은 카카오톡 채널 친구 추가 + 앱 푸시. 채널 메시지의 동의 문구('광고·마케팅 메시지 수신')와 정보성 발송 내용의 정합성은 법무 확인 필요
- 카카오톡 채널 개설(빌드리머스 명의) 뒤 `test/flow.js`의 `KAKAO_CHANNEL`에 URL 입력. 친구 여부 실제 확인은 비즈 앱 전환 + 동의항목 승인 뒤 `kakaoFriendCheck()` 교체
