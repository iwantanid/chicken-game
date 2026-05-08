export const THEMES = [
  {
    id: "leaf",
    eggId: "egg_leaf",
    eggName: "잎새알",
    eggDescription: "작은 새싹 무늬가 있는 초록 알.",
    adultPrefix: "잎새"
  },
  {
    id: "drop",
    eggId: "egg_drop",
    eggName: "물방울알",
    eggDescription: "맑은 물방울처럼 반짝이는 파란 알.",
    adultPrefix: "방울"
  },
  {
    id: "spark",
    eggId: "egg_spark",
    eggName: "반짝알",
    eggDescription: "톡톡 튀는 빛을 품은 노란 알.",
    adultPrefix: "반짝"
  },
  {
    id: "flame",
    eggId: "egg_flame",
    eggName: "불씨알",
    eggDescription: "따뜻한 불씨가 살짝 빛나는 알.",
    adultPrefix: "불씨"
  },
  {
    id: "cloud",
    eggId: "egg_cloud",
    eggName: "구름알",
    eggDescription: "몽실몽실한 구름결을 닮은 알.",
    adultPrefix: "구름"
  },
  {
    id: "moon",
    eggId: "egg_moon",
    eggName: "달빛알",
    eggDescription: "밤하늘 달빛을 조용히 품은 알.",
    adultPrefix: "달빛"
  },
  {
    id: "stone",
    eggId: "egg_stone",
    eggName: "조약돌알",
    eggDescription: "동글동글 단단한 조약돌 같은 알.",
    adultPrefix: "조약돌"
  },
  {
    id: "berry",
    eggId: "egg_berry",
    eggName: "열매알",
    eggDescription: "달콤한 열매 향이 나는 붉은 알.",
    adultPrefix: "열매"
  }
];

export const PERSONALITIES = ["care", "play", "sleep", "mystery"];
export const RESULT_TYPES = ["balanced", "lovely", "wild", "wise", "sleepy", "gourmet", "rare", "neglect"];
export const MVP_EGG_IDS = ["egg_leaf", "egg_drop"];
export const MVP_PERSONALITIES = ["care", "play"];

export const SIGNATURE_RESULT_BY_PERSONALITY = {
  care: "lovely",
  play: "wild",
  sleep: "sleepy",
  mystery: "rare"
};

export const RESULT_CATEGORY_LABELS = {
  balanced: "고른 성장",
  signature: "특별 성장",
  neglect: "새로운 발견",
  extended: "숨은 모습"
};

const PERSONALITY_LABELS = {
  care: "돌봄",
  play: "놀이",
  sleep: "꿈잠",
  mystery: "비밀"
};

const RESULT_NAMES = {
  balanced: "고른별",
  lovely: "다정별",
  wild: "폴짝별",
  wise: "생각별",
  sleepy: "새근별",
  gourmet: "든든별",
  rare: "비밀별",
  neglect: "자유별"
};

const CHILD_NAMES = {
  leaf_care: "초록이",
  leaf_play: "통통잎",
  leaf_sleep: "새근잎",
  leaf_mystery: "숨은잎",
  drop_care: "방울이",
  drop_play: "퐁퐁이",
  drop_sleep: "졸방울",
  drop_mystery: "안개방울",
  spark_care: "반디",
  spark_play: "톡톡반짝",
  spark_sleep: "졸린반짝",
  spark_mystery: "숨어반짝",
  flame_care: "따끈이",
  flame_play: "폴짝불씨",
  flame_sleep: "꾸벅불씨",
  flame_mystery: "숨은불씨",
  cloud_care: "몽실이",
  cloud_play: "둥둥이",
  cloud_sleep: "포근구름",
  cloud_mystery: "수수구름",
  moon_care: "달콩이",
  moon_play: "반달이",
  moon_sleep: "꿈달이",
  moon_mystery: "비밀달",
  stone_care: "돌봄돌이",
  stone_play: "데굴이",
  stone_sleep: "꾸벅돌이",
  stone_mystery: "수수돌이",
  berry_care: "열매미",
  berry_play: "톡톡열매",
  berry_sleep: "새근열매",
  berry_mystery: "숨은열매"
};

const MVP_ADULT_NAMES = {
  leaf_care_adult_balanced: "숲빛 초록이",
  leaf_care_adult_lovely: "다정한 잎친구",
  leaf_care_adult_neglect: "자유잎 방랑이",
  leaf_play_adult_balanced: "푸른 리듬잎",
  leaf_play_adult_wild: "폴짝 잎챔프",
  leaf_play_adult_neglect: "느긋잎 둥실이",
  drop_care_adult_balanced: "맑은 방울이",
  drop_care_adult_lovely: "포근한 물방울",
  drop_care_adult_neglect: "자유방울 여행자",
  drop_play_adult_balanced: "찰랑 방울별",
  drop_play_adult_wild: "튀어오른 퐁퐁",
  drop_play_adult_neglect: "흐르는 방울이"
};

