# 시스템 아키텍처 문서

## 0. 목적

이 문서는 `gameplan.md`, `minigameplan.md`, 현재 `assets/` 그래픽 에셋 구조를 기준으로 모바일웹 다마고치형 수집 게임의 구현 전 시스템 아키텍처를 정의한다.

목표는 세 가지다.

1. 1차 MVP를 정적 웹앱으로 빠르게 완성한다.
2. 이미 준비된 PNG 에셋팩의 8개 알, 32개 어린 생명체, 256개 성인체 구조를 버리지 않고 확장 가능하게 둔다.
3. 미니게임 8종을 본 게임의 상태, 성장, 진화 성향과 자연스럽게 연결한다.

## 1. 핵심 방향

### 1.1 제품 정의

플레이어가 알을 고르고, 짧게 돌보고, 부화와 진화를 거쳐 성인체를 도감에 등록하는 세로형 모바일웹 육성 수집 게임이다.

기획의 핵심은 랜덤 뽑기가 아니라 플레이 기록이다. 먹이, 놀기, 씻기, 재우기, 작은 부탁, 미니게임, 오프라인 경과가 모두 생명체의 상태와 결과에 흔적을 남긴다.

### 1.2 구현 원칙

- Vanilla JavaScript ES Module 기반 정적 웹앱으로 시작한다.
- 서버, 계정, 결제, 푸시 알림은 1차 범위에서 제외한다.
- 저장은 `localStorage`를 사용하고, 저장 실패 시 메모리 저장소로 대체한다.
- 화면은 DOM과 CSS animation으로 구현한다.
- 그래픽은 현재 PNG 에셋팩을 우선 사용한다.
- 게임 규칙은 UI에서 분리해 순수 함수에 가깝게 유지한다.
- MVP 콘텐츠는 작게 열되, 데이터 모델은 전체 8계열 확장을 견딜 수 있게 설계한다.

## 2. 현재 에셋 구조 분석

### 2.1 실제 폴더 구조

```text
/
  asset-preview.html
  gameplan.md
  minigameplan.md
  architecture.md
  assets/
    manifest.json
    backgrounds/
      room_day.png
      room_night.png
      room_rain.png
    png/
      eggs/
      children/
      adults/
    spritesheets/
      eggs/
      children/
      adults/
    style/
      ai_target_quality.png
      PNG_ASSET_GUIDE.md
    ui/
      buttons/
      icons/
      panels/
  tools/
    generate-png-assets.ps1
```

### 2.2 에셋 수량

| 구분 | 수량 | 경로 |
| --- | ---: | --- |
| 알 단일 PNG | 8 | `assets/png/eggs/` |
| 어린 생명체 단일 PNG | 32 | `assets/png/children/` |
| 성인체 단일 PNG | 256 | `assets/png/adults/` |
| 알 스프라이트시트 | 16 | `assets/spritesheets/eggs/` |
| 어린 생명체 스프라이트시트 | 224 | `assets/spritesheets/children/` |
| 성인체 스프라이트시트 | 768 | `assets/spritesheets/adults/` |
| 배경 | 3 | `assets/backgrounds/` |
| UI 버튼 | 8 | `assets/ui/buttons/` |
| UI 아이콘 | 8 | `assets/ui/icons/` |
| UI 패널 | 2 | `assets/ui/panels/` |

### 2.3 매니페스트 역할

`assets/manifest.json`은 에셋팩의 기준 데이터다.

포함 정보:

- `version`
- `format`
- `frameSize`
- `eggs`
- `children`
- `adults`
- 각 항목의 `id`, `name`, `theme`, `file`

아키텍처상 매니페스트는 "그림 파일 목록"이 아니라 콘텐츠 카탈로그의 원천 데이터로 취급한다. 단, 진화 규칙, 힌트, 설명, 미니게임 보상처럼 게임 규칙에 가까운 값은 별도 데이터 모듈에서 관리한다.

### 2.4 에셋 네이밍 규칙

현재 에셋은 아래 패턴을 따른다.

```text
egg:
  assets/png/eggs/egg_{theme}.png
  assets/spritesheets/eggs/egg_{theme}_idle.png
  assets/spritesheets/eggs/egg_{theme}_hatch.png

child:
  assets/png/children/{theme}_child_{personality}.png
  assets/spritesheets/children/{theme}_child_{personality}_{motion}.png

adult:
  assets/png/adults/{theme}_{personality}_adult_{resultType}.png
  assets/spritesheets/adults/{theme}_{personality}_adult_{resultType}_{motion}.png
```

