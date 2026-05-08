# 에셋 배포 가이드

이 문서는 현재 그래픽팩을 배포할 때 필요한 파일과 개발 보관용 파일을 구분하기 위한 기준입니다.

## 배포에 꼭 필요한 파일

- `assets/manifest.json`: 앱이 에셋 경로, 한글 표시명, 로드 정책, 원본 시트 버전을 확인하는 기준 파일입니다.
- `assets/png/**`: 알, 어린 생명체, 성인체 대표 그림입니다.
- `assets/spritesheets/**`: 부화와 기본 모션 재생에 필요한 스프라이트시트입니다.
- `assets/backgrounds/*.png`: `room_day`, `room_night`, `room_rain` 배경입니다.
- `assets/backgrounds/overlays/**`: 분위기 보강용 배경 오버레이입니다.
- `assets/ui/buttons/**`: 행동 버튼 그림입니다.
- `assets/ui/icons/**`: 행동과 메뉴 아이콘입니다.
- `assets/ui/panels/**`: 상태 패널, 이름표, 말풍선 패널입니다.
- `assets/ui/tutorial/**`, `assets/ui/effects/**`, `assets/ui/status-effects/**`, `assets/ui/minigames/**`: 튜토리얼, 부화/진화, 상태 반응, 미니게임용 보조 효과입니다.

## 개발과 원본 보관에만 필요한 파일

- `assets/_ai_sheets/**`: 개별 PNG와 스프라이트시트의 원본 시트입니다. 앱 실행과 초기 로드에는 필요하지 않습니다.
- `assets/style/**`: 그래픽 품질 기준, 레퍼런스, 작업 가이드입니다. 배포 런타임에는 필요하지 않습니다.
- `asset-preview.html`: 개발 QA용 미리보기 페이지입니다. 운영 빌드에 포함할 필요는 없지만, 스테이징에서는 유지하면 검수 속도가 빨라집니다.
- `tools/**`: 생성, 검증, 리포트 도구입니다. 운영 정적 에셋 번들에서는 제외해도 됩니다.

## 용량 절감 방법

- 운영 배포에서는 `assets/_ai_sheets/**`와 `assets/style/**`을 제외합니다. 두 폴더는 원본과 레퍼런스 성격이 강해 초기 로드에 도움을 주지 않습니다.
- 첫 화면은 `assets/manifest.json`, `egg_leaf`, `egg_drop`, `room_day`처럼 꼭 필요한 파일만 먼저 요청하고, 도감/결과/모션 에셋은 `lazy` 또는 `sprite-lazy` 정책을 따릅니다.
- `assets/spritesheets/**`는 모션 재생 직전에 지연 로드합니다. 첫 화면에서 전 종 스프라이트시트를 미리 받지 않습니다.
- 배경은 3종 모두 유지하되, 첫 화면에는 `room_day`만 `critical`로 둡니다.
- CDN 또는 정적 서버에서 장기 캐시를 켭니다. 파일명이 바뀌지 않는 동안은 `assetPackVersion`으로 배포 버전을 관리합니다.
- 용량 점검은 `tools/asset-size-report.ps1`로 `assets/asset-size-report.json`을 갱신한 뒤 `asset-preview.html`의 용량 경고를 확인합니다.

## 그래픽 팀 추가 요청

- 튜토리얼 손가락 포인터의 눌림/드래그 2단계 애니메이션.
- 부화 순간의 빛 번짐, 알 금 효과, 작은 파편 효과.
- 진화 순간의 빛기둥, 별가루, 짧은 화면 전환 효과.
- 도감 신규 발견 배지와 희귀 발견 배지의 강조 버전.
- 먹이, 놀기, 씻기, 재우기 행동별 작은 반응 파티클.
- 미니게임별 결과 아이콘과 성공/실패 반응 효과.
- 상태 말풍선의 감정별 변형.
- 배경별 작은 생활 소품 레이어.
- 버튼 눌림, 비활성, 강조 상태용 추가 프레임.

## 검증 기준

- `powershell -ExecutionPolicy Bypass -File .\tools\validate-assets.ps1`가 통과해야 합니다.
- `assets/manifest.json`의 `sourceSheetVersion`과 `sourceSheets`로 현재 PNG가 어떤 원본 시트 묶음에서 나왔는지 추적할 수 있어야 합니다.
- 매니페스트에 선언된 모든 `file`, `button`, `icon` 경로는 실제 파일과 일치해야 합니다.
- 앱 경로 규칙은 `assets/png`, `assets/spritesheets`, `assets/backgrounds`, `assets/ui` 하위 구조를 기준으로 유지합니다.
