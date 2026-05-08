# 모바일웹 다마고치형 수집 게임 상세 기획서

## 0. 문서 목적

이 문서는 개발자가 추가 기획 질문 없이 1차 MVP를 완성할 수 있도록 게임 규칙, 화면 동작, 데이터 구조, 판정 로직, 저장 방식, 완료 기준을 확정한 구현용 기획서다.

기존 방향성은 "귀여운 알을 고르고, 짧게 돌보고, 다른 결과를 발견해 도감에 채우는 모바일웹 육성 수집 게임"이다. 본 문서에서는 1차 MVP 기준으로 콘텐츠 수와 판정값을 줄이고, 확장 가능한 구조를 유지한다.

## 1. 1차 MVP 확정 범위

### 1.1 한 줄 정의

플레이어가 알 2종 중 하나를 선택해 돌보고, 어린 생명체로 부화시킨 뒤, 성인체로 진화시켜 도감에 등록하는 세로형 모바일웹 게임.

### 1.2 확정 스택

1차 MVP는 빌드 도구 없이 동작하는 정적 웹앱으로 구현한다.

- HTML: `index.html`
- CSS: `styles/main.css`
- JavaScript: ES Module 기반 Vanilla JS
- 저장소: 브라우저 `localStorage`
- 렌더링: DOM + CSS animation
- 그래픽: 초기에는 SVG 또는 PNG 에셋. 에셋이 없으면 CSS 기반 단순 캐릭터 플레이스홀더 사용 가능
- 서버, 로그인, 결제, 푸시 알림은 제외

React, PixiJS, 서버 저장은 2차 이후 검토한다. 1차 MVP에서는 도입하지 않는다.

### 1.3 MVP 콘텐츠 수량

| 구분 | 수량 | 확정 항목 |
| --- | ---: | --- |
| 알 | 2종 | `egg_leaf`, `egg_drop` |
| 어린 생명체 | 알마다 2종, 총 4종 | Care 타입, Play 타입 |
| 성인체 | 어린 생명체마다 3종, 총 12종 | Balanced, Signature, Neglect |
| 기본 행동 | 4개 | 먹이, 놀기, 씻기, 재우기 |
| 재미 장치 | 4종 | 작은 부탁, 돌봄 리듬, 기분 변화, 도감 목표 |
| 미니게임 | MVP 4종, 전체 기획 8종 | 행동 연계형 짧은 놀이 |
| 화면 | 6개 | 시작/알 선택, 메인 육성, 미니게임, 부화 결과, 진화 결과, 도감 |

### 1.4 MVP에서 제외하는 것

- 8종 알 전체
- 256종 성인체 전체
- 간식, 쓰다듬기, 아이템, 재화, 방 꾸미기
- 분기형 선택 이벤트 시스템
- 웹 푸시 알림
- 계정 저장
- 복잡한 물리 엔진형 미니게임
- 실제 배포용 밸런싱

제외 항목은 코드 구조상 나중에 추가할 수 있게 슬롯만 남긴다.

## 2. 게임 흐름

### 2.1 신규 유저 흐름

1. 사용자가 처음 접속한다.
2. `localStorage`에 저장된 진행 중 회차가 없으면 알 선택 화면을 표시한다.
3. 사용자가 알을 선택한다.
4. 새 회차를 생성하고 메인 육성 화면으로 이동한다.
5. 사용자가 행동 버튼을 눌러 알을 돌본다.
6. 상태, 부탁, 성장 단계에 따라 미니게임 이벤트가 뜨면 사용자가 선택해 짧은 놀이를 할 수 있다.
7. 미니게임 결과가 상태, 성장 포인트, 성향 기록에 반영된다.
8. 부화 조건을 만족하면 부화 결과 화면을 표시한다.
9. 확인 버튼을 누르면 어린 생명체 메인 육성 화면으로 이동한다.
10. 어린 생명체를 돌본다.
11. 진화 조건을 만족하면 성인체 결과 화면을 표시한다.
12. 성인체를 도감에 등록하고 현재 회차를 종료한다.
13. 사용자는 다시 키우기 또는 도감 보기를 선택한다.

### 2.2 재접속 흐름

1. 앱 시작 시 저장 데이터를 읽는다.
2. 진행 중 회차가 있으면 `lastUpdatedAt` 기준으로 경과 시간을 계산한다.
3. 경과 시간에 따른 상태 감소를 반영한다.
4. 메인 육성 화면에 현재 생명체와 상태를 표시한다.
5. 오프라인 경과가 5분 이상이면 화면 상단 또는 말풍선으로 짧게 안내한다.

안내 문구 예시:

- "잠깐 사이에 배가 조금 고파졌어."
- "푹 쉬고 기다리고 있었어."
- "다시 만나서 기뻐!"

### 2.3 회차 종료 기준

성인체로 진화하면 해당 회차는 즉시 종료된다.

- `currentRun`은 `null`로 저장한다.
- `collection.discoveredAdults`에 성인체 ID를 추가한다.
- `collection.discoveredChildren`에 어린 생명체 ID를 추가한다.
- `collection.completedRuns`를 1 증가시킨다.
- 결과 화면에서 사용자가 다시 키우기를 누르면 알 선택 화면으로 이동한다.

### 2.4 재미 강화 목표

1차 MVP의 재미는 단순히 버튼을 눌러 수치를 채우는 데서 끝나면 약하다. 플레이어가 매 접속마다 "이번에는 뭘 해주면 좋을까?", "이 행동이 결과에 어떤 흔적을 남길까?", "다음에는 다른 결과를 볼 수 있을까?"를 느껴야 한다.

MVP에는 아래 4개 재미 장치를 반드시 포함한다.

| 장치 | 역할 | 구현 난이도 |
| --- | --- | --- |
| 작은 부탁 | 다음 행동 목표를 제시해 막막함을 줄임 | 낮음 |
| 돌봄 리듬 | 같은 행동 반복보다 다양한 돌봄을 유도 | 낮음 |
| 기분 변화 | 생명체가 살아 있는 것처럼 반응 | 낮음 |
| 도감 목표 | 다음 회차를 시도할 이유 제공 | 중간 |

### 2.5 재미 장치 상세

#### 작은 부탁

생명체는 현재 상태나 성격에 따라 작은 부탁을 하나 가진다. 부탁은 화면에 짧게 표시되는 미니 목표다.

예시:

- "배가 꼬르륵해. 먹이를 한 번 줄까?"
- "몸이 찝찝한가 봐. 씻겨주면 좋아할 것 같아."
- "오늘은 뛰어놀고 싶대."
- "졸린 눈이야. 재워주면 편해질 거야."

규칙:

- 새 회차 시작 시 1개 생성한다.
- 부탁을 완료하면 즉시 보상을 지급하고 새 부탁을 생성한다.
- 같은 부탁이 연속으로 나오지 않게 한다.
- 부탁은 행동 3회가 지나도 완료하지 않으면 다른 부탁으로 교체한다.
- 부화 또는 진화 직전에는 새 부탁을 생성하지 않는다.

보상:

| 단계 | 보상 |
| --- | --- |
| 알 | `affection +6`, 해당 행동 카운트 정상 증가 |
| 어린 생명체 | `affection +6`, `growth +8` |

부탁은 진화 결과를 직접 강제하지 않는다. 대신 플레이어가 자연스럽게 다양한 행동을 하게 만드는 안내 역할을 한다.

#### 돌봄 리듬

서로 다른 행동 3개를 연속으로 성공하면 돌봄 리듬 보너스가 발동한다.

예:

- 먹이 -> 놀기 -> 씻기: 발동
- 놀기 -> 씻기 -> 재우기: 발동
- 먹이 -> 먹이 -> 놀기: 발동 안 함

보상:

- `happiness +5`
- `affection +5`
- 어린 생명체 단계라면 `growth +6`
- 화면에 1초 동안 "리듬이 좋아!" 표시

발동 제한:

- 쿨다운으로 실패한 행동은 리듬 계산에 포함하지 않는다.
- 리듬 보너스는 같은 3개 행동 묶음마다 1회만 지급한다.
- 게임 밸런스가 너무 빨라지면 `growth +6`만 낮추면 된다.

#### 기분 변화

생명체는 상태값에 따라 `mood`를 가진다. `mood`는 말풍선, 표정, 대기 애니메이션, 결과 요약에 사용한다.

| mood | 조건 | 화면 표현 |
| --- | --- | --- |
| `happy` | 핵심 상태 4개가 모두 60 이상 | 활짝 웃음, 통통 튐 |
| `hungry` | `hunger < 30` | 축 처짐, 꼬르륵 말풍선 |
| `lonely` | `happiness < 30` | 시무룩한 표정 |
| `messy` | `cleanliness < 30` | 먼지 이펙트 |
| `sleepy` | `energy < 30` | 눈꺼풀, `Zzz` |
| `normal` | 위 조건 없음 | 기본 대기 |

우선순위는 `hungry -> sleepy -> messy -> lonely -> happy -> normal` 순서다. 여러 조건이 동시에 맞으면 앞선 mood를 사용한다.

#### 도감 목표

도감 화면은 단순 수집 목록이 아니라 다음 시도의 목표를 제시해야 한다.

규칙:

- 미수집 성인체 카드에는 힌트 1개를 표시한다.
- 결과 화면에서는 "다음에 노려볼 수 있는 친구" 1개를 추천한다.
- 추천 대상은 같은 알 계열의 미수집 성인체 중 하나다.
- 모든 같은 알 계열 성인체를 수집했다면 다른 알 계열 미수집 성인체를 추천한다.

추천 문구 예시:

- "다음에는 더 균형 있게 돌보면 새로운 모습이 나올지도 몰라."
- "이번보다 더 자주 놀아주면 활발한 친구를 만날 수 있어."
- "조금 방치해도 다른 매력이 발견될 수 있어."

도감 목표는 정답 공개가 아니라 방향성만 제공한다.

## 3. 시간과 성장 규칙

### 3.1 시간 단위

내부 계산은 모두 밀리초 timestamp로 저장하고, 게임 로직에서는 `gameMinutes`로 변환해 사용한다.

MVP 기본값:

```js
const TIME_SCALE = 10;
```

의미:

- 실제 1분 = 게임 내 10분
- 실제 3분 = 게임 내 30분
- 실제 12분 = 게임 내 120분