스프라이트 프레임 크기:

| 대상 | 프레임 크기 |
| --- | ---: |
| 알 | 256x256 |
| 어린 생명체 | 320x320 |
| 성인체 | 360x360 |

대부분 애니메이션은 4프레임이며, 알 부화는 6프레임이다.

## 3. 아키텍처 개요

### 3.1 레이어 구조

```mermaid
flowchart TD
  App["App Bootstrap"]
  Router["Router / Screen Controller"]
  UI["UI Components"]
  GameSystems["Game Systems"]
  MiniRuntime["Minigame Runtime"]
  Content["Content Repository"]
  Assets["Asset Manager"]
  Storage["Storage Adapter"]
  Browser["Browser APIs"]

  App --> Router
  Router --> UI
  Router --> GameSystems
  Router --> MiniRuntime
  UI --> Assets
  GameSystems --> Content
  GameSystems --> Storage
  MiniRuntime --> Content
  MiniRuntime --> Storage
  Content --> Assets
  Assets --> Browser
  Storage --> Browser
```

### 3.2 책임 분리

| 레이어 | 책임 |
| --- | --- |
| App Bootstrap | 앱 초기화, 매니페스트 로드, 저장 데이터 복구, 첫 라우팅 |
| Router | 화면 전환, 현재 화면 상태 관리, 뒤로가기 정책 |
| UI Components | 상태바, 캐릭터 뷰, 액션 버튼, 카드, 결과 패널 렌더링 |
| Game Systems | 시간, 행동, 성장, 부화, 진화, 기분, 부탁, 도감 규칙 |
| Minigame Runtime | 미니게임 시작, 플레이 세션, 점수 등급, 보상 적용 |
| Content Repository | 알, 어린 생명체, 성인체, 미니게임 데이터 조회 |
| Asset Manager | 매니페스트 기반 이미지 경로 해결, 스프라이트 재생 정보 제공 |
| Storage Adapter | `localStorage` 저장/복구, 스키마 버전, 오류 대체 저장소 |

## 4. 추천 파일 구조

```text
/
  index.html
  styles/
    main.css
    screens.css
    minigames.css
    animations.css
  src/
    main.js
    config.js
    app/
      bootstrap.js
      router.js
      events.js
    data/
      contentRepository.js
      rules.js
      minigames.js
      text.js
    assets/
      assetManager.js
      spriteRegistry.js
    systems/
      gameState.js
      timeSystem.js
      actionSystem.js
      wishSystem.js
      rhythmSystem.js
      moodSystem.js
      hatchSystem.js
      evolutionSystem.js
      collectionSystem.js
      recommendationSystem.js
      minigameRewardSystem.js
    storage/
      storageAdapter.js
      migrations.js
      schema.js
    ui/
      render.js
      screens/
        eggSelectScreen.js
        careScreen.js
        hatchResultScreen.js
        evolveResultScreen.js
        collectionScreen.js
        minigameScreen.js
      components/
        actionButton.js
        characterView.js
        spriteView.js
        statBar.js
        wishCard.js
        resultSummary.js
        collectionCard.js
        minigameHud.js
    minigames/
      registry.js
      foodCatch.js
      starFollow.js
      bubbleWash.js
      blanketSet.js
      memoryCards.js
      cloudJump.js
      seedCare.js
      clueFind.js
  assets/
    manifest.json
```

1차 구현에서는 파일 수를 줄여도 된다. 중요한 것은 시스템 경계다. 특히 `systems/`와 `ui/`를 섞지 않는 것이 이후 미니게임과 도감 확장에서 큰 차이를 만든다.

## 5. 런타임 흐름

### 5.1 앱 시작

```mermaid
sequenceDiagram
  participant Main as main.js
  participant Assets as AssetManager
  participant Content as ContentRepository
  participant Storage as StorageAdapter
  participant Router as Router

  Main->>Assets: load manifest.json
  Assets->>Content: normalized catalog 제공
  Main->>Storage: load save data
  Storage-->>Main: save or default state
  Main->>Main: applyElapsedTime
  Main->>Router: route initial screen
```

초기 화면 결정:

| 조건 | 이동 화면 |
| --- | --- |
| 저장 데이터 없음 | 알 선택 화면 |
| `currentRun.stage === "egg"` | 메인 육성 화면 |
| `currentRun.stage === "child"` | 메인 육성 화면 |
| 부화 가능 상태 | 부화 결과 화면 |
| 진화 가능 상태 | 진화 결과 화면 |
| 회차 종료 상태 | 알 선택 또는 도감 |

