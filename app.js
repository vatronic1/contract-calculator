const { calculate, convertLootUnits, splitLootUnits } = window.ContractCalculator;

const defaultPrices = {
  zombie: 1234,
  skeleton: 1170,
  spider: 1015,
  creeper: 2300,
  soulFlame: 7000,
  prosperity: 17000,
  shatter: 17000,
  tide: 17000,
  conquest: 17000
};

const priceKeys = [
  "zombie", "skeleton", "spider", "creeper",
  "soulFlame", "prosperity", "shatter", "tide", "conquest"
];
const lootKeys = [
  "deer", "meerkat", "giraffe", "elephant",
  "hippo", "flamingo", "turkey", "bear"
];
const lootNames = {
  deer: "사슴의 뿔",
  meerkat: "미어캣의 꼬리",
  giraffe: "기린의 가죽",
  elephant: "코끼리의 상아",
  hippo: "하마의 송곳니",
  flamingo: "플라밍고의 부리",
  turkey: "칠면조의 깃털",
  bear: "곰의 발바닥"
};

const $ = (selector) => document.querySelector(selector);
const numberValue = (id) => Math.max(0, Number(document.getElementById(id).value) || 0);
const integerValue = (id) => Math.floor(numberValue(id));
const money = (value) => `${Math.round(value).toLocaleString("ko-KR")}원`;

function collectInput() {
  return {
    prices: {
      hearts: {
        zombie: numberValue("price-zombie"),
        skeleton: numberValue("price-skeleton"),
        spider: numberValue("price-spider"),
        creeper: numberValue("price-creeper")
      },
      soulFlame: numberValue("price-soulFlame"),
      contracts: {
        prosperity: numberValue("price-prosperity"),
        shatter: numberValue("price-shatter"),
        tide: numberValue("price-tide"),
        conquest: numberValue("price-conquest")
      }
    },
    loot: Object.fromEntries(lootKeys.map((key) => [key, convertLootUnits({
      boxes: integerValue(`loot-${key}-boxes`),
      sets: integerValue(`loot-${key}-sets`),
      items: integerValue(`loot-${key}-items`)
    })]))
  };
}

function saveInputs() {
  const values = {};
  document.querySelectorAll("input").forEach((input) => {
    values[input.id] = input.value;
  });
  localStorage.setItem("contractCalculatorInputs", JSON.stringify(values));
}

function loadInputs() {
  priceKeys.forEach((key) => {
    document.getElementById(`price-${key}`).value = defaultPrices[key];
  });

  try {
    const values = JSON.parse(localStorage.getItem("contractCalculatorInputs") || "{}");
    lootKeys.forEach((key) => {
      const legacyValue = values[`loot-${key}`];
      if (legacyValue && values[`loot-${key}-items`] === undefined) {
        values[`loot-${key}-items`] = legacyValue;
      }
      delete values[`loot-${key}`];
    });
    Object.entries(values).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value;
    });
  } catch {
    localStorage.removeItem("contractCalculatorInputs");
  }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderResult(result) {
  $("#emptyResult").hidden = true;
  $("#results").hidden = false;
  $("#resultStatus").textContent = "계산 완료";
  $("#resultStatus").classList.add("complete");
  $("#flameMethod").textContent = result.flame.method;
  $("#savingBadge").textContent = `${money(result.flame.savings)} 절약`;
  $("#totalFlames").textContent = `${result.totals.flames.toLocaleString("ko-KR")}개`;
  $("#totalContracts").textContent = `${result.totals.contracts.toLocaleString("ko-KR")}개`;
  $("#totalCost").textContent = money(result.totals.materialCost);
  $("#totalProfitBeforeFee").textContent = money(result.totals.profitBeforeFee);
  $("#totalProfit").textContent = money(result.totals.profit);

  const profitBeforeSummary = $(".profit-before-summary");
  profitBeforeSummary.classList.toggle("loss", result.totals.profitBeforeFee < 0);
  const profitSummary = $(".profit-summary");
  profitSummary.classList.toggle("loss", result.totals.profit < 0);

  if (result.flame.method === "심장으로 제작") {
    const count = result.flame.heartsNeeded.zombie.toLocaleString("ko-KR");
    $("#purchaseGuide").textContent = `좀비·스켈레톤·거미·크리퍼 심장을 각각 ${count}개 구매해 영혼불꽃 ${result.totals.flames.toLocaleString("ko-KR")}개를 제작하세요. 영혼불꽃 1개당 비용은 ${money(result.flame.unitCost)}입니다.`;
  } else {
    $("#purchaseGuide").textContent = `영혼불꽃을 ${result.flame.directFlamesNeeded.toLocaleString("ko-KR")}개 직접 구매하세요. 영혼불꽃 1개당 비용은 ${money(result.flame.unitCost)}입니다.`;
  }

  $("#contractResults").innerHTML = result.contracts.map((contract) => `
    <article class="contract-result ${contract.isLoss ? "loss" : ""}">
      <div class="result-name">
        <strong>${contract.name}</strong>
        <small>${contract.lootNames[0]} 15 + ${contract.lootNames[1]} 15</small>
        ${contract.isLoss ? '<span class="loss-label">제작 시 손해</span>' : ""}
      </div>
      <div class="result-stat">
        <span>제작량</span>
        <strong>${contract.quantity.toLocaleString("ko-KR")}개</strong>
      </div>
      <div class="result-stat">
        <span>판매 총액</span>
        <strong>${money(contract.grossRevenue)}</strong>
      </div>
      <div class="result-stat">
        <span>수수료 / 실수령</span>
        <strong>-${money(contract.fee)} / ${money(contract.netRevenue)}</strong>
      </div>
      <div class="result-stat profit-before ${contract.profitBeforeFee < 0 ? "loss" : ""}">
        <span>수수료 전 수익</span>
        <strong>${money(contract.profitBeforeFee)}</strong>
      </div>
      <div class="result-stat profit">
        <span>수수료 후 수익</span>
        <strong>${money(contract.profit)}</strong>
      </div>
    </article>
  `).join("");

  $("#remainingGrid").innerHTML = lootKeys.map((key) => {
    const remaining = splitLootUnits(result.remainingLoot[key]);
    return `
      <div class="remaining-item">
        <span>${lootNames[key]}</span>
        <strong>${remaining.boxes}상자 ${remaining.sets}세트 ${remaining.items}개</strong>
      </div>
    `;
  }).join("");
}

