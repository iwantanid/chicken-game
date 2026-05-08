import test from "node:test";
import assert from "node:assert/strict";
import { createContentRepository } from "../../src/data/contentRepository.js";

test("fallback content exposes MVP eggs and adults", () => {
  const content = createContentRepository(null);

  assert.deepEqual(content.getEggs().map((egg) => egg.id), ["egg_leaf", "egg_drop"]);
  assert.deepEqual(content.getEggs().map((egg) => egg.name), ["잎새알", "물방울알"]);
  assert.equal(content.getAdults().length, 12);
  assert.equal(content.getAllAdults().length, 256);
});

test("fallback content maps MVP eggs to care and play children", () => {
  const content = createContentRepository(null);

  const leafChildren = content.getChildrenForEgg("egg_leaf").map((child) => child.personality).sort();
  const dropChildren = content.getChildrenForEgg("egg_drop").map((child) => child.personality).sort();

  assert.deepEqual(leafChildren, ["care", "play"]);
  assert.deepEqual(dropChildren, ["care", "play"]);
});

test("signature adult mapping returns a stable adult candidate", () => {
  const content = createContentRepository(null);

  const adult = content.getAdultForResult("leaf_child_play", "signature");

  assert.equal(adult.childId, "leaf_child_play");
  assert.equal(adult.id, "leaf_play_adult_wild");
  assert.equal(adult.resultType, "wild");
  assert.equal(adult.resultCategoryKey, "signature");
  assert.equal(adult.resultCategory, "특별 성장");
});

test("resultCategory display text keeps MVP judgement separate from asset resultType", () => {
  const content = createContentRepository(null);

  const careSignature = content.getAdultForResult("leaf_child_care", "signature");
  const playSignature = content.getAdultForResult("drop_child_play", "signature");
  const extended = content.getAdultById("leaf_care_adult_wild");

  assert.equal(careSignature.name, "다정한 잎친구");
  assert.equal(careSignature.resultType, "lovely");
  assert.equal(careSignature.resultCategoryKey, "signature");
  assert.equal(careSignature.resultCategory, "특별 성장");
  assert.equal(playSignature.resultType, "wild");
  assert.equal(playSignature.resultCategory, "특별 성장");
  assert.equal(extended.resultCategoryKey, "extended");
  assert.equal(extended.resultCategory, "숨은 모습");
});

test("manifest English names do not override friendly Korean display text", () => {
  const content = createContentRepository({
    eggs: [
      { id: "egg_leaf", name: "Leaf Egg", description: "English description", file: "assets/png/eggs/egg_leaf.png" }
    ],
    children: [
      { id: "leaf_child_care", name: "Leaf Care Child", description: "English child", file: "assets/png/children/leaf_child_care.png" }
    ],
    adults: [
      { id: "leaf_care_adult_balanced", name: "Leaf Adult", description: "English adult", hint: "English hint" }
    ]
  });

  assert.equal(content.getEggById("egg_leaf").name, "잎새알");
  assert.equal(content.getEggById("egg_leaf").description, "작은 새싹 무늬가 있는 초록 알.");
  assert.equal(content.getChildById("leaf_child_care").name, "초록이");
  assert.equal(content.getAdultById("leaf_care_adult_balanced").name, "숲빛 초록이");
  assert.equal(
    content.getAdultById("leaf_care_adult_balanced").hint,
    "먹이, 놀기, 씻기, 재우기를 골고루 돌보면 만날 수 있어."
  );
});

test("visible content fields are non-empty Korean strings", () => {
  const content = createContentRepository(null);
  const visibleItems = [
    ...content.getEggs(),
    ...content.getChildrenForEgg("egg_leaf"),
    ...content.getChildrenForEgg("egg_drop"),
    ...content.getAdults()
  ];

  for (const item of visibleItems) {
    assert.match(item.name, /[가-힣]/);
    if (item.description) assert.match(item.description, /[가-힣]/);
    if (item.hint) assert.match(item.hint, /[가-힣]/);
  }
});