### 5.2 주요 상태 머신

```mermaid
stateDiagram-v2
  [*] --> Boot
  Boot --> EggSelect: currentRun 없음
  Boot --> Care: currentRun 있음
  EggSelect --> Care: 알 선택
  Care --> Minigame: 미니게임 시작
  Minigame --> Care: 결과 적용
  Care --> HatchResult: 부화 조건 만족
  HatchResult --> Care: 확인
  Care --> EvolveResult: 진화 조건 만족
  EvolveResult --> EggSelect: 다시 키우기
  EvolveResult --> Collection: 도감 보기
  Collection --> EggSelect: 새 회차
  Collection --> Care: 진행 중 회차로 복귀
```

### 5.3 행동 처리 흐름

```mermaid
flowchart TD
  Input["행동 버튼 입력"] --> Cooldown{"쿨다운 중?"}
  Cooldown -->|예| Reject["안내 문구만 표시"]
  Cooldown -->|아니오| Action["상태 변화 적용"]
  Action --> Count["행동 카운트 기록"]
  Count --> Wish["작은 부탁 판정"]
  Wish --> Rhythm["돌봄 리듬 판정"]
  Rhythm --> Mood["기분 재계산"]
  Mood --> Save["저장"]
  Save --> Progress{"단계 전환 가능?"}
  Progress -->|부화| Hatch["부화 결과 화면"]
  Progress -->|진화| Evolve["진화 결과 화면"]
  Progress -->|아니오| Render["메인 화면 갱신"]
```

## 6. 데이터 모델

### 6.1 저장 루트

`localStorage` 키:

```js
const STORAGE_KEY = "chicken-game-save-v1";
```

저장 데이터 최상위 구조:

```js
{
  version: 1,
  settings: {
    soundEnabled: false,
    reducedMotion: false
  },
  currentRun: null,
  collection: {
    discoveredEggs: [],
    discoveredChildren: [],
    discoveredAdults: [],
    completedRuns: 0,
    lastAdultId: null
  },
  meta: {
    createdAt: 0,
    updatedAt: 0
  }
}
```

### 6.2 currentRun

```js
{
  runId: "run_1776592800000",
  eggId: "egg_leaf",
  creatureId: "egg_leaf",
  stage: "egg",
  startedAt: 1776592800000,
  stageStartedAt: 1776592800000,
  lastUpdatedAt: 1776592800000,
  stats: {
    hunger: 70,
    happiness: 70,
    cleanliness: 70,
    energy: 70,
    affection: 0,
    curiosity: 0,
    growth: 0
  },
  history: {
    feedCount: 0,
    playCount: 0,
    washCount: 0,
    sleepCount: 0,
    totalActionCount: 0,
    recentActions: [],
    lastActionKey: null,
    sameActionStreak: 0
  },
  cooldowns: {
    feed: 0,
    play: 0,
    wash: 0,
    sleep: 0
  },
  fun: {
    currentWish: null,
    lastWishActionKey: null,
    lastRhythmBonusAtActionCount: 0,
    mood: "normal",
    lastFeedback: ""
  },
  minigames: {
    playedTotal: 0,
    playedById: {},
    bestGrades: {},
    traits: {
      care: 0,
      play: 0,
      rhythm: 0,
      wisdom: 0,
      sleep: 0,
      clean: 0,
      gourmet: 0,
      rare: 0
    }
  }
}
```

### 6.3 콘텐츠 엔티티

알:

```js
{
  id: "egg_leaf",
  name: "잎새알",
  theme: "leaf",
  file: "assets/png/eggs/egg_leaf.png",
  children: ["leaf_child_care", "leaf_child_play"],
  enabledInMvp: true
}
```

어린 생명체:

```js
{
  id: "leaf_child_care",
  name: "초록이",
  eggId: "egg_leaf",
  theme: "leaf",
  personality: "care",
  file: "assets/png/children/leaf_child_care.png",
  adults: {
    balanced: "leaf_care_adult_balanced",
    signature: "leaf_care_adult_lovely",
    neglect: "leaf_care_adult_neglect"
  }
}
```

성인체:

```js
{
  id: "leaf_care_adult_balanced",
  name: "초록둥이",
  childId: "leaf_child_care",
  theme: "leaf",
  personality: "care",
  resultType: "balanced",
  file: "assets/png/adults/leaf_care_adult_balanced.png",
  hint: "상태를 고르게 관리하면 만날 수 있다."
}
```