개발 중 빠른 테스트가 필요하면 `TIME_SCALE = 60`으로 바꿔 실제 1분을 게임 내 1시간처럼 처리할 수 있어야 한다. 이 값은 `src/config.js`에 둔다.

### 3.2 오프라인 경과 제한

재접속 시 너무 큰 상태 하락을 막기 위해 오프라인 경과 반영은 최대 12시간까지만 적용한다.

```js
const MAX_OFFLINE_REAL_MINUTES = 720;
```

실제 12시간 이상 접속하지 않았더라도 상태 감소 계산에는 실제 12시간까지만 사용한다.

### 3.3 성장 단계별 기간

MVP에서는 한 회차를 짧게 검증할 수 있어야 하므로 다음 값을 사용한다.

| 단계 | 자동 성장 기준 | 행동 기반 성장 기준 |
| --- | ---: | ---: |
| 알 -> 어린 생명체 | 게임 내 30분 | 행동 6회 이상 |
| 어린 생명체 -> 성인체 | 게임 내 120분 | 성장 포인트 100 이상 |

둘 중 하나라도 만족하면 다음 단계로 넘어간다.

예:

- 알을 고른 뒤 실제 3분이 지나면 부화 가능
- 알 단계에서 행동을 6번 하면 시간과 무관하게 부화 가능
- 어린 생명체 단계에서 실제 12분이 지나면 진화 가능
- 행동으로 성장 포인트가 100 이상이면 시간과 무관하게 진화 가능

### 3.4 성장 포인트

어린 생명체 단계에서 행동할 때마다 성장 포인트가 증가한다.

| 행동 | 성장 포인트 |
| --- | ---: |
| 먹이 | +12 |
| 놀기 | +14 |
| 씻기 | +10 |
| 재우기 | +8 |

성장 포인트는 `0-100` 범위로 저장한다. 100을 초과하면 100으로 고정한다.

## 4. 상태 수치

### 4.1 기본 상태값

| 키 | 범위 | 초기값 | 의미 |
| --- | ---: | ---: | --- |
| `hunger` | 0-100 | 70 | 포만감. 낮을수록 배고픔 |
| `happiness` | 0-100 | 70 | 기분. 낮을수록 우울함 |
| `cleanliness` | 0-100 | 70 | 청결. 낮을수록 더러움 |
| `energy` | 0-100 | 70 | 기력. 낮을수록 졸림 |
| `affection` | 0-100 | 0 | 누적 애정 |
| `curiosity` | 0-100 | 0 | 놀이와 탐색 성향 |
| `growth` | 0-100 | 0 | 어린 생명체 단계 성장 포인트 |

모든 수치는 변경 후 반드시 `0-100` 사이로 clamp한다.

### 4.2 핵심 상태 평균

진화 판정에 사용하는 핵심 상태 평균은 아래 4개 수치만 사용한다.

```js
coreAverage = average(hunger, happiness, cleanliness, energy)
```

`affection`, `curiosity`, `growth`는 평균에 포함하지 않는다.

### 4.3 시간 경과 감소

시간 경과는 게임 내 10분 단위로 계산한다.

| 수치 | 게임 내 10분당 변화 |
| --- | ---: |
| `hunger` | -4 |
| `happiness` | -2 |
| `cleanliness` | -3 |
| `energy` | -3 |

알 단계에서도 동일하게 감소한다. 단, 알 단계에서는 상태가 0이 되어도 부화나 진행이 막히지 않는다.

### 4.4 행동 효과

MVP 기본 행동은 4개다.

| 행동 키 | 버튼 라벨 | 상태 변화 | 카운트 키 | 쿨다운 |
| --- | --- | --- | --- | ---: |
| `feed` | 먹이 | `hunger +25`, `affection +4`, `energy -3` | `feedCount` | 5초 |
| `play` | 놀기 | `happiness +20`, `curiosity +8`, `energy -10`, `affection +3` | `playCount` | 8초 |
| `wash` | 씻기 | `cleanliness +30`, `happiness -3`, `affection +2` | `washCount` | 10초 |
| `sleep` | 재우기 | `energy +35`, `happiness +4` | `sleepCount` | 20초 |

행동 버튼을 누를 때 쿨다운 중이면 행동을 실행하지 않고 짧은 안내만 표시한다.

쿨다운 문구 예시:

- "조금만 기다려줘."
- "방금 했어!"
- "아직 쉬는 중이야."

### 4.5 행동별 감정 반응

각 행동은 수치 변화 외에도 짧은 감정 반응을 남긴다. 이 반응은 말풍선과 결과 화면의 "가장 기억에 남는 돌봄"에 사용한다.

| 행동 | 즉시 반응 | 누적 인상 |
| --- | --- | --- |
| 먹이 | "맛있게 먹었어!" | 든든함 |
| 놀기 | "신나게 놀았어!" | 활발함 |
| 씻기 | "반짝반짝해졌어!" | 산뜻함 |
| 재우기 | "포근하게 쉬는 중이야." | 편안함 |

누적 인상은 가장 많이 실행한 행동으로 결정한다. 결과 화면에서 아래처럼 보여준다.

예:

- "이번 아이는 든든한 돌봄을 가장 많이 기억해."
- "이번 아이는 활발하게 놀았던 시간을 가장 좋아했어."

### 4.6 행동 과잉 보정

같은 행동만 반복해도 게임이 깨지지 않게 아래 보정을 적용한다.

- 같은 행동을 연속 4회 이상 실행하면 4회째부터 해당 행동의 긍정 효과를 50%만 적용한다.
- 연속 행동 카운트는 다른 행동을 실행하면 1로 초기화된다.
- 쿨다운으로 거절된 행동은 연속 행동에 포함하지 않는다.

예:

- 먹이, 먹이, 먹이까지는 `hunger +25`
- 4번째 먹이는 `hunger +13`

## 5. 미니게임과 이벤트 시스템

### 5.1 미니게임의 역할

미니게임은 메인 행동을 대체하는 별도 모드가 아니라, `먹이`, `놀기`, `씻기`, `재우기`를 초등학생이 더 재미있게 느끼도록 만드는 짧은 놀이 이벤트다.

핵심 목표:

- 설명 없이 3초 안에 이해된다.
- 한 판은 10-30초 안에 끝난다.
- 실패해도 혼나지 않고 참여 보상을 받는다.
- 결과가 상태, 성장, 부화, 진화, 도감 힌트에 흔적을 남긴다.
- 무조건 강제로 뜨지 않고 플레이어가 선택해서 시작한다.

### 5.2 MVP 미니게임 범위

`minigameplan.md`에는 8종이 정의되어 있다. 본 게임 1차 MVP에서는 구현 난이도와 행동 연결성을 기준으로 4종을 우선 포함하고, 나머지 4종은 2차 확장으로 둔다.

| 구분 | 미니게임 ID | 이름 | 연결 행동 | 핵심 성향 | MVP 포함 |
| --- | --- | --- | --- | --- | --- |
| 먹이 | `foodCatch` | 냠냠 먹이 받기 | `feed` | `gourmet` | 포함 |
| 놀기 | `starFollow` | 통통 별 따라가기 | `play` | `play` | 포함 |
| 씻기 | `bubbleWash` | 뽀득뽀득 거품 씻기 | `wash` | `clean` | 포함 |
| 재우기 | `blanketSet` | 포근포근 이불 덮기 | `sleep` | `sleep` | 포함 |
| 놀기 | `memoryCards` | 알록달록 기억 카드 | `play` | `wisdom` | 2차 |
| 놀기 | `cloudJump` | 둥실둥실 구름 점프 | `play` | `rhythm` | 2차 |
| 돌봄 | `seedCare` | 반짝 씨앗 심기 | `feed` | `care` | 2차 |
| 탐색 | `clueFind` | 비밀 발자국 찾기 | `play` | `rare` | 2차 |

2차 미니게임도 데이터 구조에는 미리 등록할 수 있다. 단, 화면에서는 `enabled: false`이면 노출하지 않는다.

### 5.3 미니게임 시작 이벤트

미니게임은 아래 이벤트 중 하나로 제안된다. 모든 이벤트는 화면을 막는 팝업이 아니라 메인 육성 화면의 "놀이 카드"로 표시한다.

| 이벤트 ID | 발생 조건 | 제안 방식 | 추천 미니게임 |
| --- | --- | --- | --- |
| `need_help` | 핵심 상태 중 하나가 45 미만 | "도와주는 놀이를 해볼까?" | 낮은 상태와 연결된 미니게임 |
| `wish_play` | 작은 부탁과 같은 행동의 미니게임이 있음 | "부탁을 놀이로 해볼래?" | 부탁 행동과 연결된 미니게임 |
| `growth_moment` | 알 단계 행동 3회째 또는 어린 생명체 `growth >= 50` 최초 달성 | "조금 특별한 놀이 시간이야!" | 현재 생명체 성격에 맞는 미니게임 |
| `return_bonus` | 실제 30분 이상 오프라인 후 재접속 | "기다린 만큼 같이 놀까?" | 가장 낮은 상태를 회복하는 미니게임 |
| `collection_hint` | 도감 추천 목표가 있고 연결 성향이 있음 | "다음 친구 힌트 놀이를 해볼까?" | 추천 목표 성향과 연결된 미니게임 |

발생 제한:

- 동시에 1개 이벤트만 표시한다.
- 미니게임 이벤트를 닫으면 같은 이벤트는 성공 행동 2회 이후 다시 제안할 수 있다.
- 부화 또는 진화 조건을 이미 만족했다면 미니게임 이벤트를 표시하지 않고 결과 화면으로 이동한다.
- 한 회차에서 미니게임 제안은 최대 8회까지만 자동 표시한다.
- 사용자가 직접 행동 버튼 옆 게임 아이콘을 누르는 것은 제한하지 않는다.

초등학생 재미 기준:

- 이벤트 문구는 "해야 해"가 아니라 "해볼래?"로 쓴다.
- 실패, 손해, 위험 같은 표현을 쓰지 않는다.
- 결과가 낮아도 캐릭터가 고마워하는 반응을 보여준다.
- 미니게임 시작 전 규칙은 한 줄만 보여준다.

### 5.4 상태별 추천 미니게임