export function buildFallbackContent() {
  const eggs = THEMES.map((theme) => ({
    id: theme.eggId,
    name: theme.eggName,
    description: theme.eggDescription,
    theme: theme.id,
    file: `assets/png/eggs/${theme.eggId}.png`,
    children: PERSONALITIES.map((personality) => getChildId(theme.id, personality)),
    enabledInMvp: isMvpEgg(theme.eggId)
  }));

  const children = THEMES.flatMap((theme) =>
    PERSONALITIES.map((personality) => {
      const id = getChildId(theme.id, personality);
      return {
        id,
        name: CHILD_NAMES[`${theme.id}_${personality}`] ?? `${theme.adultPrefix} ${PERSONALITY_LABELS[personality]}`,
        description: getChildDescription(theme, personality),
        eggId: theme.eggId,
        theme: theme.id,
        personality,
        file: `assets/png/children/${id}.png`,
        adults: buildAdultMap(theme.id, personality),
        enabledInMvp: isMvpEgg(theme.eggId) && MVP_PERSONALITIES.includes(personality)
      };
    })
  );

  const adults = THEMES.flatMap((theme) =>
    PERSONALITIES.flatMap((personality) =>
      RESULT_TYPES.map((resultType) => {
        const id = getAdultId(theme.id, personality, resultType);
        const resultCategoryKey = getResultCategoryFor(personality, resultType);
        return {
          id,
          name: getAdultName(theme, personality, resultType),
          description: getAdultDescription(theme, personality, resultType, resultCategoryKey),
          childId: getChildId(theme.id, personality),
          theme: theme.id,
          personality,
          resultType,
          resultCategory: RESULT_CATEGORY_LABELS[resultCategoryKey],
          resultCategoryKey,
          resultCategoryLabel: RESULT_CATEGORY_LABELS[resultCategoryKey],
          file: `assets/png/adults/${id}.png`,
          hint: getHint(resultType, resultCategoryKey),
          enabledInMvp: isMvpAdult(theme.eggId, personality, resultType)
        };
      })
    )
  );

  return { eggs, children, adults };
}

export function getChildId(themeId, personality) {
  return `${themeId}_child_${personality}`;
}

export function getAdultId(themeId, personality, resultType) {
  return `${themeId}_${personality}_adult_${resultType}`;
}

export function getSignatureResultType(personality) {
  return SIGNATURE_RESULT_BY_PERSONALITY[personality] ?? "wild";
}

// resultType is the asset suffix. resultCategoryKey is the gameplay result key;
// resultCategory is the Korean display label derived from that key.
export function getResultCategoryFor(personality, resultType) {
  if (resultType === "balanced" || resultType === "neglect") return resultType;
  return resultType === getSignatureResultType(personality) ? "signature" : "extended";
}

function buildAdultMap(themeId, personality) {
  const signature = getSignatureResultType(personality);
  return {
    balanced: getAdultId(themeId, personality, "balanced"),
    signature: getAdultId(themeId, personality, signature),
    neglect: getAdultId(themeId, personality, "neglect")
  };
}

function isMvpEgg(eggId) {
  return MVP_EGG_IDS.includes(eggId);
}

function isMvpAdult(eggId, personality, resultType) {
  if (!isMvpEgg(eggId) || !MVP_PERSONALITIES.includes(personality)) return false;
  return getResultCategoryFor(personality, resultType) !== "extended";
}

function getChildDescription(theme, personality) {
  const descriptions = {
    care: `${theme.eggName}에서 나온 다정한 돌봄형 친구.`,
    play: `${theme.eggName}에서 나온 신나는 놀이형 친구.`,
    sleep: `${theme.eggName}에서 나온 포근한 휴식형 친구.`,
    mystery: `${theme.eggName}에서 나온 호기심 많은 비밀형 친구.`
  };
  return descriptions[personality] ?? `${theme.eggName}에서 나온 작은 친구.`;
}

function getAdultName(theme, personality, resultType) {
  const id = getAdultId(theme.id, personality, resultType);
  return MVP_ADULT_NAMES[id] ?? `${theme.adultPrefix} ${PERSONALITY_LABELS[personality]} ${RESULT_NAMES[resultType]}`;
}

function getAdultDescription(theme, personality, resultType, resultCategory) {
  const categoryDescriptions = {
    balanced: "먹이, 놀기, 씻기, 재우기를 골고루 기억한 모습.",
    signature: "가장 많이 남은 돌봄 기억이 반짝 피어난 모습.",
    neglect: "조금 느슨했던 시간도 자기만의 매력으로 바꾼 모습.",
    extended: "나중에 더 넓은 도감에서 만날 수 있는 모습."
  };
  return `${theme.eggName}의 ${PERSONALITY_LABELS[personality]}형이 자란 ${RESULT_NAMES[resultType]} 모습. ${categoryDescriptions[resultCategory]}`;
}

function getHint(resultType, resultCategory) {
  if (resultCategory === "balanced") {
    return "먹이, 놀기, 씻기, 재우기를 골고루 돌보면 만날 수 있어.";
  }
  if (resultCategory === "neglect") {
    return "오래 못 돌본 시간도 자유로운 모습으로 남을 수 있어.";
  }

  const hints = {
    lovely: "따뜻한 돌봄과 애정이 쌓이면 가까워져.",
    wild: "신나게 놀며 활발한 기억을 많이 남기면 가까워져.",
    wise: "호기심과 차분한 시간이 쌓이면 가까워져.",
    sleepy: "편안한 휴식을 자주 주면 가까워져.",
    gourmet: "맛있는 먹이와 든든한 시간이 많으면 가까워져.",
    rare: "비밀스러운 단서를 자주 찾으면 가까워져."
  };
  return hints[resultType] ?? "다른 방식으로 돌보면 만날 수 있어.";
}
