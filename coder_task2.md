# Coder Task 2: 튜토리얼 UI, 보는 맛 개선, 배경/UI 적용 강화

## 배경

사용자 피드백:

- 게임이 전체적으로 불친절하다.
- 보는 맛이 부족하고 루즈하다.
- 배경이나 UI가 아직 덜 적용된 느낌이다.
- 영어 표시명/설명은 모두 한글이어야 한다.

코디네이터가 이미 처리한 것:

- 알 선택 화면에 간단한 "처음이라면 이렇게 해봐!" 안내를 추가했다.
- 메인 육성 화면에 "지금은 이렇게 해보자" 안내를 추가했다.
- 배경 opacity를 조금 올려 실제 배경이 더 보이게 했다.
- manifest 영어 이름이 게임 콘텐츠를 덮어쓰지 못하게 했다.

## 역할

너는 UI/UX 담당이다. 이번 작업은 실제 그래픽을 더 적극적으로 화면에 적용하고, 초등학생이 자연스럽게 사용법을 익히도록 튜토리얼 UI를 예쁘게 만드는 것이다.

## 수정 가능 파일

- `index.html`
- `styles/main.css`
- `styles/screens.css`
- `styles/animations.css`
- `src/ui/render.js`
- `src/ui/screens/eggSelectScreen.js`
- `src/ui/screens/careScreen.js`
- `src/ui/screens/hatchResultScreen.js`
- `src/ui/screens/evolveResultScreen.js`
- `src/ui/screens/collectionScreen.js`
- `src/ui/components/actionButton.js`
- `src/ui/components/characterView.js`
- `src/ui/components/spriteView.js`
- `src/ui/components/statBar.js`
- `src/ui/components/wishCard.js`
- `src/ui/components/resultSummary.js`
- `src/ui/components/collectionCard.js`

## 수정 금지 파일

- `src/systems/**`
- `src/data/**`
- `src/assets/**`
- `src/minigames/**`
- `assets/**`
- `tools/**`

## 해야 할 일

### 1. 튜토리얼 UI를 게임 흐름에 녹이기

단순 설명문이 아니라 게임 안에서 자연스럽게 배우게 만든다.

필수:

- 알 선택 화면: 3단계 짧은 튜토리얼
- 첫 돌봄 화면: "먼저 먹이를 줘볼까?" 같은 안내
- 상태가 낮을 때: 해당 행동 버튼을 부드럽게 강조
- 부화/진화 직전: 화면이 기대되게 변화
- 결과 화면: 다음에 해볼 목표 제시

주의:

- 긴 글 금지
- 팝업 남발 금지
- 초등학생도 한눈에 이해 가능한 짧은 말

### 2. 보는 맛 개선

아래 연출을 추가한다.

- 캐릭터 주변 작은 반짝/잎/물방울 장식
- 행동 성공 시 버튼과 캐릭터의 짧은 반응
- 부화 결과 화면 반짝 연출 강화
- 진화 결과 화면의 빛/파티클 느낌 강화
- 도감 신규 등록 배지

CSS animation으로 충분하다. 무거운 Canvas는 쓰지 않는다.

### 3. 배경/UI 적용 강화

현재 배경이 약하게 보인다. 캐릭터를 가리지 않는 선에서 배경과 UI 에셋을 더 예쁘게 적용한다.

확인할 것:

- `room_day`, `room_night`, `room_rain` 중 적절한 배경 사용
- 상단 이름판 또는 패널 에셋 활용 가능성
- 행동 버튼 아이콘이 실제 UI 아이콘으로 잘 보이는지
- 도감 카드가 밋밋하지 않은지

### 4. 한글 표시 QA

화면에서 아래 같은 영어가 보이면 안 된다.

- Leaf Egg
- Drop Egg
- balanced
- signature
- neglect
- feed
- play
- wash
- sleep
- English description

영어 ID는 코드 내부에 남아도 된다. 화면 표시만 한글이면 된다.

### 5. 모바일 QA

아래 폭에서 확인한다.

- 320px
- 390px
- 480px

특히 미니게임 칩과 하단 행동 버튼이 눌릴 수 있어야 한다.

## 완료 기준

- `node tools/check-js.mjs` 통과
- `node tests/run-tests.mjs` 통과
- 주요 화면에서 영어 표시명/설명이 보이지 않음
- 튜토리얼 안내가 게임 흐름을 방해하지 않음
- 실제 배경/UI/캐릭터 이미지가 더 잘 보임

## 보고 형식

```text
수정 파일:
- ...

개선한 화면:
- ...

튜토리얼 UX:
- ...

보는 맛 개선:
- ...

남은 위험:
- ...
```