| 조건 | 추천 미니게임 | 이유 |
| --- | --- | --- |
| `hunger < 45` | 냠냠 먹이 받기 | 배고픔 해결이 즉시 이해됨 |
| `happiness < 45` | 통통 별 따라가기 | 심심함을 놀이로 해소 |
| `cleanliness < 45` | 뽀득뽀득 거품 씻기 | 더러움과 씻기 연결이 명확 |
| `energy < 45` | 포근포근 이불 덮기 | 졸림과 재우기 연결이 명확 |
| `curiosity < 30` | 알록달록 기억 카드 | 호기심과 기억 놀이 연결 |
| 모든 상태 60 이상 | 비밀 발자국 찾기 또는 반짝 씨앗 심기 | 보상보다 발견 느낌 강화 |

MVP에서는 앞 4개만 사용한다. `curiosity < 30`이어도 `starFollow`를 대체 추천으로 사용한다.

### 5.5 미니게임 결과 등급

모든 미니게임은 결과를 4등급으로 변환한다.

| 등급 | 기준 | 표현 |
| --- | --- | --- |
| S | 목표의 90% 이상 달성 | "완벽해!" |
| A | 목표의 70% 이상 달성 | "아주 좋아!" |
| B | 목표의 40% 이상 달성 | "괜찮아!" |
| C | 참여 완료 | "함께해서 좋아!" |

`C`도 실패가 아니다. 점수가 낮아도 상태와 애정은 조금 오른다.

### 5.6 미니게임 보상

| 등급 | 관련 상태 보상 | 보조 보상 | 성장 보상 | 성향 기록 |
| --- | ---: | ---: | ---: | ---: |
| S | +18 | `affection +5` | `growth +10` | 해당 성향 +3 |
| A | +14 | `affection +4` | `growth +8` | 해당 성향 +2 |
| B | +10 | `affection +3` | `growth +6` | 해당 성향 +1 |
| C | +6 | `affection +2` | `growth +4` | 해당 성향 +1 |

단계별 적용:

- 알 단계: `growth`는 지급하지 않는다. 대신 연결 행동 카운트와 `minigames.traits`만 반영해 부화 성향에 영향을 준다.
- 어린 생명체 단계: 상태, `affection`, `growth`, `minigames.traits`를 모두 반영한다.

반복 제한:

- 같은 미니게임은 한 회차에서 보상 3회까지 정상 지급한다.
- 4회째부터 상태 보상과 성장 보상은 50%만 지급한다.
- 성향 기록은 5회까지만 반영한다.

### 5.7 미니게임이 본 게임 결과에 주는 영향

미니게임 결과는 다음 4곳에 영향을 준다.

1. 상태 수치
2. 부화 타입
3. 성인체 진화 타입
4. 결과 화면과 도감 힌트

부화 영향:

- 미니게임 완료는 연결 행동 1회로 계산한다.
- `foodCatch`, `bubbleWash`, `blanketSet`, `seedCare`는 Care 성향에 더해진다.
- `starFollow`, `memoryCards`, `cloudJump`, `clueFind`는 Play 성향에 더해진다.
- 등급이 A 이상이면 연결 성향 점수에 +1을 추가한다.

예:

```js
careScore = feedCount + washCount + sleepCount + minigameTraits.care + minigameTraits.gourmet + minigameTraits.clean + minigameTraits.sleep
playScore = playCount + minigameTraits.play + minigameTraits.rhythm + minigameTraits.wisdom + minigameTraits.rare
```

진화 영향:

- 미니게임 참여가 많고 평균 등급이 높으면 Neglect를 피하기 쉬워진다.
- 서로 다른 미니게임을 2종 이상 플레이하면 Balanced 조건의 행동 균형 판단에 보너스를 준다.
- 특정 성향이 높으면 Signature 진화 가능성이 올라간다.

MVP 판정 보정:

| 조건 | 효과 |
| --- | --- |
| `minigames.playedTotal >= 2` 그리고 평균 등급 B 이상 | Neglect 판정의 총 행동 부족 조건을 무시 |
| 서로 다른 미니게임 2종 이상 플레이 | Balanced 조건의 행동 카운트 차이 허용값을 5에서 7로 완화 |
| 현재 어린 생명체 성격과 연결된 미니게임 성향이 4 이상 | Balanced 조건을 만족하지 못하면 Signature로 확정 |
| `rare` 성향 3 이상 | 결과 화면에 "특별한 단서를 많이 찾았다" 문구 표시 |

어린 생명체 성격 연결:

| 성격 | 관련 미니게임 성향 |
| --- | --- |
| `care` | `care`, `gourmet`, `clean`, `sleep` |
| `play` | `play`, `rhythm`, `wisdom`, `rare` |

### 5.8 미니게임별 본 게임 연결

| 미니게임 | 상태 영향 | 부화 영향 | 진화 영향 | 결과 요약 문구 |
| --- | --- | --- | --- | --- |
| 냠냠 먹이 받기 | `hunger` 회복 | Care 점수 증가 | `gourmet` 성향으로 Signature 보조 | "먹이 받기 놀이를 좋아했어." |
| 통통 별 따라가기 | `happiness`, `curiosity` 회복 | Play 점수 증가 | `play` 성향으로 Signature 보조 | "반짝이는 별을 잘 따라갔어." |
| 뽀득뽀득 거품 씻기 | `cleanliness` 회복 | Care 점수 증가 | `clean` 성향으로 Balanced/Signature 보조 | "반짝하게 씻은 기억이 남았어." |
| 포근포근 이불 덮기 | `energy` 회복 | Care 점수 증가 | `sleep` 성향으로 Signature 보조 | "포근한 잠자리 놀이를 기억해." |
| 알록달록 기억 카드 | `curiosity`, `happiness` 회복 | Play 점수 증가 | `wisdom` 성향으로 Wise 확장 대비 | "기억력이 반짝였어." |
| 둥실둥실 구름 점프 | `happiness` 회복, `energy` 소폭 감소 없음 | Play 점수 증가 | `rhythm` 성향으로 Wild 확장 대비 | "구름 위를 통통 뛰었어." |
| 반짝 씨앗 심기 | `affection`, `hunger`, `curiosity` 회복 | Care 점수 증가 | `care` 성향으로 Lovely 확장 대비 | "정성껏 씨앗을 돌봤어." |
| 비밀 발자국 찾기 | `curiosity`, `affection` 회복 | Play 점수 증가 | `rare` 성향으로 Rare 확장 대비 | "비밀 단서를 발견했어." |

### 5.9 미니게임 화면 공통 UX

구성:

- 상단: 남은 시간, 닫기 버튼
- 중앙: 미니게임 영역
- 하단: 한 줄 규칙, 진행 점수
- 종료 후: 등급, 보상, "돌아가기", "한 번 더" 버튼

규칙:

- 닫기 버튼을 눌러도 벌점은 없다.
- 종료 화면에서 "한 번 더"를 누르면 같은 미니게임을 다시 시작한다.
- "한 번 더"는 보상 반복 제한을 안내하지 않고, 4회째부터 자연스럽게 보상만 줄인다.
- 미니게임 중에는 메인 게임 시간이 흐르지만 상태 감소는 종료 후 한 번만 계산한다.

### 5.10 미니게임 이벤트 문구

| 상황 | 문구 |
| --- | --- |
| 배고픔 | "배가 꼬르륵해. 먹이 받기 놀이를 해볼까?" |
| 심심함 | "반짝별이 나타났어. 같이 따라가 볼래?" |
| 더러움 | "거품이 보글보글! 닦아주면 반짝해질 거야." |
| 졸림 | "잠자리를 포근하게 만들어줄까?" |
| 재접속 | "기다리는 동안 작은 놀이를 생각했대." |
| 도감 힌트 | "다음 친구에게 가까워지는 놀이가 있어." |

## 6. 부화 판정

### 6.1 부화 가능 조건

알 단계에서 아래 조건 중 하나를 만족하면 부화 가능하다.

- 게임 내 경과 시간이 30분 이상
- 총 행동 수가 6회 이상

조건을 만족한 직후 자동으로 부화 결과 화면을 표시한다. 사용자가 메인 화면으로 돌아갈 수 없도록 결과 화면에서 확인 버튼만 제공한다.

### 6.2 MVP 부화 타입

MVP에서는 알마다 어린 생명체 2종만 사용한다.

| 타입 | 조건 |
| --- | --- |
| Care 타입 | `careScore >= playScore` |
| Play 타입 | `playScore > careScore` |

점수 계산:

```js
careScore =
  feedCount +
  washCount +
  sleepCount +
  minigames.traits.care +
  minigames.traits.gourmet +
  minigames.traits.clean +
  minigames.traits.sleep

playScore =
  playCount +
  minigames.traits.play +
  minigames.traits.rhythm +
  minigames.traits.wisdom +
  minigames.traits.rare
```

동점이면 Care 타입으로 부화한다. 이유는 초보 유저가 기본 돌봄을 했을 때 안정적인 결과를 주기 위해서다.

미니게임 등급이 A 이상이면 해당 미니게임의 연결 성향이 추가로 +1 되므로, 알 단계에서 어떤 놀이를 자주 했는지가 부화 결과에 직접 영향을 준다.

### 6.3 확장용 4타입 규칙

2차 이후에는 알마다 4종을 사용한다.

| 타입 | 조건 |
| --- | --- |
| Care | 먹이, 씻기 비율이 가장 높음 |
| Play | 놀기 비율이 가장 높음 |
| Sleep | 재우기 비율이 가장 높음 |
| Mystery | 모든 행동 차이가 1 이하이거나 특수 이벤트 조건 만족 |

MVP 코드에서도 `personality` 값은 `care`, `play`, `sleep`, `mystery`를 받을 수 있게 설계한다.

## 7. 진화 판정

### 7.1 진화 가능 조건

어린 생명체 단계에서 아래 조건 중 하나를 만족하면 진화 가능하다.

- 게임 내 경과 시간이 120분 이상
- `growth >= 100`

조건을 만족한 직후 성인체 결과 화면을 표시한다.

### 7.2 MVP 성인체 타입

MVP에서는 어린 생명체마다 성인체 3종만 사용한다.

| 타입 | 의미 |
| --- | --- |
| Balanced | 전반적으로 잘 돌본 결과 |
| Signature | 해당 어린 생명체 성격에 어울리는 특화 결과 |
| Neglect | 관리가 부족했지만 귀엽게 비튼 결과 |

### 7.3 판정 우선순위

성인체 판정은 아래 순서로 한 번만 결정한다.

