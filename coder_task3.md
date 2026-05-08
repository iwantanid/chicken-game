# Coder Task 3: manifest 한글화, 에셋 적용 검증, 배포 에셋 정리

## 배경

사용자 피드백:

- 영어 이름/설명은 모두 한글이어야 한다.
- 배경이나 UI가 아직 적용 안 된 느낌이다.
- `_ai_sheets` 기준 그래픽이 적용되어야 한다.
- 보는 맛이 부족하다.

Task3 이전 보고:

- 에셋 총량 120.78MB
- 프로덕션 에셋 66.15MB
- 첫 화면 에셋 412.39KB
- MVP 필수 에셋 누락 없음

## 역할

너는 에셋/매니페스트/그래픽 검증 담당이다. 이번 작업은 manifest와 프리뷰, 검증 도구까지 한글/실제 적용 기준으로 정리하는 것이다.

## 수정 가능 파일

- `src/assets/assetManager.js`
- `src/assets/spriteRegistry.js`
- `tools/**`
- `asset-preview.html`
- `assets/manifest.json`
- `assets/asset-size-report.json`
- `assets/style/**`
- 필요 시 `assets/**` 생성 파일

## 수정 금지 파일

- `src/ui/**`
- `src/systems/**`
- `src/data/**`
- `src/minigames/**`
- `styles/**`

## 해야 할 일

### 1. manifest 표시명 한글화

`assets/manifest.json` 안의 `name`, `description`, `hint`, `label` 등 사람이 보는 값은 한글로 정리한다.

중요:

- `id`는 영어 그대로 유지
- 파일명은 영어 그대로 유지
- 화면 표시용 값만 한글화

### 2. 에셋 프리뷰 한글화

`asset-preview.html`의 제목/설명/섹션 이름/상태 문구를 한글로 바꾼다.

예:

- PNG Asset Preview -> 에셋 미리보기
- Backgrounds -> 배경
- Missing -> 누락
- Present -> 준비됨

### 3. 배경/UI 적용 검증 강화

검증 스크립트가 아래를 확인하게 한다.

- `room_day`, `room_night`, `room_rain` 존재
- UI 버튼/아이콘 8종 존재
- 패널 2종 존재
- 앱에서 쓰는 경로와 manifest 경로 일치
- `_ai_sheets` 기준 추출 결과가 최신인지 확인할 수 있는 버전값 존재

### 4. 배포 제외 제안 정리

`_ai_sheets`와 `assets/style`은 크기가 크다. 앱 초기 로드에는 필요 없으므로 배포 제외 또는 별도 보관 제안을 문서화한다.

권장 산출물:

- `assets/ASSET_DEPLOYMENT_GUIDE.md`

포함 내용:

- 배포에 꼭 필요한 폴더
- 개발/그래픽 원본으로만 필요한 폴더
- 용량 절감 방법

### 5. 보는 맛을 위한 그래픽 요청 목록 정리

그래픽 팀이 추가로 만들면 좋은 에셋 목록을 정리한다.

예:

- 튜토리얼 손가락 포인터
- 반짝 파티클
- 도감 신규 배지
- 부화 빛 효과
- 진화 빛 효과
- 미니게임별 작은 아이콘

## 완료 기준

- `powershell -ExecutionPolicy Bypass -File .\tools\validate-assets.ps1` 통과
- `node tools/check-js.mjs` 통과
- manifest/asset-preview에서 사람에게 보이는 영어가 한글화됨
- 배포 에셋 가이드가 생김

## 보고 형식

```text
수정 파일:
- ...

한글화한 에셋/manifest 항목:
- ...

배포 에셋 제안:
- ...

그래픽 팀 추가 요청:
- ...

남은 위험:
- ...
```