미니게임:

```js
{
  id: "foodCatch",
  name: "냠냠 먹이 받기",
  sourceAction: "feed",
  primaryStat: "hunger",
  secondaryStats: { affection: 1 },
  trait: "gourmet",
  durationSec: 20,
  recommendedFor: ["hungerLow"],
  enabledInMvp: false
}
```

## 7. 콘텐츠 전략

### 7.1 MVP와 풀 에셋팩의 차이

`gameplan.md`의 1차 MVP는 알 2종, 어린 생명체 4종, 성인체 12종을 기준으로 한다. 하지만 현재 에셋은 이미 전체 확장형 구조를 갖고 있다.

따라서 코드에서는 전체 콘텐츠를 읽되 `enabledInMvp` 또는 `contentScope`로 노출 범위를 제어한다.

```js
const CONTENT_SCOPE = "mvp";
```

| 범위 | 알 | 어린 생명체 | 성인체 |
| --- | ---: | ---: | ---: |
| MVP | 2 | 4 | 12 |
| 확장 | 8 | 32 | 256 |

### 7.2 추천 MVP 오픈 콘텐츠

MVP 기준 알:

- `egg_leaf`
- `egg_drop`

MVP 기준 어린 생명체:

- `leaf_child_care`
- `leaf_child_play`
- `drop_child_care`
- `drop_child_play`

MVP 기준 성인체:

- 각 어린 생명체마다 `balanced`, `signature`, `neglect` 3종

현재 에셋에는 `lovely`, `wild`, `wise`, `sleepy`, `gourmet`, `rare`도 존재하므로, MVP의 `signature`는 어린 생명체 성격에 맞는 대표 결과 타입으로 매핑한다.

예:

| personality | signature 후보 |
| --- | --- |
| care | `lovely` 또는 `wise` |
| play | `wild` |
| sleep | `sleepy` |
| mystery | `rare` |

## 8. 주요 시스템 설계

### 8.1 TimeSystem

책임:

- 실제 시간과 게임 내 시간 변환
- 오프라인 경과 반영
- 상태 감소 계산
- 단계별 경과 시간 계산

주요 함수:

```js
applyElapsedTime(run, now)
getGameMinutesElapsed(from, to)
getStageGameMinutes(run, now)
```

규칙:

- `TIME_SCALE = 10`
- 실제 1분은 게임 내 10분
- 오프라인 경과 반영은 최대 12시간까지만 적용
- 10초 미만 경과는 상태 감소를 생략할 수 있음

### 8.2 ActionSystem

책임:

- 먹이, 놀기, 씻기, 재우기 실행
- 쿨다운 판정
- 반복 행동 보정
- 행동 카운트 기록
- 성장 포인트 지급

주요 함수:

```js
performAction(actionKey, now)
canPerformAction(run, actionKey, now)
applyActionEffects(run, actionKey)
```

UI는 `performAction`의 결과만 보고 화면을 갱신한다.

### 8.3 WishSystem

책임:

- 작은 부탁 생성
- 부탁 완료 보상
- 오래된 부탁 교체

주요 함수:

```js
generateWish(run)
resolveWish(run, actionKey)
shouldReplaceWish(run)
```

작은 부탁은 플레이어의 다음 행동을 부드럽게 안내하는 장치다. 진화 결과를 직접 고정하지 않는다.

### 8.4 RhythmSystem

책임:

- 서로 다른 행동 3개 연속 성공 여부 판정
- 돌봄 리듬 보너스 지급

주요 함수:

```js
applyRhythmBonus(run)
getRecentSuccessfulActions(run)
```

### 8.5 MoodSystem

책임:

- 현재 상태 기반 기분 계산
- 캐릭터 표정, 말풍선, 스프라이트 상태 결정

우선순위:

```text
hungry -> sleepy -> messy -> lonely -> happy -> normal
```

스프라이트 매핑:

| mood/action | child motion |
| --- | --- |
| normal | `idle` |
| happy | `happy` |
| hungry | `sad` |
| sleepy | `sleep` |
| messy | `sad` |
| feed success | `eat` |
| play success | `play` |
| wash success | `wash` |

### 8.6 HatchSystem

책임:

- 알에서 어린 생명체로 넘어갈 수 있는지 판정
- 행동 기록 기반 어린 생명체 타입 결정

MVP 판정:

