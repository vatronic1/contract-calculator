const assert = require("node:assert/strict");
const { calculate, convertLootUnits, splitLootUnits } = require("./calculator");

const prices = {
  hearts: { zombie: 100, skeleton: 100, spider: 100, creeper: 100 },
  soulFlame: 500,
  contracts: { prosperity: 2000, shatter: 3000, tide: 4000, conquest: 5000 }
};

const loot = {
  deer: 31,
  meerkat: 45,
  giraffe: 15,
  elephant: 14,
  hippo: 30,
  flamingo: 31,
  turkey: 60,
  bear: 30
};

const result = calculate(prices, loot);

assert.equal(result.flame.method, "심장으로 제작");
assert.equal(result.flame.unitCost, 400);
assert.deepEqual(result.contracts.map((contract) => contract.quantity), [2, 0, 2, 2]);
assert.equal(result.totals.contracts, 6);
assert.equal(result.totals.flames, 12);
assert.equal(result.flame.heartsNeeded.zombie, 12);
assert.equal(result.remainingLoot.deer, 1);
assert.equal(result.remainingLoot.meerkat, 15);
assert.equal(result.remainingLoot.elephant, 14);

const prosperity = result.contracts[0];
assert.equal(prosperity.grossRevenue, 4000);
assert.equal(prosperity.fee, 200);
assert.equal(prosperity.netRevenue, 3800);
assert.equal(prosperity.materialCost, 1600);
assert.equal(prosperity.profitBeforeFee, 2400);
assert.equal(prosperity.profit, 2200);
assert.equal(result.totals.profitBeforeFee, 17200);
assert.equal(result.totals.profit, 16100);

const directResult = calculate({
  ...prices,
  soulFlame: 300
}, loot);
assert.equal(directResult.flame.method, "영혼불꽃 직접 구매");
assert.equal(directResult.flame.directFlamesNeeded, 12);
assert.equal(directResult.flame.heartsNeeded.zombie, 0);

assert.equal(convertLootUnits({ boxes: 1, sets: 2, items: 3 }), 3587);
assert.deepEqual(splitLootUnits(3587), { boxes: 1, sets: 2, items: 3 });
assert.equal(convertLootUnits({ boxes: "", sets: "", items: "" }), 0);

console.log("계약서 계산 테스트 통과");
