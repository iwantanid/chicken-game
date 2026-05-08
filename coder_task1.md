# Coder Task 1: 한글 콘텐츠, 튜토리얼 흐름, 게임 규칙 안내 보강

## 배경

사용자 추가 요청:

1. 영어로 보이는 이름/설명은 전부 한글로 바꾼다.
2. 초등학생에게 친근한 문체를 쓴다.
3. 게임이 불친절하므로 간단한 튜토리얼 또는 스스로 배울 수 있는 흐름을 만든다.
4. 보는 맛이 부족하므로 결과/피드백/도감 목표가 더 기대되게 만든다.

코디네이터가 이미 처리한 것:

- 기존 task md 파일은 `task_archive/<날짜시간>/`에 복사 보관했다.
- `contentRepository`에서 manifest의 영어 `name/description/hint`가 fallback 한글 문구를 덮어쓰지 못하게 했다.
- 알 선택 화면과 메인 육성 화면에 간단한 안내 패널을 추가했다.
- 관련 테스트를 추가했다.

## 역할

너는 코어 콘텐츠와 게임 플로우 담당이다. 이번 작업은 코드 규칙을 크게 바꾸기보다, 게임이 초등학생에게 친절하게 읽히고 스스로 다음 행동을 알 수 있도록 데이터/문구/상태 흐름을 보강하는 것이다.

## 수정 가능 파일

- `src/data/contentSeed.js`
- `src/data/contentRepository.js`
- `src/data/rules.js`
- `src/data/text.js`
- `src/systems/gameState.js`
- `src/systems/actionSystem.js`
- `src/systems/wishSystem.js`
- `src/systems/recommendationSystem.js`
- `src/systems/minigameRewardSystem.js`는 Task4와 충돌 가능성이 있으니 꼭 필요할 때만 최소 수정
- `tests/unit/content.test.mjs`
- `tests/unit/actionSystem.test.mjs`
- 필요한 새 테스트 파일

## 수정 금지 파일

- `src/ui/**`
- `styles/**`
- `src/assets/**`
- `assets/**`
- `tools/**`

## 해야 할 일

### 1. 모든 표시명/설명 한글화 최종 점검

아래 값이 UI에 노출될 때 영어가 나오지 않게 한다.

- 알 이름과 설명
- 어린 생명체 이름과 설명
- 성인체 이름, 설명, 힌트
- 결과 카테고리 문구
- 추천 도감 목표 문구
- 행동 피드백 문구
- 미니게임 보상 피드백 문구

문체 기준:

- 초등학생이 이해할 수 있는 짧은 문장
- 혼내지 않기
- "실패" 대신 "다른 모습", "새로운 발견"으로 표현
- 너무 유치하지 않게 따뜻한 말투

### 2. 튜토리얼 흐름 데이터 설계

UI 담당이 쉽게 쓸 수 있도록 튜토리얼 상태/문구 데이터를 제공한다.

권장 API:

```js
getTutorialHint(run, collection)
getNextRecommendedAction(run)
getCareGoalText(run)
```

예시 반환:

```js
{
  title: "처음 돌보기",
  text: "먹이, 놀기, 씻기, 재우기를 하나씩 해보자.",
  actionKey: "feed"
}
```

### 3. 게임 흐름 친절화

플레이어가 막히지 않도록 아래 상황별 안내를 제공한다.

- 알 선택 직후
- 행동 0회
- 행동 1~2회
- 부화 직전
- 어린 생명체 첫 진입
- 성장 포인트가 낮을 때
- 진화 직전
- 진화 결과 후 다음 목표

### 4. 보는 맛을 위한 보상 문구 개선

실제 그래픽 연출은 Task2/그래픽팀 영역이지만, 시스템 쪽에서는 아래 문구 데이터를 준비한다.

- 부화 기대 문구
- 진화 기대 문구
- 도감 신규 등록 문구
- 미니게임 등급별 칭찬 문구
- 리듬 보너스 문구 여러 개

### 5. 테스트

반드시 테스트를 추가하거나 갱신한다.

- manifest 영어 이름이 UI 콘텐츠를 덮지 않음
- 튜토리얼 힌트가 주요 상태에 맞게 나옴
- 추천 행동이 낮은 상태와 연결됨
- 결과/힌트 문구가 비어 있지 않음

## 완료 기준

- `node tools/check-js.mjs` 통과
- `node tests/run-tests.mjs` 통과
- UI에 표시될 콘텐츠에서 영어 이름/설명이 나오지 않음
- Task2가 사용할 수 있는 튜토리얼/안내 API가 있음

## 보고 형식

```text
수정 파일:
- ...

완료한 것:
- ...

새 튜토리얼/안내 API:
- ...

남은 위험:
- ...

Task2/Task4에게 요청:
- ...
```

