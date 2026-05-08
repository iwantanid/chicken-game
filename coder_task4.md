# Coder Task 4: 미니게임 친절화, 조작감 QA, 보상 연출 강화

## 배경

사용자 피드백:

- 게임이 불친절하다.
- 보는 맛이 부족하고 루즈하다.
- 초등학생도 쉽게 배울 수 있어야 한다.

Task4 이전 보고:

- 8종 미니게임 실제 구현 완료
- 보상은 `handleMinigameResult` 한 곳에서 처리
- `recordMinigameCareEvent`로 본 게임 기록 반영
- 모바일 손가락 조작감 검증은 아직 남음

## 역할

너는 미니게임 담당이다. 이번 작업은 "미니게임을 더 친절하고, 더 재미있게, 더 보기 좋게" 만드는 것이다.

## 수정 가능 파일

- `src/data/minigames.js`
- `src/systems/minigameRewardSystem.js`
- `src/ui/screens/minigameScreen.js`
- `src/ui/components/minigameHud.js`
- `src/minigames/**`
- `styles/minigames.css`
- `tests/unit/minigameReward.test.mjs`
- `tests/unit/minigameRuntime.test.mjs`
- 필요한 새 테스트 파일

## 수정 금지 파일

- `src/ui/screens/careScreen.js`
- `src/systems/actionSystem.js`
- `src/systems/evolutionSystem.js`
- `src/assets/**`
- `assets/**`
- `styles/screens.css`

## 해야 할 일

### 1. 미니게임별 짧은 튜토리얼

각 미니게임 시작 전에 1줄 설명과 1개 시각 힌트를 제공한다.

예:

- "거품을 문질러 없애봐!"
- "초록빛일 때 톡 눌러!"
- "같은 그림을 찾아봐!"

긴 설명 금지. 게임 시작 후 바로 이해되어야 한다.

### 2. 조작감 QA

모바일 기준으로 아래를 확인하고 조정한다.

- 터치 영역이 충분히 큰가
- 드래그가 끊기지 않는가
- 320px 폭에서 요소가 너무 작지 않은가
- 실수해도 벌점 느낌이 강하지 않은가

### 3. 보상 연출 강화

미니게임 종료 화면을 더 즐겁게 만든다.

- 등급별 칭찬 문구
- 작은 별/반짝 효과
- 어떤 상태가 좋아졌는지 표시
- 본 게임으로 돌아갈 때 기대 문구

### 4. 영어 표시 제거

미니게임 화면에서 아래가 보이지 않게 한다.

- sourceAction 영어
- trait 영어
- grade만 덩그러니 표시
- placeholder 영어

ID는 내부에서만 사용한다.

### 5. 난이도 초등학생 기준 보정

특히 아래 게임은 너무 어렵지 않게 조정한다.

- `cloudJump`: 판정 구간 넓게
- `memoryCards`: 처음에는 카드 수 적게
- `clueFind`: 단서가 너무 작지 않게
- `foodCatch`: 방해물은 벌점보다 장난 요소로

## 완료 기준

- `node tools/check-js.mjs` 통과
- `node tests/run-tests.mjs` 통과
- 8종 미니게임 모두 한글 설명과 결과 문구가 있음
- 미니게임 종료가 보상처럼 느껴짐
- 내부 ID를 제외한 화면 표시 영어가 없음

## 보고 형식

```text
수정 파일:
- ...

미니게임 친절화:
- ...

보상 연출:
- ...

조작감 조정:
- ...

남은 위험:
- ...
```