1. Neglect 조건을 만족하고 미니게임 구제 조건이 없으면 Neglect 성인체
2. 미니게임 Signature 조건을 만족하면 Signature 성인체
3. Balanced 조건을 만족하면 Balanced 성인체
4. 그 외에는 Signature 성인체

이 우선순위는 초등학생이 "놀이를 열심히 한 흔적"을 결과에서 느끼게 하기 위한 것이다. 상태 관리를 조금 놓쳤더라도 미니게임을 즐겁게 했다면 완전한 방치 결과로 떨어지지 않는다.

### 7.4 Neglect 조건

아래 중 하나라도 만족하면 Neglect로 진화한다.

- `coreAverage < 40`
- `hunger`, `happiness`, `cleanliness`, `energy` 중 2개 이상이 25 미만
- 총 행동 수가 4회 미만인 상태에서 시간 만료로 진화

미니게임 구제 조건:

- `minigames.playedTotal >= 2`
- 평균 등급이 B 이상
- 핵심 상태 4개 중 20 미만인 수치가 2개 미만

위 조건을 모두 만족하면 총 행동 수 부족으로 인한 Neglect는 적용하지 않는다. 단, 상태가 너무 낮은 경우에는 Neglect를 유지한다.

Neglect는 실패 화면으로 연출하지 않는다. 결과 문구는 귀엽고 발견 중심으로 쓴다.

문구 예시:

- "조금 삐쳤지만, 그 모습도 꽤 사랑스럽다."
- "제멋대로 자랐지만 묘하게 눈이 간다."

### 7.5 Balanced 조건

아래 조건을 모두 만족하면 Balanced로 진화한다.

- `coreAverage >= 65`
- 핵심 상태 4개 중 40 미만인 수치가 없음
- 총 행동 수가 8회 이상
- 가장 많은 행동 카운트와 가장 적은 행동 카운트의 차이가 5 이하

행동 카운트는 `feedCount`, `playCount`, `washCount`, `sleepCount`를 사용한다.

미니게임 보정:

- 서로 다른 미니게임을 2종 이상 플레이했다면 행동 카운트 차이 허용값을 7 이하로 완화한다.
- 평균 등급 A 이상이면 `coreAverage >= 60`까지 Balanced 후보로 인정한다.
- 두 보정은 함께 적용 가능하지만, 핵심 상태 4개 중 40 미만인 수치가 있으면 Balanced가 될 수 없다.

### 7.6 Signature 조건

Neglect도 Balanced도 아니면 Signature로 진화한다.

Signature 결과는 어린 생명체의 성격과 가장 강한 행동 성향에 맞춰 이름과 설명을 다르게 보여준다.

미니게임 Signature 조건:

- 현재 어린 생명체가 `care` 성격이고 `care`, `gourmet`, `clean`, `sleep` 중 하나가 4 이상
- 현재 어린 생명체가 `play` 성격이고 `play`, `rhythm`, `wisdom`, `rare` 중 하나가 4 이상

MVP에서는 성인체 ID가 이미 어린 생명체별로 고정되어 있으므로 별도 세부 분기는 하지 않는다. 대신 결과 화면 요약에서 어떤 미니게임 성향이 Signature 진화에 영향을 줬는지 보여준다.

## 8. MVP 콘텐츠 데이터

### 8.1 알 데이터

```js
export const EGGS = [
  {
    id: "egg_leaf",
    name: "새싹알",
    theme: "leaf",
    description: "작은 잎 무늬가 있는 싱그러운 알.",
    color: "#7bcf7a",
    children: ["leaf_child_care", "leaf_child_play"],
    asset: "assets/eggs/egg_leaf.svg"
  },
  {
    id: "egg_drop",
    name: "물방울알",
    theme: "water",
    description: "투명한 물결 무늬가 흐르는 차분한 알.",
    color: "#69b7e8",
    children: ["drop_child_care", "drop_child_play"],
    asset: "assets/eggs/egg_drop.svg"
  }
];
```

### 8.2 어린 생명체 데이터

```js
export const CHILDREN = [
  {
    id: "leaf_child_care",
    name: "봉봉새싹",
    eggId: "egg_leaf",
    personality: "care",
    description: "잘 먹고 잘 씻는 얌전한 새싹.",
    adults: {
      balanced: "leaf_care_balanced",
      signature: "leaf_care_signature",
      neglect: "leaf_care_neglect"
    },
    asset: "assets/children/leaf_child_care.svg"
  },
  {
    id: "leaf_child_play",
    name: "통통잎",
    eggId: "egg_leaf",
    personality: "play",
    description: "자주 뛰어다니는 활발한 잎사귀 생명체.",
    adults: {
      balanced: "leaf_play_balanced",
      signature: "leaf_play_signature",
      neglect: "leaf_play_neglect"
    },
    asset: "assets/children/leaf_child_play.svg"
  },
  {
    id: "drop_child_care",
    name: "방울미",
    eggId: "egg_drop",
    personality: "care",
    description: "조용히 반짝이는 작은 물방울.",
    adults: {
      balanced: "drop_care_balanced",
      signature: "drop_care_signature",
      neglect: "drop_care_neglect"
    },
    asset: "assets/children/drop_child_care.svg"
  },
  {
    id: "drop_child_play",
    name: "포롱",
    eggId: "egg_drop",
    personality: "play",
    description: "톡톡 튀며 장난치는 물방울 생명체.",
    adults: {
      balanced: "drop_play_balanced",
      signature: "drop_play_signature",
      neglect: "drop_play_neglect"
    },
    asset: "assets/children/drop_child_play.svg"
  }
];
```

### 8.3 성인체 데이터

```js
export const ADULTS = [
  {
    id: "leaf_care_balanced",
    name: "초록둥이",
    childId: "leaf_child_care",
    resultType: "balanced",
    description: "햇빛과 물을 고르게 받아 포근하게 자란 새싹 친구.",
    hint: "상태를 고르게 관리하면 만날 수 있다.",
    asset: "assets/adults/leaf_care_balanced.svg"
  },
  {
    id: "leaf_care_signature",
    name: "잎보호리",
    childId: "leaf_child_care",
    resultType: "signature",
    description: "조심스럽지만 누구보다 다정하게 곁을 지키는 숲의 보호자.",
    hint: "봉봉새싹을 꾸준히 돌보면 가까워진다.",
    asset: "assets/adults/leaf_care_signature.svg"
  },
  {
    id: "leaf_care_neglect",
    name: "시무룩새싹",
    childId: "leaf_child_care",
    resultType: "neglect",
    description: "조금 삐쳤지만 작은 잎을 흔들며 관심을 기다린다.",
    hint: "돌봄이 많이 부족하면 나타날 수 있다.",
    asset: "assets/adults/leaf_care_neglect.svg"
  },
  {
    id: "leaf_play_balanced",
    name: "잎콩이",
    childId: "leaf_child_play",
    resultType: "balanced",
    description: "장난기와 안정감을 함께 가진 동글동글한 잎 친구.",
    hint: "놀기와 기본 관리를 균형 있게 해보자.",
    asset: "assets/adults/leaf_play_balanced.svg"
  },
  {
    id: "leaf_play_signature",
    name: "뛰잎토끼",
    childId: "leaf_child_play",
    resultType: "signature",
    description: "언제나 폴짝이는 에너지 넘치는 잎 토끼.",
    hint: "활발한 아이를 끝까지 키우면 만날 수 있다.",
    asset: "assets/adults/leaf_play_signature.svg"
  },
  {
    id: "leaf_play_neglect",
    name: "삐죽잎",
    childId: "leaf_child_play",
    resultType: "neglect",
    description: "삐죽한 표정으로도 발끝은 리듬을 탄다.",
    hint: "관리가 부족한 통통잎에게서 나타날 수 있다.",
    asset: "assets/adults/leaf_play_neglect.svg"
  },
  {
    id: "drop_care_balanced",
    name: "맑은방울",
    childId: "drop_child_care",
    resultType: "balanced",
    description: "깨끗하고 차분하게 빛나는 물방울 친구.",
    hint: "상태를 고르게 관리하면 만날 수 있다.",
    asset: "assets/adults/drop_care_balanced.svg"
  },
  {
    id: "drop_care_signature",
    name: "잔물결",
    childId: "drop_child_care",
    resultType: "signature",
    description: "작은 파문처럼 조용히 마음을 전하는 생명체.",
    hint: "방울미를 꾸준히 돌보면 가까워진다.",
    asset: "assets/adults/drop_care_signature.svg"
  },
  {
    id: "drop_care_neglect",
    name: "흐림방울",
    childId: "drop_child_care",
    resultType: "neglect",
    description: "살짝 흐려졌지만 속에는 반짝임을 품고 있다.",
    hint: "돌봄이 많이 부족하면 나타날 수 있다.",
    asset: "assets/adults/drop_care_neglect.svg"
  },
  {
    id: "drop_play_balanced",
    name: "방울콩",
    childId: "drop_child_play",
    resultType: "balanced",
    description: "톡톡 튀면서도 맑은 마음을 잃지 않은 물방울 친구.",
    hint: "놀기와 기본 관리를 균형 있게 해보자.",
    asset: "assets/adults/drop_play_balanced.svg"
  },
  {
    id: "drop_play_signature",
    name: "첨벙포롱",
    childId: "drop_child_play",
    resultType: "signature",
    description: "물웅덩이를 발견하면 가장 먼저 뛰어드는 장난꾸러기.",
    hint: "활발한 아이를 끝까지 키우면 만날 수 있다.",
    asset: "assets/adults/drop_play_signature.svg"
  },
  {
    id: "drop_play_neglect",
    name: "삐친물몽",
    childId: "drop_child_play",
    resultType: "neglect",
    description: "삐친 척 물방울을 튕기지만 사실은 금방 풀린다.",
    hint: "관리가 부족한 포롱에게서 나타날 수 있다.",
    asset: "assets/adults/drop_play_neglect.svg"
  }
];
```

### 8.4 미니게임 데이터