function runCalculation() {
  const input = collectInput();
  const missingPriceInputs = priceKeys
    .map((key) => document.getElementById(`price-${key}`))
    .filter((inputElement) => numberValue(inputElement.id) <= 0);

  document.querySelectorAll(".money-input.invalid").forEach((element) => {
    element.classList.remove("invalid");
  });

  if (missingPriceInputs.length) {
    missingPriceInputs.forEach((inputElement) => {
      inputElement.closest(".money-input").classList.add("invalid");
    });
    missingPriceInputs[0].focus();
    showToast(`시세 ${missingPriceInputs.length}개를 더 입력해 주세요.`);
    return;
  }

  const totalLoot = Object.values(input.loot).reduce((sum, value) => sum + value, 0);
  if (totalLoot === 0) {
    showToast("보유 전리품 개수를 먼저 입력해 주세요.");
    return;
  }

  const result = calculate(input.prices, input.loot);
  renderResult(result);
  saveInputs();

  if (result.totals.contracts === 0) {
    showToast("짝이 되는 전리품이 각각 15개 이상 필요합니다.");
  } else {
    showToast("계산 결과를 업데이트했습니다.");
  }
}

function clearGroup(prefix, keys) {
  keys.forEach((key) => {
    if (prefix === "price") {
      document.getElementById(`price-${key}`).value = defaultPrices[key];
    } else {
      ["boxes", "sets", "items"].forEach((unit) => {
        document.getElementById(`loot-${key}-${unit}`).value = "";
      });
    }
  });
  $("#results").hidden = true;
  $("#emptyResult").hidden = false;
  $("#resultStatus").textContent = "계산 전";
  $("#resultStatus").classList.remove("complete");
  saveInputs();
}

$("#calculateButton").addEventListener("click", runCalculation);
$("#clearPrices").addEventListener("click", () => {
  clearGroup("price", priceKeys);
  showToast("시세를 기본값으로 되돌렸습니다.");
});
$("#clearLoot").addEventListener("click", () => {
  clearGroup("loot", lootKeys);
  showToast("전리품 입력을 초기화했습니다.");
});

document.querySelectorAll("input").forEach((input) => {
  input.addEventListener("input", () => {
    if (Number(input.value) < 0) input.value = "0";
    input.closest(".money-input")?.classList.remove("invalid");
    saveInputs();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") runCalculation();
  });
});

loadInputs();