```js
careScore = feedCount + washCount + sleepCount
playScore = playCount
```

`playScore > careScore`이면 Play 타입, 아니면 Care 타입이다.

확장 판정:

- Care
- Play
- Sleep
- Mystery

### 8.7 EvolutionSystem

책임:

- 어린 생명체에서 성인체로 진화할 수 있는지 판정
- 최종 성인체 타입 결정
- 미니게임 성향을 보조 근거로 반영

MVP 우선순위:

1. Neglect
2. Balanced
3. Signature

확장 우선순위:

1. Rare 조건
2. Neglect 조건
3. 명확한 특화 타입
4. Balanced
5. 가장 강한 성향 기반 결과

### 8.8 CollectionSystem

책임:

- 발견한 어린 생명체와 성인체 등록
- 도감 수집률 계산
- 미수집 항목 실루엣 처리
- 성장 경로 표시

주요 함수:

```js
registerChild(collection, childId)
registerAdult(collection, adultId)
getCollectionCards(collection, filter)
```

### 8.9 RecommendationSystem

책임:

- 결과 화면과 도감 화면의 다음 목표 추천
- 미수집 성인체 힌트 제공

추천 순서:

1. 같은 알 계열의 미수집 성인체
2. 같은 성격 계열의 미수집 성인체
3. 전체 미수집 성인체
4. 전체 완료 메시지

### 8.10 MinigameRuntime

책임:

- 미니게임 시작
- 입력 이벤트 연결
- 점수 계산
- 등급 변환
- 보상 적용
- 본 게임으로 복귀

공통 인터페이스:

```js
{
  id: "foodCatch",
  setup(context) {},
  update(deltaMs) {},
  handleInput(event) {},
  finish() {
    return {
      score: 10,
      maxScore: 12,
      grade: "A"
    };
  }
}
```

모든 미니게임은 같은 런타임 껍질 안에서 돌아가야 한다. 개별 게임은 규칙만 다르고, HUD, 타이머, 종료, 보상 적용은 공통 처리한다.

## 9. 미니게임 아키텍처

### 9.1 미니게임 목록

| ID | 이름 | 연결 행동 | 핵심 성향 |
| --- | --- | --- | --- |
| `foodCatch` | 냠냠 먹이 받기 | 먹이 | gourmet |
| `starFollow` | 통통 별 따라가기 | 놀기 | play |
| `bubbleWash` | 뽀득뽀득 거품 씻기 | 씻기 | clean |
| `blanketSet` | 포근포근 이불 덮기 | 재우기 | sleep |
| `memoryCards` | 알록달록 기억 카드 | 놀기 | wisdom |
| `cloudJump` | 둥실둥실 구름 점프 | 놀기 | rhythm |
| `seedCare` | 반짝 씨앗 심기 | 먹이/돌봄 | care |
| `clueFind` | 비밀 발자국 찾기 | 탐색 | rare |

### 9.2 미니게임 실행 흐름

```mermaid
sequenceDiagram
  participant Care as CareScreen
  participant Runtime as MinigameRuntime
  participant Game as GameSystems
  participant Store as StorageAdapter

  Care->>Runtime: startMinigame(id, source)
  Runtime->>Runtime: setup session
  Runtime->>Runtime: play
  Runtime->>Runtime: calculate grade
  Runtime->>Game: handleMinigameResult(id, grade)
  Game->>Game: stats/growth/traits 적용
  Game->>Store: save
  Runtime->>Care: return result summary
```

### 9.3 등급과 보상

등급:

| 등급 | 의미 |
| --- | --- |
| S | 완벽 |
| A | 우수 |
| B | 보통 |
| C | 참여 |

보상은 `minigameRewardSystem`에서만 계산한다. 개별 미니게임 파일이 상태값을 직접 바꾸지 않게 한다.

이렇게 하면 미니게임별 밸런스 조정이 한 곳에서 가능하다.

### 9.4 미니게임 입력 정책

| 입력 | 사용 게임 |
| --- | --- |
| 탭 | 별 따라가기, 구름 점프, 기억 카드, 씨앗 심기, 발자국 찾기 |
| 드래그 | 먹이 받기, 이불 덮기 |
| 문지르기 | 거품 씻기 |

모든 입력은 Pointer Events로 통일한다.

```js
pointerdown
pointermove
pointerup
pointercancel
```

모바일 스크롤 방지를 위해 미니게임 영역에는 `touch-action: none`을 적용한다.

## 10. 에셋 매니저 설계