```js
export const MINIGAMES = [
  {
    id: "foodCatch",
    name: "냠냠 먹이 받기",
    enabled: true,
    linkedAction: "feed",
    primaryStat: "hunger",
    secondaryStats: ["affection"],
    trait: "gourmet",
    durationSeconds: 20,
    startText: "맛있는 것만 받아보자!",
    ruleText: "바구니를 움직여 먹이를 받아!",
    resultText: "배가 조금 찼어!"
  },
  {
    id: "starFollow",
    name: "통통 별 따라가기",
    enabled: true,
    linkedAction: "play",
    primaryStat: "happiness",
    secondaryStats: ["curiosity"],
    trait: "play",
    durationSeconds: 20,
    startText: "반짝이는 순서를 기억해!",
    ruleText: "별이 나온 순서대로 톡톡!",
    resultText: "같이 놀아서 신났어!"
  },
  {
    id: "bubbleWash",
    name: "뽀득뽀득 거품 씻기",
    enabled: true,
    linkedAction: "wash",
    primaryStat: "cleanliness",
    secondaryStats: ["happiness"],
    trait: "clean",
    durationSeconds: 15,
    startText: "쓱쓱 닦아주자!",
    ruleText: "얼룩을 문질러 지워!",
    resultText: "개운해 보여!"
  },
  {
    id: "blanketSet",
    name: "포근포근 이불 덮기",
    enabled: true,
    linkedAction: "sleep",
    primaryStat: "energy",
    secondaryStats: ["affection"],
    trait: "sleep",
    durationSeconds: 15,
    startText: "잠자리를 포근하게 만들어줘.",
    ruleText: "이불과 베개를 자리에 놓아줘!",
    resultText: "푹 쉬면 좋겠다."
  },
  {
    id: "memoryCards",
    name: "알록달록 기억 카드",
    enabled: false,
    linkedAction: "play",
    primaryStat: "curiosity",
    secondaryStats: ["happiness"],
    trait: "wisdom",
    durationSeconds: 25,
    startText: "같은 그림을 찾아보자!",
    ruleText: "카드 두 장을 뒤집어 같은 그림을 찾아!",
    resultText: "새로운 걸 배웠어!"
  },
  {
    id: "cloudJump",
    name: "둥실둥실 구름 점프",
    enabled: false,
    linkedAction: "play",
    primaryStat: "happiness",
    secondaryStats: [],
    trait: "rhythm",
    durationSeconds: 20,
    startText: "초록빛일 때 톡!",
    ruleText: "좋은 타이밍에 화면을 톡!",
    resultText: "하늘 산책을 했어!"
  },
  {
    id: "seedCare",
    name: "반짝 씨앗 심기",
    enabled: false,
    linkedAction: "feed",
    primaryStat: "affection",
    secondaryStats: ["hunger", "curiosity"],
    trait: "care",
    durationSeconds: 25,
    startText: "순서대로 돌봐주자!",
    ruleText: "씨앗, 흙, 물을 차례대로 골라!",
    resultText: "정성껏 돌봤어!"
  },
  {
    id: "clueFind",
    name: "비밀 발자국 찾기",
    enabled: false,
    linkedAction: "play",
    primaryStat: "curiosity",
    secondaryStats: ["affection"],
    trait: "rare",
    durationSeconds: 30,
    startText: "숨어 있는 반짝임을 찾아봐!",
    ruleText: "배경 속 작은 단서를 톡!",
    resultText: "오늘도 작은 단서를 찾았어."
  }
];
```

## 9. 저장 데이터 설계

### 9.1 localStorage 키

```js
const STORAGE_KEY = "tamagotchiCollectionGame:v1";
```

### 9.2 저장 데이터 전체 형태

```js
{
  version: 1,
  settings: {
    soundEnabled: false
  },
  currentRun: null,
  collection: {
    discoveredChildren: [],
    discoveredAdults: [],
    completedRuns: 0,
    lastAdultId: null
  }
}
```

### 9.3 currentRun 형태

```js
{
  id: "run_1776592800000",
  eggId: "egg_leaf",
  creatureId: "egg_leaf",
  stage: "egg",
  nickname: "새싹알",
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
    lastAction: null,
    sameActionStreak: 0,
    recentActions: [],
    lastRhythmBonusAtActionCount: 0,
    cooldowns: {
      feed: 0,
      play: 0,
      wash: 0,
      sleep: 0
    }
  },
  minigames: {
    playedTotal: 0,
    suggestedTotal: 0,
    dismissedEventIds: [],
    playedById: {
      foodCatch: 0,
      starFollow: 0,
      bubbleWash: 0,
      blanketSet: 0,
      memoryCards: 0,
      cloudJump: 0,
      seedCare: 0,
      clueFind: 0
    },
    bestGrades: {},
    gradePointsTotal: 0,
    gradeCount: 0,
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
  },
  fun: {
    mood: "normal",
    currentWish: {
      id: "wish_feed_1776592800000",
      actionKey: "feed",
      text: "배가 꼬르륵해. 먹이를 한 번 줄까?",
      createdAtActionCount: 0,
      completed: false
    },
    lastWishActionKey: null,
    lastFeedback: "오늘은 뭘 해볼까?",
    lastRhythmMessage: null
  },
  result: {
    childId: null,
    adultId: null
  }
}
```

### 9.4 저장 시점

아래 시점에는 반드시 저장한다.

- 새 회차 생성 직후
- 행동 성공 직후
- 작은 부탁 생성/완료 직후
- 돌봄 리듬 보너스 발동 직후
- 미니게임 이벤트 제안/닫기 직후
- 미니게임 결과 보상 반영 직후
- 시간 경과 반영 직후
- 부화 직후
- 진화 직후
- 도감 등록 직후
- 설정 변경 직후

### 9.5 저장 데이터 오류 처리

저장 데이터 파싱에 실패하면 다음 순서로 처리한다.

1. 콘솔에 오류를 남긴다.
2. 손상된 데이터를 `tamagotchiCollectionGame:broken:{timestamp}` 키로 백업한다.
3. 새 기본 데이터를 생성한다.
4. 알 선택 화면으로 이동한다.

## 10. 화면 명세

### 10.1 공통 레이아웃

모바일 우선 세로형 화면이다.

- 기준 너비: 360px
- 권장 최대 너비: 480px
- 데스크톱에서는 중앙 정렬된 모바일 프레임처럼 보이게 한다.
- 모든 주요 버튼 높이는 최소 48px로 한다.
- 하단 행동 버튼은 엄지 조작 영역에 둔다.
- 화면 전환은 150-250ms 페이드 또는 슬라이드로 처리한다.

### 10.2 알 선택 화면

화면 ID: `eggSelect`

진입 조건:

- `currentRun === null`
- 사용자가 결과 화면에서 다시 키우기를 누름

구성:

- 상단 제목: "어떤 알을 돌볼까?"
- 보조 문구: "돌보는 방식에 따라 다른 친구가 태어나."
- 알 카드 2개
- 각 카드 표시 요소:
  - 알 이미지
  - 알 이름
  - 한 줄 설명
  - 발견 수 `발견한 성인체 n/6`
- 하단 도감 버튼

동작:

- 알 카드를 누르면 확인 모달을 띄운다.
- 모달 문구: "`새싹알`을 돌보기 시작할까?"
- 확인 시 새 회차 생성 후 메인 육성 화면으로 이동한다.
- 취소 시 모달만 닫는다.

완료 기준:

- 저장 데이터가 없을 때 알 선택 화면이 첫 화면으로 나온다.
- 알을 선택하면 `currentRun.stage`가 `egg`로 저장된다.

### 10.3 메인 육성 화면

화면 ID: `care`

진입 조건:

- `currentRun.stage`가 `egg` 또는 `child`

구성:

- 상단:
  - 현재 이름
  - 단계 배지: `알`, `어린 생명체`
  - 도감 버튼
- 중앙:
  - 캐릭터 이미지
  - 배경
  - 말풍선
- 상태 영역:
  - 포만감, 기분, 청결, 기력 4개 상태 바
  - 애정, 호기심, 성장 포인트는 작은 보조 지표로 표시
- 재미 영역:
  - 현재 작은 부탁 1개
  - 부탁 완료 보상 미리보기
  - 돌봄 리듬 발동 시 1초 피드백
  - 미니게임 이벤트 카드 1개
- 하단:
  - 먹이 버튼 + 작은 게임 아이콘
  - 놀기 버튼 + 작은 게임 아이콘
  - 씻기 버튼 + 작은 게임 아이콘
  - 재우기 버튼 + 작은 게임 아이콘

말풍선 규칙:

| 조건 | 문구 |
| --- | --- |
| `hunger < 30` | "배가 고파..." |
| `happiness < 30` | "심심한 것 같아." |
| `cleanliness < 30` | "몸이 찝찝해 보여." |
| `energy < 30` | "졸린가 봐." |
| 모두 60 이상 | "기분 좋아!" |
| 기본 | "오늘은 뭘 해볼까?" |

작은 부탁 표시 규칙:

- 상태 영역과 행동 버튼 사이에 한 줄 카드로 표시한다.
- 문구는 20자 안팎으로 짧게 쓴다.
- 부탁 대상 행동 버튼에는 작은 반짝 표시를 붙인다.
- 부탁 완료 시 카드는 "고마워! 조금 더 가까워졌어."로 1초 바뀐 뒤 새 부탁으로 교체된다.

행동 피드백:

- 행동 성공 시 캐릭터가 짧게 반응한다.
- 버튼에 쿨다운 남은 시간이 표시된다.
- 쿨다운 중 버튼은 비활성처럼 보이되 누르면 안내 문구를 보여준다.
- 돌봄 리듬이 발동하면 캐릭터 주변에 작은 별 이펙트를 표시한다.

미니게임 이벤트 카드:

- 작은 부탁 아래에 표시한다.
- 제목은 "짧게 같이 놀까?"처럼 부담 없이 쓴다.
- 카드에는 추천 미니게임 이름, 한 줄 규칙, 예상 보상을 보여준다.
- 버튼은 "놀이 시작", "나중에" 2개만 둔다.
- "나중에"를 눌러도 손해는 없다.
- 행동 버튼 옆 작은 게임 아이콘을 누르면 해당 행동과 연결된 MVP 미니게임을 직접 시작한다.

자동 전환:

- 행동 후 부화 조건을 만족하면 부화 결과 화면으로 이동한다.
- 행동 후 진화 조건을 만족하면 진화 결과 화면으로 이동한다.
- 미니게임 종료 후 부화 또는 진화 조건을 만족하면 결과 화면으로 이동한다.
- 재접속 시간 반영 후 조건을 만족해도 즉시 결과 화면으로 이동한다.

완료 기준:

- 4개 행동이 상태값과 UI에 즉시 반영된다.
- 작은 부탁이 표시되고 완료 보상이 적용된다.
- 서로 다른 행동 3개를 연속 성공하면 돌봄 리듬 피드백이 나온다.
- 미니게임 이벤트 카드가 조건에 맞게 표시된다.
- 미니게임 결과가 상태와 성향 기록에 반영된다.
- 새로고침 후에도 상태가 유지된다.
- 쿨다운이 저장되고 새로고침 후에도 남은 시간이 계산된다.

### 10.4 부화 결과 화면

화면 ID: `hatchResult`

진입 조건:

- 알 단계에서 부화 조건 만족

구성:

- 제목: "알이 부화했어!"
- 부화 애니메이션 영역
- 어린 생명체 이미지
- 이름과 설명
- 확인 버튼: "돌보러 가기"

동작:

- 진입 시 부화 판정을 실행하고 `currentRun`을 갱신한다.
- `stage`를 `child`로 변경한다.
- `creatureId`를 어린 생명체 ID로 변경한다.
- `stageStartedAt`을 현재 시각으로 변경한다.
- `collection.discoveredChildren`에 어린 생명체 ID를 추가한다.
- 확인 버튼을 누르면 메인 육성 화면으로 이동한다.

완료 기준:

- 같은 조건에서는 항상 같은 어린 생명체가 나온다.
- 부화 후 새로고침해도 어린 생명체 상태가 유지된다.

### 10.5 진화 결과 화면

화면 ID: `evolveResult`

진입 조건:

- 어린 생명체 단계에서 진화 조건 만족

구성:

- 제목: "새로운 모습으로 자랐어!"
- 진화 애니메이션 영역
- 성인체 이미지
- 성인체 이름
- 성인체 설명
- 신규 도감 등록 배지
- 이번 회차 요약
- 다음 도감 목표 추천
- 버튼 2개:
  - "다시 키우기"
  - "도감 보기"

이번 회차 요약:

- 선택한 알
- 부화한 어린 생명체
- 가장 많이 한 행동
- 가장 많이 한 미니게임
- 가장 강한 미니게임 성향
- 최종 평균 상태
- 총 행동 수
- 가장 기억에 남는 돌봄 인상

다음 도감 목표 추천:

- 같은 알 계열에서 아직 수집하지 않은 성인체 1종의 힌트를 표시한다.
- 추천 문구는 "다음에는 ..."으로 시작한다.
- 이미 모든 성인체를 수집했다면 "MVP 도감을 모두 채웠어!"를 표시한다.

동작:

- 진입 시 진화 판정을 실행한다.
- 이번 회차 요약과 미니게임 요약을 화면 임시 상태로 만든다.
- `collection.discoveredAdults`에 성인체 ID를 추가한다.
- `collection.completedRuns`를 1 증가시킨다.
- `collection.lastAdultId`를 성인체 ID로 저장한다.
- `currentRun`을 `null`로 저장한다.

완료 기준:

- 성인체가 도감에 등록된다.
- 미니게임 성향이 결과 요약에 표시된다.
- 다음 도감 목표 힌트가 표시된다.
- 다시 키우기를 누르면 알 선택 화면으로 이동한다.
- 도감 보기를 누르면 도감 화면으로 이동한다.

### 10.6 도감 화면

화면 ID: `collection`

진입 조건:

- 알 선택 화면, 메인 육성 화면, 결과 화면에서 도감 버튼 클릭

구성:

- 상단 제목: "도감"
- 전체 수집률: `수집 n/12`
- 필터:
  - 전체
  - 새싹알
  - 물방울알
- 카드 그리드:
  - 수집한 성인체: 이미지, 이름, 설명, 성장 경로
  - 미수집 성인체: 실루엣, `???`, 힌트
- 추천 영역:
  - 아직 수집하지 않은 성인체 1종의 힌트
  - 해당 성인체와 연결된 알 이름
- 뒤로가기 버튼

성장 경로 표시 예:

```text
새싹알 -> 봉봉새싹 -> 초록둥이
```

완료 기준:

- 수집한 성인체와 미수집 성인체가 구분된다.
- 미수집 항목은 이름과 설명을 숨기고 힌트만 보여준다.
- 다음 목표 추천이 1개 표시된다.
- 새로고침 후에도 수집 상태가 유지된다.

### 10.7 미니게임 화면

화면 ID: `minigame`

진입 조건:

- 메인 육성 화면에서 미니게임 이벤트 카드의 "놀이 시작" 클릭
- 행동 버튼 옆 게임 아이콘 클릭

구성:

- 상단:
  - 미니게임 이름
  - 남은 시간
  - 닫기 버튼
- 중앙:
  - 미니게임 플레이 영역
- 하단:
  - 한 줄 규칙
  - 현재 점수 또는 진행도

종료 화면 구성:

- 등급: S/A/B/C
- 짧은 칭찬 문구
- 상태 보상 표시
- 성장 보상 표시
- 성향 기록 표시
- 버튼:
  - "돌아가기"
  - "한 번 더"

동작:

- 미니게임 시작 전 1초 준비 화면을 보여준다.
- 제한 시간이 끝나거나 목표를 달성하면 결과를 계산한다.
- 결과 등급에 따라 `handleMinigameResult`를 실행한다.
- 보상 적용 후 저장한다.
- "돌아가기"를 누르면 메인 육성 화면으로 이동한다.
- "한 번 더"를 누르면 같은 미니게임을 다시 시작한다.

완료 기준:

- MVP 미니게임 4종을 시작하고 종료할 수 있다.
- 모든 미니게임은 등급을 반환한다.
- C 등급이어도 참여 보상이 지급된다.
- 닫기 버튼을 눌러도 상태 페널티가 없다.

## 11. 시스템 함수 명세

### 11.1 `createNewRun(eggId)`

역할:

- 새 회차를 생성한다.

입력:

- `eggId`: 선택한 알 ID

출력:

- `currentRun` 객체

처리:

1. 알 데이터가 존재하는지 확인한다.
2. 기본 상태값을 넣는다.
3. `startedAt`, `stageStartedAt`, `lastUpdatedAt`에 현재 시각을 넣는다.
4. `stage`는 `egg`로 설정한다.
5. 초기 `mood`를 계산한다.
6. 초기 작은 부탁을 생성한다.
7. 저장 후 메인 육성 화면으로 이동한다.

### 11.2 `applyElapsedTime(run, now)`

역할:

- 마지막 갱신 이후 경과 시간을 상태값에 반영한다.

처리:

1. `now - run.lastUpdatedAt`으로 실제 경과 밀리초를 구한다.
2. 실제 경과 시간을 최대 12시간으로 제한한다.
3. `TIME_SCALE`을 곱해 게임 내 분으로 변환한다.
4. 게임 내 10분 단위 변화 횟수를 계산한다.
5. 상태값을 감소시킨다.
6. `lastUpdatedAt`을 `now`로 갱신한다.

주의:

- 경과 시간이 10초 미만이면 상태 감소를 생략해도 된다.
- 값은 모두 clamp한다.

### 11.3 `performAction(actionKey)`

역할:

- 사용자의 행동 입력을 처리한다.

처리:

1. 진행 중 회차가 있는지 확인한다.
2. 쿨다운 중이면 실패 응답을 반환한다.
3. 같은 행동 반복 보정을 계산한다.
4. 상태 변화와 성장 포인트를 적용한다.
5. 행동 카운트를 증가시킨다.
6. `recentActions`에 행동을 추가한다.
7. 현재 작은 부탁 완료 여부를 확인하고 보상을 적용한다.
8. 돌봄 리듬 보너스 발동 여부를 확인한다.
9. `mood`와 `lastFeedback`을 갱신한다.
10. 쿨다운 종료 시각을 저장한다.
11. 저장한다.
12. 부화 또는 진화 가능 여부를 확인한다.

반환 예:

```js
{
  ok: true,
  message: "맛있게 먹었어!",
  nextScreen: "care"
}
```

### 11.4 `getMinigameEvent(run, collection)`

역할:

- 현재 상태에서 제안할 미니게임 이벤트 1개를 고른다.

처리:

1. 부화 또는 진화 가능 상태면 `null`을 반환한다.
2. `need_help`, `wish_play`, `growth_moment`, `return_bonus`, `collection_hint` 순서로 후보를 확인한다.
3. 이미 닫은 이벤트이고 성공 행동 2회가 지나지 않았으면 제외한다.
4. 추천 미니게임이 `enabled: false`이면 MVP 대체 미니게임으로 바꾼다.
5. 한 회차 자동 제안이 8회 이상이면 `null`을 반환한다.

반환 예:

```js
{
  eventId: "need_help",
  minigameId: "foodCatch",
  title: "짧게 같이 놀까?",
  text: "배가 꼬르륵해. 먹이 받기 놀이를 해볼까?",
  rewardPreview: "포만감과 애정이 올라가."
}
```

### 11.5 `startMinigame(minigameId, source)`

역할:

- 미니게임 화면으로 이동하고 시작 데이터를 만든다.

입력:

- `minigameId`: 실행할 미니게임 ID
- `source`: `event`, `actionIcon`, `retry` 중 하나

처리:

1. 미니게임 데이터가 존재하고 `enabled`인지 확인한다.
2. 현재 회차가 있는지 확인한다.
3. 미니게임 시작 시각과 source를 임시 상태에 저장한다.
4. 미니게임 화면으로 이동한다.

### 11.6 `calculateMinigameGrade(minigameId, score)`

역할:

- 미니게임별 점수를 S/A/B/C 등급으로 변환한다.

처리:

1. 미니게임별 목표치를 가져온다.
2. 달성률을 계산한다.
3. 90% 이상 S, 70% 이상 A, 40% 이상 B, 그 외 C를 반환한다.

### 11.7 `handleMinigameResult(minigameId, grade)`

역할:

- 미니게임 결과를 본 게임 상태에 반영한다.

처리:

1. 등급별 보상값을 계산한다.
2. 같은 미니게임 4회째부터 상태와 성장 보상을 50%로 줄인다.
3. `primaryStat`과 `secondaryStats`를 증가시킨다.
4. 어린 생명체 단계라면 `growth`를 증가시킨다.
5. 연결 행동 카운트를 1 증가시킨다.
6. `totalActionCount`를 1 증가시킨다.
7. 성향 기록 제한 5회 이내라면 `minigames.traits[trait]`를 증가시킨다.
8. A 이상이면 해당 성향을 추가로 +1 한다.
9. `playedTotal`, `playedById`, `bestGrades`, `gradePointsTotal`, `gradeCount`를 갱신한다.
10. `mood`와 `lastFeedback`을 갱신한다.
11. 저장한다.
12. 부화 또는 진화 가능 여부를 확인한다.

