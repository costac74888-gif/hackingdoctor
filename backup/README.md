# 화면 백업

| 파일 | 내용 | 기준 커밋 |
|---|---|---|
| `index_v3.16.html` | 새 화면(보상 기대 플로우) 전환 직전의 기존 화면 v3.16 전체 | 5b86c78 (2026-12-08) |

- git 태그/브랜치 `legacy-v3.16`도 같은 커밋을 가리킴(원격 푸시는 권한 제한으로 실패해 이 파일로 보관).
- 되돌리기: ① 기본값만 — `index.html`의 `UI_DEFAULT='legacy'`. ② 코드까지 — `cp backup/index_v3.16.html index.html` 뒤 커밋.
- 기기별 확인: `/?ui=legacy` 또는 `#/test/_switch`.