### 10.1 책임

`AssetManager`는 UI와 게임 시스템이 실제 파일 경로를 직접 알지 않아도 되게 한다.

주요 함수:

```js
loadManifest()
getEggImage(eggId)
getChildImage(childId)
getAdultImage(adultId)
getBackground(theme, mood)
getButtonImage(actionKey)
getIconImage(iconKey)
getSpriteSheet(entityId, motion)
getFrameInfo(kind)
```

### 10.2 스프라이트 재생 방식

CSS background-position 기반으로 재생한다.

예:

```css
.sprite {
  background-repeat: no-repeat;
  animation: sprite-play steps(4) 0.8s infinite;
}
```

프레임 정보는 `manifest.frameSize`와 대상 종류로 결정한다.

| 대상 | 기본 모션 | 특별 모션 |
| --- | --- | --- |
| egg | `idle` | `hatch` |
| child | `idle` | `happy`, `eat`, `play`, `wash`, `sleep`, `sad` |
| adult | `idle` | `happy`, `sleep` |

### 10.3 에셋 로드 실패 처리

이미지 로드 실패 시에도 게임 진행은 막지 않는다.

대체 규칙:

1. 스프라이트 실패 시 단일 PNG를 사용한다.
2. 단일 PNG 실패 시 CSS 플레이스홀더를 표시한다.
3. 매니페스트 로드 실패 시 최소 내장 MVP 데이터로 시작한다.

## 11. UI 아키텍처

### 11.1 화면 목록

| 화면 | 역할 |
| --- | --- |
| `eggSelect` | 알 선택과 새 회차 시작 |
| `care` | 현재 알 또는 어린 생명체 돌보기 |
| `hatchResult` | 부화 결과 표시 |
| `evolveResult` | 진화 결과와 회차 요약 |
| `collection` | 도감, 수집률, 힌트 |
| `minigame` | 미니게임 실행 |

### 11.2 공통 레이아웃

```text
┌──────────────────────┐
│ 상단: 이름, 단계, 설정 │
├──────────────────────┤
│ 상태/부탁/힌트 영역    │
├──────────────────────┤
│ 캐릭터 중심 영역       │
├──────────────────────┤
│ 피드백 말풍선          │
├──────────────────────┤
│ 하단 행동 버튼         │
└──────────────────────┘
```

메인 육성 화면에서 캐릭터가 주인공이어야 한다. 상태와 버튼은 명확하되 화면을 압도하지 않는다.

### 11.3 렌더링 방식

전체 앱은 단일 루트 엘리먼트를 사용한다.

```html
<main id="app"></main>
```

각 화면은 아래 형태의 함수로 렌더링한다.

```js
export function renderCareScreen(ctx) {
  return createElementTree;
}
```

DOM 문자열 조립을 쓰더라도 이벤트 바인딩은 화면 모듈 안에서만 한다.

### 11.4 접근성

- 모든 주요 입력은 `button` 요소를 사용한다.
- 이미지에는 `alt`를 넣는다.
- 상태바는 색상과 텍스트를 함께 제공한다.
- 미니게임 시작 전 짧은 설명을 제공한다.
- 사운드는 기본 꺼짐이다.
- 움직임 줄이기 설정이 켜져 있으면 반복 애니메이션을 줄인다.

## 12. 라우팅 설계

### 12.1 라우터 상태

```js
{
  screen: "care",
  params: {},
  previousScreen: "eggSelect"
}
```

정적 웹앱이므로 URL 라우팅은 필수가 아니다. MVP에서는 메모리 라우터로 충분하다. 추후 공유 가능한 도감 링크가 필요하면 hash 라우팅을 추가한다.

### 12.2 뒤로가기 정책

| 현재 화면 | 뒤로가기 |
| --- | --- |
| 알 선택 | 동작 없음 |
| 메인 육성 | 도감에서 온 경우 도감, 아니면 동작 없음 |
| 부화 결과 | 막음 |
| 진화 결과 | 막음 |
| 도감 | 진행 중 회차가 있으면 메인, 없으면 알 선택 |
| 미니게임 | 일시정지 확인 후 메인 |

결과 화면은 판정과 저장이 얽혀 있으므로 뒤로가기로 되돌리지 않는다.

## 13. 저장과 마이그레이션

### 13.1 저장 시점

저장은 아래 상황에서 즉시 실행한다.