등급 점수:

| 등급 | gradePoint |
| --- | ---: |
| S | 4 |
| A | 3 |
| B | 2 |
| C | 1 |

평균 등급 계산:

```js
averageGradePoint = minigames.gradePointsTotal / minigames.gradeCount
```

### 11.8 `dismissMinigameEvent(eventId)`

역할:

- 사용자가 미니게임 이벤트 카드를 닫았을 때 재노출을 잠시 막는다.

처리:

1. `dismissedEventIds`에 이벤트 ID와 현재 `totalActionCount`를 저장한다.
2. 저장한다.
3. 성공 행동 2회가 지나면 다시 후보로 사용할 수 있다.

### 11.9 `canHatch(run)`

역할:

- 알이 부화 가능한지 확인한다.

반환:

- `true` 또는 `false`

조건:

- `run.stage === "egg"`
- 게임 내 경과 시간 30분 이상 또는 총 행동 수 6회 이상

### 11.10 `decideChild(run)`

역할:

- 알에서 어떤 어린 생명체가 나올지 결정한다.

처리:

1. 현재 알의 children 목록을 가져온다.
2. 행동 카운트와 미니게임 성향 기록을 합산해 `careScore`, `playScore`를 계산한다.
3. `playScore > careScore`이면 Play 타입을 선택한다.
4. 아니면 Care 타입을 선택한다.

### 11.11 `canEvolve(run)`

역할:

- 어린 생명체가 성인체로 진화 가능한지 확인한다.

조건:

- `run.stage === "child"`
- 게임 내 경과 시간 120분 이상 또는 `growth >= 100`

### 11.12 `decideAdult(run)`

역할:

- 최종 성인체를 결정한다.

처리:

1. 현재 어린 생명체 데이터를 가져온다.
2. 미니게임 평균 등급과 성향 기록을 계산한다.
3. Neglect 조건과 미니게임 구제 조건을 함께 확인한다.
4. 미니게임 Signature 조건을 확인한다.
5. Balanced 조건과 미니게임 보정을 확인한다.
6. 나머지는 Signature로 둔다.
7. 어린 생명체 데이터의 `adults` 매핑에서 최종 ID를 반환한다.

### 11.13 `generateWish(run)`

역할:

- 현재 상황에 맞는 작은 부탁을 생성한다.

처리:

1. 핵심 상태 중 35 미만인 수치가 있으면 해당 수치를 회복하는 행동을 우선한다.
2. 낮은 수치가 없으면 생명체 성격에 맞는 행동을 우선한다.
3. 직전 부탁과 같은 `actionKey`는 피한다.
4. 후보가 여러 개면 고정 순서 `feed -> play -> wash -> sleep`에서 첫 번째를 선택한다.

상태별 행동 매핑:

| 조건 | 부탁 행동 |
| --- | --- |
| `hunger < 35` | `feed` |
| `happiness < 35` | `play` |
| `cleanliness < 35` | `wash` |
| `energy < 35` | `sleep` |
| Care 성격 | `feed` 또는 `wash` |
| Play 성격 | `play` |

반환 예:

```js
{
  id: "wish_feed_1776592800000",
  actionKey: "feed",
  text: "배가 꼬르륵해. 먹이를 한 번 줄까?",
  createdAtActionCount: 4,
  completed: false
}
```

### 11.14 `resolveWish(run, actionKey)`

역할:

- 행동 성공 후 현재 부탁 완료 여부를 확인한다.

처리:

1. `currentWish.actionKey === actionKey`이면 완료 처리한다.
2. 단계별 보상을 적용한다.
3. `lastWishActionKey`를 갱신한다.
4. 새 부탁을 생성한다.
5. 현재 부탁 생성 이후 성공 행동이 3회 이상 지났다면 완료 없이 새 부탁으로 교체한다.

반환:

```js
{
  completed: true,
  message: "고마워! 조금 더 가까워졌어."
}
```

### 11.15 `applyRhythmBonus(run)`

역할:

- 서로 다른 행동 3개 연속 성공 시 보너스를 지급한다.

처리:

1. `recentActions`의 마지막 3개를 확인한다.
2. 3개가 모두 다르면 보너스를 지급한다.
3. `lastRhythmBonusAtActionCount`가 현재 `totalActionCount`와 같으면 중복 지급하지 않는다.
4. 보너스 후 `lastRhythmMessage`에 "리듬이 좋아!"를 저장한다.

### 11.16 `resolveMood(run)`

역할:

- 현재 상태값 기반으로 `mood`를 결정한다.

처리:

1. `hunger < 30`이면 `hungry`
2. 아니고 `energy < 30`이면 `sleepy`
3. 아니고 `cleanliness < 30`이면 `messy`
4. 아니고 `happiness < 30`이면 `lonely`
5. 아니고 핵심 상태 4개가 모두 60 이상이면 `happy`
6. 아니면 `normal`

### 11.17 `getRecommendedCollectionTarget(collection, preferredEggId)`

역할:

- 결과 화면과 도감 화면에 표시할 다음 목표를 고른다.

처리:

1. `preferredEggId`와 연결된 미수집 성인체를 먼저 찾는다.
2. 없으면 전체 미수집 성인체를 찾는다.
3. 있으면 해당 성인체의 `hint`, 연결 알 이름, 연결 어린 생명체 이름을 반환한다.
4. 없으면 전체 완료 메시지를 반환한다.

## 12. UI 문구

### 12.1 행동 성공 문구

| 행동 | 문구 |
| --- | --- |
| 먹이 | "맛있게 먹었어!" |
| 놀기 | "신나게 놀았어!" |
| 씻기 | "반짝반짝해졌어!" |
| 재우기 | "포근하게 쉬는 중이야." |

### 12.2 상태 낮음 문구

| 상태 | 문구 |
| --- | --- |
| 포만감 낮음 | "배가 꼬르륵해." |
| 기분 낮음 | "조금 심심해 보여." |
| 청결 낮음 | "씻겨주면 좋아할 것 같아." |
| 기력 낮음 | "눈이 스르르 감겨." |

### 12.3 결과 문구

부화:

- "작은 친구가 세상 밖으로 나왔어."
- "네 돌봄을 기억하고 있는 것 같아."

진화:

- "함께한 시간이 새로운 모습이 되었어."
- "도감에 새로운 기록이 남았어."

도감 신규 등록:

- "처음 만난 친구야!"

이미 등록된 성인체:

- "이미 만난 적 있는 친구야."

### 12.4 작은 부탁 문구

| 행동 | 부탁 문구 |
| --- | --- |
| 먹이 | "배가 꼬르륵해. 먹이를 한 번 줄까?" |
| 놀기 | "몸이 근질근질한가 봐. 같이 놀까?" |
| 씻기 | "반짝하게 씻고 싶은 눈치야." |
| 재우기 | "눈이 스르르 감겨. 쉬게 해줄까?" |

부탁 완료:

- "고마워! 조금 더 가까워졌어."
- "좋아하는 걸 기억해줬네."
- "방금 돌봄이 마음에 든 것 같아."

### 12.5 리듬과 도감 목표 문구

돌봄 리듬:

- "리듬이 좋아!"
- "척척 맞아가고 있어."
- "오늘 돌봄은 꽤 근사해."

도감 목표:

- "다음에는 균형 있게 돌보면 새로운 모습이 나올지도 몰라."
- "더 활발하게 놀아주면 다른 길이 열릴 수 있어."
- "조금 다른 방식으로 돌보면 아직 못 본 친구를 만날 수 있어."
- "이 알에서 아직 만나지 못한 친구가 있어."

### 12.6 미니게임 문구

시작:

- "짧게 같이 놀아볼까?"
- "이번엔 작은 놀이를 해보자!"
- "잘 못해도 괜찮아. 같이 하면 돼!"

결과:

| 등급 | 문구 |
| --- | --- |
| S | "완벽해! 반짝반짝한 시간이었어." |
| A | "아주 좋아! 즐거운 기억이 생겼어." |
| B | "괜찮아! 함께해서 기분이 좋아졌어." |
| C | "같이 해줘서 고마워." |

재도전:

- "한 번 더 해볼래?"
- "이번엔 조금 다르게 해보자."
- "쉬었다가 다시 해도 좋아."

## 13. 아트와 에셋 명세

### 13.1 에셋 규격

MVP에서는 SVG를 권장한다.

| 종류 | 권장 크기 | 경로 |
| --- | --- | --- |
| 알 | 320x320 | `assets/eggs/{id}.svg` |
| 어린 생명체 | 360x360 | `assets/children/{id}.svg` |
| 성인체 | 420x420 | `assets/adults/{id}.svg` |
| 배경 | 720x1280 | `assets/backgrounds/{theme}.svg` |
| UI 아이콘 | 64x64 | `assets/ui/{name}.svg` |
| 미니게임 오브젝트 | 96x96 | `assets/minigames/{minigameId}/{object}.svg` |
| 미니게임 배경 | 720x960 | `assets/minigames/{minigameId}/background.svg` |

에셋이 없는 상태에서도 기능 검증이 가능하도록, 이미지 로드 실패 시 CSS 플레이스홀더를 표시한다.

### 13.2 캐릭터 스타일

- 둥근 몸
- 큰 눈
- 작은 팔다리
- 외곽선은 얇고 부드럽게
- 색은 알 테마와 연결
- Neglect 타입도 불쾌하지 않게 귀엽게 표현

### 13.3 필수 애니메이션

| 상황 | 연출 |
| --- | --- |
| 기본 대기 | 2초 주기로 살짝 위아래 움직임 |
| 행동 성공 | 0.4초 통통 튐 |
| 배고픔 | 몸이 살짝 처짐 |
| 졸림 | 눈꺼풀 또는 말풍선 `Zzz` |
| 부화 | 알 흔들림 3회 후 반짝임 |
| 진화 | 캐릭터 주변 빛 입자 후 성인체 표시 |

CSS animation으로 구현한다. Canvas는 사용하지 않는다.

## 14. 반응형 및 접근성

### 14.1 반응형 기준

