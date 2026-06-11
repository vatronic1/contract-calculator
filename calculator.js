(function attachCalculator(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ContractCalculator = api;
}(typeof globalThis !== "undefined" ? globalThis : this, function createCalculator() {
  const LOOT_PER_SOUL = 15;
  const FLAMES_PER_CONTRACT = 2;
  const SALES_FEE_RATE = 0.05;
  const SET_SIZE = 64;
  const BOX_SETS = 54;
  const BOX_SIZE = SET_SIZE * BOX_SETS;

  const contractDefinitions = [
    {
      id: "prosperity",
      name: "번영의 영혼 계약서",
      loot: ["deer", "meerkat"],
      lootNames: ["사슴의 뿔", "미어캣의 꼬리"]
    },
    {
      id: "shatter",
      name: "파쇄의 영혼 계약서",
      loot: ["giraffe", "elephant"],
      lootNames: ["기린의 가죽", "코끼리의 상아"]
    },
    {
      id: "tide",
      name: "만조의 영혼 계약서",
      loot: ["hippo", "flamingo"],
      lootNames: ["하마의 송곳니", "플라밍고의 부리"]
    },
    {
      id: "conquest",
      name: "정복의 영혼 계약서",
      loot: ["turkey", "bear"],
      lootNames: ["칠면조의 깃털", "곰의 발바닥"]
    }
  ];

  function toNonNegativeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
  }

  function toNonNegativeInteger(value) {
    return Math.floor(toNonNegativeNumber(value));
  }

  function convertLootUnits(units = {}) {
    return (toNonNegativeInteger(units.boxes) * BOX_SIZE)
      + (toNonNegativeInteger(units.sets) * SET_SIZE)
      + toNonNegativeInteger(units.items);
  }

  function splitLootUnits(totalItems) {
    const total = toNonNegativeInteger(totalItems);
    const boxes = Math.floor(total / BOX_SIZE);
    const afterBoxes = total % BOX_SIZE;
    const sets = Math.floor(afterBoxes / SET_SIZE);
    const items = afterBoxes % SET_SIZE;
    return { boxes, sets, items };
  }

  function calculate(prices = {}, loot = {}) {
    const heartCost = ["zombie", "skeleton", "spider", "creeper"]
      .reduce((sum, key) => sum + toNonNegativeNumber(prices.hearts?.[key]), 0);
    const directFlameCost = toNonNegativeNumber(prices.soulFlame);
    const useCraftedFlame = heartCost <= directFlameCost;
    const flameUnitCost = useCraftedFlame ? heartCost : directFlameCost;
    const acquisitionMethod = useCraftedFlame ? "심장으로 제작" : "영혼불꽃 직접 구매";

    const contracts = contractDefinitions.map((definition) => {
      const firstLoot = toNonNegativeInteger(loot[definition.loot[0]]);
      const secondLoot = toNonNegativeInteger(loot[definition.loot[1]]);
      const quantity = Math.min(
        Math.floor(firstLoot / LOOT_PER_SOUL),
        Math.floor(secondLoot / LOOT_PER_SOUL)
      );
      const salePrice = toNonNegativeNumber(prices.contracts?.[definition.id]);
      const grossRevenue = salePrice * quantity;
      const fee = grossRevenue * SALES_FEE_RATE;
      const netRevenue = grossRevenue - fee;
      const flameCount = quantity * FLAMES_PER_CONTRACT;
      const materialCost = flameCount * flameUnitCost;
      const profitBeforeFee = grossRevenue - materialCost;
      const profit = netRevenue - materialCost;
      const profitPerContract = quantity ? profit / quantity : (salePrice * (1 - SALES_FEE_RATE)) - (FLAMES_PER_CONTRACT * flameUnitCost);

      return {
        ...definition,
        quantity,
        salePrice,
        grossRevenue,
        fee,
        netRevenue,
        flameCount,
        materialCost,
        profitBeforeFee,
        profit,
        profitPerContract,
        isLoss: quantity > 0 && profit < 0
      };
    });

    const totals = contracts.reduce((result, contract) => ({
      contracts: result.contracts + contract.quantity,
      flames: result.flames + contract.flameCount,
      grossRevenue: result.grossRevenue + contract.grossRevenue,
      fee: result.fee + contract.fee,
      netRevenue: result.netRevenue + contract.netRevenue,
      materialCost: result.materialCost + contract.materialCost,
      profitBeforeFee: result.profitBeforeFee + contract.profitBeforeFee,
      profit: result.profit + contract.profit
    }), {
      contracts: 0,
      flames: 0,
      grossRevenue: 0,
      fee: 0,
      netRevenue: 0,
      materialCost: 0,
      profitBeforeFee: 0,
      profit: 0
    });

    const usedLoot = {};
    const remainingLoot = {};
    contractDefinitions.forEach((definition, index) => {
      definition.loot.forEach((lootKey) => {
        const owned = toNonNegativeInteger(loot[lootKey]);
        const used = contracts[index].quantity * LOOT_PER_SOUL;
        usedLoot[lootKey] = used;
        remainingLoot[lootKey] = owned - used;
      });
    });

    const heartsNeeded = useCraftedFlame ? totals.flames : 0;
    const directFlamesNeeded = useCraftedFlame ? 0 : totals.flames;

    return {
      constants: { LOOT_PER_SOUL, FLAMES_PER_CONTRACT, SALES_FEE_RATE },
      flame: {
        heartCost,
        directCost: directFlameCost,
        unitCost: flameUnitCost,
        method: acquisitionMethod,
        heartsNeeded: {
          zombie: heartsNeeded,
          skeleton: heartsNeeded,
          spider: heartsNeeded,
          creeper: heartsNeeded
        },
        directFlamesNeeded,
        savings: Math.abs(heartCost - directFlameCost) * totals.flames
      },
      contracts,
      totals,
      usedLoot,
      remainingLoot
    };
  }

  return {
    calculate,
    contractDefinitions,
    LOOT_PER_SOUL,
    FLAMES_PER_CONTRACT,
    SALES_FEE_RATE,
    SET_SIZE,
    BOX_SETS,
    BOX_SIZE,
    convertLootUnits,
    splitLootUnits
  };
}));