- 새 회차 생성
- 행동 성공
- 작은 부탁 완료 또는 교체
- 돌봄 리듬 발동
- 미니게임 결과 적용
- 부화 결과 확정
- 진화 결과 확정
- 도감 등록
- 설정 변경

### 13.2 저장 어댑터

```js
saveGame(data)
loadGame()
clearGame()
safeParse(raw)
migrateSave(data)
```

`localStorage` 접근 실패 시:

- 메모리 저장소로 대체
- 화면 상단에 짧게 안내
- 게임 진행은 유지

### 13.3 마이그레이션

저장 데이터에는 `version`을 둔다. 구조 변경 시 `migrations.js`에서 순차 변환한다.

예:

```js
const migrations = {
  1: save => save,
  2: save => ({
    ...save,
    collection: {
      ...save.collection,
      discoveredEggs: save.collection.discoveredEggs ?? []
    }
  })
};
```

## 14. 오류 처리

### 14.1 존재하지 않는 콘텐츠 ID

저장 데이터가 현재 콘텐츠와 맞지 않을 수 있다.

처리:

1. 콘솔에 경고를 남긴다.
2. 해당 회차를 강제로 지우기보다 복구 가능한 기본값을 찾는다.
3. 복구 불가 시 `currentRun = null`로 두고 도감은 유지한다.

### 14.2 매니페스트 오류

`assets/manifest.json` 로드 실패:

- 최소 MVP 내장 데이터로 시작
- 이미지에는 CSS 플레이스홀더 사용
- 사용자에게 "일부 그림을 불러오지 못했어" 안내

### 14.3 미니게임 중단

미니게임 중 새로고침이나 화면 이탈이 발생하면 플레이 결과는 저장하지 않는다. 이미 적용된 본 게임 상태를 되돌리는 복잡한 롤백은 만들지 않는다.

## 15. 설정과 상수

`src/config.js`에 둔다.

```js
export const CONFIG = {
  storageKey: "chicken-game-save-v1",
  contentScope: "mvp",
  timeScale: 10,
  maxOfflineRealMinutes: 720,
  minigamesEnabled: true,
  defaultDifficulty: "easy",
  maxContentWidth: 480
};
```

밸런스 값은 `data/rules.js`로 분리한다.

```js
export const ACTION_RULES = {};
export const GROWTH_RULES = {};
export const EVOLUTION_RULES = {};
export const MINIGAME_REWARD_RULES = {};
```

## 16. 데이터 흐름 예시

### 16.1 새 회차 생성

```text
EggSelectScreen
  -> createNewRun(eggId)
  -> generateWish(run)
  -> saveGame()
  -> route("care")
```

### 16.2 먹이 행동

```text
CareScreen button(feed)
  -> performAction("feed")
  -> resolveWish()
  -> applyRhythmBonus()
  -> resolveMood()
  -> canHatch() 또는 canEvolve()
  -> saveGame()
  -> route(nextScreen)
```

### 16.3 미니게임 완료

```text
MinigameScreen finish
  -> calculateMinigameGrade()
  -> handleMinigameResult()
  -> update minigame traits
  -> resolveMood()
  -> saveGame()
  -> route("care")
```

### 16.4 진화 완료

```text
CareScreen
  -> canEvolve()
  -> decideAdult()
  -> registerAdult()
  -> currentRun = null
  -> saveGame()
  -> route("evolveResult")
```

## 17. 테스트 전략

### 17.1 순수 로직 테스트 대상

우선 브라우저 없이 테스트 가능한 함수부터 분리한다.

- `applyElapsedTime`
- `performAction`
- `decideChild`
- `decideAdult`
- `generateWish`
- `applyRhythmBonus`
- `resolveMood`
- `calculateMinigameGrade`
- `handleMinigameResult`
- `getRecommendedCollectionTarget`

### 17.2 수동 시나리오

`gameplan.md`의 완료 기준을 그대로 수동 체크리스트로 사용한다.

핵심 시나리오:

- Care 부화
- Play 부화
- Balanced 진화
- Neglect 진화
- 저장 유지
- 도감 등록
- 작은 부탁 완료
- 돌봄 리듬 발동
- 기분 변화
- 다음 목표 추천
- 미니게임 결과 보상 적용

### 17.3 에셋 검증

- `asset-preview.html`로 대표 에셋 확인
- 주요 화면에서 알, 어린 생명체, 성인체 단일 PNG 로드 확인
- 스프라이트시트 프레임 크기와 CSS steps 확인
- 이미지 로드 실패 시 플레이스홀더 확인