- 최소 지원 너비: 320px
- 권장 기준 너비: 360px
- 최대 콘텐츠 너비: 480px
- 세로 스크롤은 허용하지만 메인 행동 버튼은 첫 화면 하단에 보여야 한다.

### 14.2 터치 영역

- 주요 버튼 최소 높이: 48px
- 카드 터치 영역 최소 높이: 96px
- 버튼 사이 간격: 8px 이상

### 14.3 접근성

- 모든 버튼은 실제 `button` 요소를 사용한다.
- 이미지에는 `alt`를 넣는다.
- 상태 바는 색만으로 의미를 전달하지 않고 텍스트 라벨도 제공한다.
- 모달은 ESC 또는 닫기 버튼으로 닫을 수 있게 한다.
- 사운드는 기본 꺼짐으로 시작한다.

## 15. 오류와 예외 처리

### 15.1 존재하지 않는 ID

저장 데이터에 존재하지 않는 `eggId`, `childId`, `adultId`가 있으면 다음처럼 처리한다.

- 콘솔 경고 출력
- 현재 회차를 종료하지 않고 알 선택 화면으로 복구
- 도감 데이터는 유지

### 15.2 localStorage 사용 불가

브라우저 정책으로 `localStorage`가 실패할 수 있다.

처리:

- 메모리 저장소로 대체한다.
- 화면에 짧은 안내 표시: "이 브라우저에서는 저장이 유지되지 않을 수 있어."
- 새로고침 후 데이터 유지가 안 될 수 있음을 감수한다.

### 15.3 쿨다운 중 입력

쿨다운 중인 행동은 상태를 바꾸지 않는다.

- 버튼에 남은 초 표시
- 말풍선으로 안내
- 카운트 증가 없음
- 저장 없음

## 16. 개발 파일 구조

```text
/
  index.html
  gameplan.md
  assets/
    eggs/
    children/
    adults/
    backgrounds/
    minigames/
    ui/
  src/
    main.js
    config.js
    data/
      eggs.js
      children.js
      adults.js
      minigames.js
    systems/
      gameState.js
      timeSystem.js
      actions.js
      evolution.js
      funSystem.js
      minigameSystem.js
      minigameEvents.js
      storage.js
      collection.js
    ui/
      router.js
      screens/
        eggSelectScreen.js
        careScreen.js
        minigameScreen.js
        hatchResultScreen.js
        evolveResultScreen.js
        collectionScreen.js
      components/
        statBar.js
        creatureView.js
        modal.js
  styles/
    main.css
```

## 17. 개발 우선순위

1. `config.js`에 상수 정의
2. 콘텐츠 데이터 4종 작성: 알, 어린 생명체, 성인체, 미니게임
3. 저장소 초기화와 기본 데이터 생성
4. 라우터와 화면 전환 구현
5. 알 선택 화면 구현
6. 새 회차 생성 구현
7. 메인 육성 화면 구현
8. 시간 경과 반영 구현
9. 행동 처리와 쿨다운 구현
10. 작은 부탁, 기분 변화, 돌봄 리듬 구현
11. 미니게임 데이터, 이벤트 카드, 결과 보상 처리 구현
12. MVP 미니게임 4종 구현
13. 부화 판정과 부화 결과 화면 구현
14. 진화 판정과 진화 결과 화면 구현
15. 도감 등록과 도감 화면 구현
16. 다음 도감 목표 추천 구현
17. 기본 애니메이션과 피드백 문구 적용
18. 새로고침, 재접속, 저장 오류 테스트

## 18. 완료 기준

### 18.1 기능 완료 기준

- 저장 데이터가 없으면 알 선택 화면이 뜬다.
- 알 2종 중 하나를 선택해 회차를 시작할 수 있다.
- 메인 화면에서 4개 행동을 실행할 수 있다.
- 행동마다 상태값, 카운트, 쿨다운이 반영된다.
- 현재 작은 부탁이 표시되고, 맞는 행동을 하면 보상이 지급된다.
- 서로 다른 행동 3개 연속 성공 시 돌봄 리듬 보너스가 발동한다.
- 상태에 따라 말풍선과 `mood`가 바뀐다.
- 조건에 맞는 미니게임 이벤트 카드가 표시된다.
- MVP 미니게임 4종을 플레이할 수 있다.
- 미니게임 결과 등급이 상태, 성장, 성향 기록에 반영된다.
- 미니게임 성향이 부화와 진화 판정에 영향을 준다.
- 상태값은 새로고침 후에도 유지된다.
- 일정 시간 또는 행동 횟수 조건으로 알이 부화한다.
- 부화 결과가 판정 규칙에 따라 결정된다.
- 어린 생명체가 일정 시간 또는 성장 포인트 조건으로 진화한다.
- 진화 결과가 판정 규칙에 따라 결정된다.
- 성인체가 도감에 등록된다.
- 도감에서 수집/미수집 상태가 보인다.
- 결과 화면과 도감 화면에서 다음 목표 힌트가 보인다.
- 회차 종료 후 다시 키우기를 할 수 있다.

### 18.2 테스트 시나리오

#### 시나리오 A: Care 부화

1. 새싹알 선택
2. 먹이 3회, 씻기 2회, 재우기 1회 실행
3. 총 행동 6회 달성
4. 봉봉새싹으로 부화해야 한다.

#### 시나리오 B: Play 부화

1. 물방울알 선택
2. 놀기 4회, 먹이 1회, 씻기 1회 실행
3. 총 행동 6회 달성
4. 포롱으로 부화해야 한다.

#### 시나리오 C: Balanced 진화

1. 어린 생명체 단계 진입
2. 4개 행동을 고르게 실행
3. 핵심 상태 평균 65 이상 유지
4. 총 행동 8회 이상 달성
5. Balanced 성인체로 진화해야 한다.

#### 시나리오 D: Neglect 진화

1. 어린 생명체 단계 진입
2. 행동을 거의 하지 않고 시간 만료
3. 핵심 상태 평균 40 미만 또는 총 행동 4회 미만
4. Neglect 성인체로 진화해야 한다.

#### 시나리오 E: 저장 유지

1. 회차 시작
2. 먹이 1회 실행
3. 페이지 새로고침
4. 먹이 카운트와 상태값이 유지되어야 한다.

#### 시나리오 F: 도감 등록

1. 성인체 결과 화면 도달
2. 도감 보기 클릭
3. 해당 성인체가 컬러 카드로 표시되어야 한다.
4. 미수집 성인체는 실루엣과 힌트만 보여야 한다.

#### 시나리오 G: 작은 부탁

1. 회차 시작
2. 작은 부탁이 1개 표시되는지 확인
3. 부탁에 맞는 행동 실행
4. `affection` 보상이 지급되고 새 부탁이 생성되어야 한다.

#### 시나리오 H: 돌봄 리듬

1. 먹이 실행
2. 놀기 실행
3. 씻기 실행
4. "리듬이 좋아!" 피드백과 보너스가 적용되어야 한다.

#### 시나리오 I: 기분 변화

1. 테스트 데이터로 `hunger`를 20으로 설정
2. 화면 갱신
3. `mood`가 `hungry`가 되고 배고픔 말풍선이 표시되어야 한다.

#### 시나리오 J: 다음 목표 추천

1. 성인체 1종 수집
2. 결과 화면 진입
3. 같은 알 계열의 미수집 성인체 힌트가 추천되어야 한다.

#### 시나리오 K: 미니게임 이벤트 표시

1. 테스트 데이터로 `hunger`를 35로 설정
2. 메인 육성 화면 갱신
3. `need_help` 이벤트 카드가 표시되어야 한다.
4. 추천 미니게임은 `foodCatch`여야 한다.

#### 시나리오 L: 미니게임 보상

1. `foodCatch`를 시작
2. A 등급으로 종료
3. `hunger`, `affection`, `minigames.traits.gourmet`이 증가해야 한다.
4. 연결 행동인 `feedCount`와 `totalActionCount`가 1 증가해야 한다.

#### 시나리오 M: 미니게임 부화 영향

1. 새싹알 선택
2. `foodCatch` A 등급 2회, `bubbleWash` B 등급 1회 실행
3. Care 점수가 Play 점수보다 높아져야 한다.
4. 부화 시 봉봉새싹이 나와야 한다.

#### 시나리오 N: 미니게임 진화 보정

1. 어린 생명체 단계 진입
2. 서로 다른 미니게임 2종 이상을 B 이상으로 완료
3. 기본 행동 카운트 균형 차이가 6이어도 Balanced 후보가 되어야 한다.
4. 결과 화면에 가장 강한 미니게임 성향이 표시되어야 한다.

## 19. 확장 설계 메모

### 19.1 2차 확장

- 알 8종 전체 추가
- 알마다 어린 생명체 4종으로 확장
- 어린 생명체마다 성인체 8종으로 확장
- `sleep`, `mystery`, `rare`, `gourmet`, `wise`, `lovely`, `wild` 타입 추가
- 알록달록 기억 카드, 둥실둥실 구름 점프, 반짝 씨앗 심기, 비밀 발자국 찾기 추가
- 분기형 선택 이벤트 시스템 추가
- 도감 힌트 세분화
- 배경 시간대 변화 추가
- 재화와 장식품 추가

### 19.2 3차 확장

- 계정 저장
- PWA 설치
- 웹 푸시 알림
- 친구 도감 구경
- 기간 한정 알
- 이벤트 전용 진화
- 장식형 유료 아이템

## 20. 핵심 디자인 원칙

- 플레이어를 벌주지 않는다. 부족한 관리도 다른 발견으로 보이게 한다.
- 한 회차는 짧고 명확하게 끝난다.
- 결과는 랜덤이 아니라 플레이 기록에서 나온다.
- 매 접속마다 작은 부탁이나 다음 목표처럼 즉시 할 일이 보여야 한다.
- 같은 버튼 반복보다 여러 방식의 돌봄이 더 기분 좋게 느껴져야 한다.
- 미니게임은 초등학생이 3초 안에 이해하고 웃으며 끝낼 수 있어야 한다.
- 미니게임 결과는 숫자 보상보다 "내가 같이 놀아줬다"는 기억으로 남아야 한다.
- 도감 힌트는 정답을 말하지 않고 다음 시도를 유도한다.
- 첫 구현은 콘텐츠 양보다 완성된 한 회차 흐름을 우선한다.
- 모바일웹에서는 접속, 행동, 저장, 재접속이 부드러운 것이 가장 중요하다.