## 18. 구현 단계

### 18.1 1단계: 앱 뼈대

- `index.html`, CSS 기본 레이아웃
- `main.js`, `bootstrap.js`, `router.js`
- `storageAdapter.js`
- `assetManager.js`
- `contentRepository.js`

### 18.2 2단계: 한 회차 흐름

- 알 선택
- 새 회차 생성
- 메인 육성 화면
- 행동 처리
- 저장 유지
- 시간 경과

### 18.3 3단계: 결과와 도감

- 부화 판정
- 부화 결과 화면
- 진화 판정
- 진화 결과 화면
- 도감 등록과 도감 화면

### 18.4 4단계: 재미 장치

- 작은 부탁
- 돌봄 리듬
- 기분 변화
- 다음 목표 추천

### 18.5 5단계: 미니게임 런타임

- 공통 미니게임 화면
- 등급과 보상 시스템
- 첫 미니게임 `bubbleWash`
- 이후 우선순위대로 8종 확장

### 18.6 6단계: 에셋과 애니메이션 polish

- 스프라이트 재생
- 행동별 모션 연결
- 배경 시간대와 기분 연결
- 버튼과 패널 PNG 적용

## 19. 주요 설계 결정

### 19.1 매니페스트는 읽되 규칙은 코드 데이터로 둔다

`assets/manifest.json`은 에셋과 기본 이름의 원천이다. 하지만 게임 규칙, 힌트, 진화 밸런스는 별도 데이터로 둔다. 이렇게 해야 에셋 재생성이나 파일 구조 변경이 게임 밸런스를 흔들지 않는다.

### 19.2 미니게임은 본 게임 상태를 직접 수정하지 않는다

개별 미니게임은 점수만 반환한다. 보상 적용은 `minigameRewardSystem`이 담당한다. 이 구조가 있어야 8종 미니게임의 밸런스를 일관되게 잡을 수 있다.

### 19.3 결과 화면은 되돌릴 수 없는 저장 지점이다

부화와 진화는 도감과 회차 상태를 바꾸므로 결과 화면 진입 시점에 확정한다. 뒤로가기로 결과를 반복 재판정하지 않는다.

### 19.4 MVP는 작게 열고 확장은 플래그로 연다

현재 에셋은 이미 대형 콘텐츠팩이지만, 첫 구현은 `egg_leaf`, `egg_drop` 중심으로 닫아둔다. 이후 `contentScope`를 바꾸거나 콘텐츠 플래그를 조정해 확장한다.

### 19.5 실패는 발견으로 표현한다

Neglect, 낮은 점수, 미니게임 C등급 모두 실패가 아니라 다른 성격과 다른 기록으로 표현한다. 대상 유저가 초등학생이므로 처벌형 표현을 피한다.

## 20. 리스크와 대응

| 리스크 | 대응 |
| --- | --- |
| 에셋 수가 많아 초기 로드가 느려짐 | 첫 화면에 필요한 에셋만 프리로드, 나머지는 지연 로드 |
| 매니페스트와 실제 파일 불일치 | 로드 실패 fallback, 개발 중 에셋 검증 스크립트 추가 |
| 미니게임 보상이 본 게임 밸런스를 무너뜨림 | 보상 횟수 제한, 보상 시스템 중앙화 |
| localStorage 데이터가 깨짐 | 스키마 버전, safe parse, 복구 루틴 |
| 화면 전환 중 중복 저장 | 라우터에서 결과 화면 진입을 idempotent하게 처리 |
| 어린 유저가 규칙을 이해하지 못함 | 한 줄 설명, 큰 버튼, 실패 벌점 제거 |
| 스프라이트 CSS가 복잡해짐 | `spriteView` 컴포넌트로 프레임 크기와 steps를 캡슐화 |

## 21. 완성 기준

아키텍처 관점의 완성 기준은 아래와 같다.

- 앱 시작부터 알 선택, 육성, 부화, 진화, 도감까지 한 회차가 끊기지 않는다.
- 게임 규칙이 UI 파일에 흩어져 있지 않다.
- 에셋 경로가 화면 코드에 하드코딩되지 않는다.
- 저장 데이터는 버전과 복구 정책을 가진다.
- 미니게임은 공통 런타임과 보상 시스템으로 연결된다.
- MVP 콘텐츠와 확장 콘텐츠를 플래그로 분리할 수 있다.
- 초등학생도 짧게 이해할 수 있는 UX 원칙이 코드 구조에 반영된다.

