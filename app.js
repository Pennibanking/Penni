const builtInExpenses = [
  { id: "housingExpense", name: "Housing", color: "#286b50", advice: "Housing is hard to change quickly, so check roommate, aid, or campus housing options before lease season." },
  { id: "foodExpense", name: "Food", color: "#ff8566", advice: "Try a weekly grocery plan, campus pantry, or meal events before cutting meals." },
  { id: "transportExpense", name: "Transportation", color: "#6573ff", advice: "Compare transit passes, carpooling, walking routes, or campus shuttles." },
  { id: "schoolExpense", name: "School", color: "#ffd86b", advice: "Look for used books, library reserves, rentals, or department supply funds." },
  { id: "funExpense", name: "Subscriptions and fun", color: "#8d5cff", advice: "Pause one subscription or set a weekly fun-money cap and move the difference into savings." }
];

const defaultState = {
  activeMonth: getCurrentMonth(),
  jobIncome: 620,
  familySupport: 250,
  aidIncome: 400,
  housingExpense: 530,
  foodExpense: 260,
  transportExpense: 95,
  schoolExpense: 120,
  funExpense: 110,
  customExpenses: [
    { id: "phone", name: "Phone", amount: 55 }
  ],
  goalName: "Emergency fund",
  goalTarget: 900,
  goalSaved: 260,
  history: []
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

const state = loadState();
const simpleFields = [
  "activeMonth",
  "jobIncome",
  "familySupport",
  "aidIncome",
  "housingExpense",
  "foodExpense",
  "transportExpense",
  "schoolExpense",
  "funExpense",
  "goalName",
  "goalTarget",
  "goalSaved"
];

function getCurrentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function makeId(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `category-${Date.now()}`;
}

function loadState() {
  const saved = localStorage.getItem("penniBudgetState") || localStorage.getItem("campusBudgetState");
  if (!saved) return { ...defaultState };

  try {
    const parsed = JSON.parse(saved);
    return {
      ...defaultState,
      ...parsed,
      customExpenses: Array.isArray(parsed.customExpenses) ? parsed.customExpenses : defaultState.customExpenses,
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem("penniBudgetState", JSON.stringify(state));
  showBackupStatus("Your changes are saved locally in this browser.");
}

function showBackupStatus(message) {
  const status = document.getElementById("backupStatus");
  if (status) status.textContent = message;
}

function numberValue(id) {
  return Number(state[id]) || 0;
}

function getExpenseCategories(snapshot = state) {
  const builtIns = builtInExpenses.map((category) => ({
    ...category,
    amount: Number(snapshot[category.id]) || 0
  }));
  const custom = (snapshot.customExpenses || []).map((category, index) => ({
    id: category.id || `custom-${index}`,
    name: category.name || "Custom",
    amount: Number(category.amount) || 0,
    color: ["#315f72", "#b85c38", "#5d6f3a", "#8a5d84"][index % 4],
    advice: `${category.name || "This category"} is custom. Check whether it still belongs in the monthly plan.`
  }));

  return [...builtIns, ...custom];
}

function getTotals(snapshot = state) {
  const income = Number(snapshot.jobIncome || 0) + Number(snapshot.familySupport || 0) + Number(snapshot.aidIncome || 0);
  const expenses = getExpenseCategories(snapshot).reduce((sum, category) => sum + category.amount, 0);
  const left = income - expenses;
  const goalPercent = Number(snapshot.goalTarget)
    ? Math.min(100, Math.round((Number(snapshot.goalSaved || 0) / Number(snapshot.goalTarget)) * 100))
    : 0;

  return { income, expenses, left, goalPercent };
}

function makeSnapshot() {
  const totals = getTotals();
  return {
    month: state.activeMonth,
    jobIncome: numberValue("jobIncome"),
    familySupport: numberValue("familySupport"),
    aidIncome: numberValue("aidIncome"),
    housingExpense: numberValue("housingExpense"),
    foodExpense: numberValue("foodExpense"),
    transportExpense: numberValue("transportExpense"),
    schoolExpense: numberValue("schoolExpense"),
    funExpense: numberValue("funExpense"),
    customExpenses: state.customExpenses.map((category) => ({ ...category })),
    income: totals.income,
    expenses: totals.expenses,
    left: totals.left
  };
}

function updateFields() {
  simpleFields.forEach((field) => {
    const input = document.getElementById(field);
    if (input) input.value = state[field];
  });
}

function renderCustomCategories() {
  const container = document.getElementById("customCategoryList");
  container.innerHTML = state.customExpenses
    .map(
      (category) => `
        <div class="category-entry" data-category-id="${category.id}">
          <label>
            ${category.name}
            <input type="text" value="${category.name}" data-custom-name="${category.id}" />
          </label>
          <label>
            Amount
            <input type="number" min="0" value="${category.amount}" data-custom-amount="${category.id}" />
          </label>
          <button class="icon-button" aria-label="Remove ${category.name}" data-remove-category="${category.id}">x</button>
        </div>
      `
    )
    .join("");

  container.querySelectorAll("[data-custom-name]").forEach((input) => {
    input.addEventListener("input", () => {
      const category = state.customExpenses.find((item) => item.id === input.dataset.customName);
      if (category) category.name = input.value;
      updateAll();
    });
  });

  container.querySelectorAll("[data-custom-amount]").forEach((input) => {
    input.addEventListener("input", () => {
      const category = state.customExpenses.find((item) => item.id === input.dataset.customAmount);
      if (category) category.amount = Number(input.value) || 0;
      updateAll();
    });
  });

  container.querySelectorAll("[data-remove-category]").forEach((button) => {
    button.addEventListener("click", () => {
      state.customExpenses = state.customExpenses.filter((item) => item.id !== button.dataset.removeCategory);
      renderCustomCategories();
      updateAll();
    });
  });
}

function updateMetrics() {
  const { income, expenses, left, goalPercent } = getTotals();
  document.getElementById("incomeMetric").textContent = money.format(income);
  document.getElementById("expenseMetric").textContent = money.format(expenses);
  document.getElementById("savingsMetric").textContent = money.format(left);
  document.getElementById("goalMetric").textContent = `${goalPercent}%`;
  document.getElementById("profileBalance").textContent = money.format(left);

  const heroMessage = document.getElementById("heroMessage");
  const heroDetail = document.getElementById("heroDetail");
  const previous = getPreviousSnapshot();
  if (previous) {
    const change = left - previous.left;
    heroMessage.textContent = change >= 0 ? `You improved by ${money.format(change)} since last saved month.` : `You slipped by ${money.format(Math.abs(change))} since last saved month.`;
    heroDetail.textContent = change >= 0
      ? "That trend is worth protecting. Save this month when the numbers feel right."
      : "The dashboard can help you spot which category changed and where to adjust.";
  } else if (left > 150) {
    heroMessage.textContent = `You could save ${money.format(left)} this month.`;
    heroDetail.textContent = "Your plan has breathing room. Put some of the extra money toward your highest priority goal.";
  } else if (left >= 0) {
    heroMessage.textContent = "You are balanced, but the margin is tight.";
    heroDetail.textContent = "A small change in food, subscriptions, or transportation could make your month feel less stressful.";
  } else {
    heroMessage.textContent = `You are over budget by ${money.format(Math.abs(left))}.`;
    heroDetail.textContent = "Start with the largest flexible category and look for a smaller adjustment you can make this week.";
  }
}

function updateBars() {
  const categories = getExpenseCategories();
  const total = categories.reduce((sum, category) => sum + category.amount, 0) || 1;
  const container = document.getElementById("categoryBars");

  container.innerHTML = categories
    .map((category) => {
      const width = Math.max(4, Math.round((category.amount / total) * 100));
      const percentage = Math.round((category.amount / total) * 100);
      return `
        <div class="category-bar-row">
          <div class="bar-top"><strong>${category.name}</strong><span>${money.format(category.amount)} · ${percentage}%</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%; background:${category.color}"></div></div>
        </div>
      `;
    })
    .join("");
}

function getPreviousSnapshot() {
  const ordered = [...state.history].sort((a, b) => a.month.localeCompare(b.month));
  return ordered.filter((snapshot) => snapshot.month < state.activeMonth).at(-1) || null;
}

function updateInsights() {
  const { income, expenses, left } = getTotals();
  const categories = getExpenseCategories().sort((a, b) => b.amount - a.amount);
  const previous = getPreviousSnapshot();
  const insights = [];

  if (left < 0) {
    insights.push(`You need to free up ${money.format(Math.abs(left))} to balance ${state.activeMonth}.`);
  } else {
    insights.push(`Set aside ${money.format(Math.max(0, Math.round(left * 0.5)))} now so it does not disappear later.`);
  }

  if (categories[0]) {
    insights.push(`Largest category: ${categories[0].name}. ${categories[0].advice}`);
  }

  if (previous) {
    const previousCategories = getExpenseCategories(previous);
    const changes = categories.map((category) => {
      const oldCategory = previousCategories.find((item) => item.id === category.id || item.name === category.name);
      return { ...category, change: category.amount - (oldCategory?.amount || 0) };
    }).sort((a, b) => b.change - a.change);

    if (changes[0]?.change > 0) {
      insights.push(`${changes[0].name} rose by ${money.format(changes[0].change)} since ${previous.month}. That is the best place to investigate first.`);
    } else if (left > previous.left) {
      insights.push(`You are saving more than ${previous.month}. Keep the categories that helped you improve.`);
    }
  }

  if (expenses > income * 0.9) insights.push("Expenses are using most of your income. Look for aid, campus jobs, or fee waivers.");

  document.getElementById("insightList").innerHTML = insights.map((item) => `<li>${item}</li>`).join("");
}

function updateGoal() {
  const { left, goalPercent } = getTotals();
  const target = numberValue("goalTarget");
  const saved = numberValue("goalSaved");
  const remaining = Math.max(0, target - saved);
  const progress = document.getElementById("goalProgress");
  progress.style.width = `${goalPercent}%`;

  document.getElementById("goalCopy").textContent = `${state.goalName || "Your goal"} is ${goalPercent}% funded. ${money.format(remaining)} left to go.`;

  const advice = document.getElementById("goalAdvice");
  if (!target) {
    advice.textContent = "Choose a target amount so the app can build a savings pace.";
  } else if (left <= 0) {
    advice.textContent = "Focus on balancing the month first. Even a small expense cut could restart this goal.";
  } else {
    const months = Math.max(1, Math.ceil(remaining / left));
    advice.textContent = `If you save your monthly leftover, you can reach this goal in about ${months} month${months === 1 ? "" : "s"}.`;
  }
}

function drawTimeline() {
  const canvas = document.getElementById("timelineChart");
  const context = canvas.getContext("2d");
  const snapshots = [...state.history, makeSnapshot()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .filter((snapshot, index, list) => list.findIndex((item) => item.month === snapshot.month) === index)
    .slice(-6);

  const values = snapshots.length ? snapshots.map((snapshot) => snapshot.left) : [getTotals().left];
  const max = Math.max(...values, 0, 100);
  const min = Math.min(...values, 0);
  const width = canvas.width;
  const height = canvas.height;
  const padding = 48;
  const range = Math.max(1, max - min);

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#fbfcf8";
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "#dfe6df";
  context.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const y = padding + ((height - padding * 2) / 3) * i;
    context.beginPath();
    context.moveTo(padding, y);
    context.lineTo(width - padding, y);
    context.stroke();
  }

  const points = values.map((value, index) => {
    const x = snapshots.length === 1 ? width / 2 : padding + ((width - padding * 2) / (values.length - 1)) * index;
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    return [x, y, value, snapshots[index]?.month || state.activeMonth];
  });

  context.strokeStyle = "#286b50";
  context.lineWidth = 5;
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();

  points.forEach(([x, y, value, month]) => {
    context.fillStyle = "#ffffff";
    context.strokeStyle = value >= 0 ? "#286b50" : "#d9654b";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(x, y, 9, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.fillStyle = "#17211b";
    context.font = "700 14px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(money.format(value), x, Math.max(22, y - 18));
    context.fillStyle = "#66746b";
    context.fillText(month, x, height - 14);
  });
}

function renderHistoryList() {
  const list = document.getElementById("historyList");
  const recent = [...state.history].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 4);

  list.innerHTML = recent.length
    ? recent.map((snapshot) => `
        <div class="history-item">
          <span>${snapshot.month}</span>
          <strong>${money.format(snapshot.left)}</strong>
        </div>
      `).join("")
    : `<div class="history-item"><span>No months saved yet</span><strong>Save one</strong></div>`;
}

function saveActiveMonth() {
  const snapshot = makeSnapshot();
  state.history = state.history.filter((item) => item.month !== snapshot.month);
  state.history.push(snapshot);
  state.history.sort((a, b) => a.month.localeCompare(b.month));
  updateAll();
}

function addCategory() {
  const nameInput = document.getElementById("newCategoryName");
  const amountInput = document.getElementById("newCategoryAmount");
  const name = nameInput.value.trim();
  if (!name) return;

  const baseId = makeId(name);
  const existingIds = new Set(state.customExpenses.map((category) => category.id));
  const id = existingIds.has(baseId) ? `${baseId}-${Date.now()}` : baseId;
  state.customExpenses.push({ id, name, amount: Number(amountInput.value) || 0 });
  nameInput.value = "";
  amountInput.value = "";
  renderCustomCategories();
  updateAll();
}

function exportBudgetData() {
  const backup = {
    app: "Penni Budget",
    version: 1,
    exportedAt: new Date().toISOString(),
    state
  };
  const file = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `penni-budget-backup-${getCurrentMonth()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showBackupStatus("Backup file downloaded.");
}

function importBudgetData(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const backup = JSON.parse(reader.result);
      const importedState = backup.state || backup;

      Object.assign(state, {
        ...defaultState,
        ...importedState,
        customExpenses: Array.isArray(importedState.customExpenses) ? importedState.customExpenses : [],
        history: Array.isArray(importedState.history) ? importedState.history : []
      });

      saveState();
      updateFields();
      renderCustomCategories();
      updateAll();
      showBackupStatus("Backup imported successfully.");
    } catch (error) {
      showBackupStatus("That file could not be imported. Please choose a Penni backup file.");
    }
  });
  reader.readAsText(file);
}

function resetBudgetData() {
  const confirmed = window.confirm("Reset all saved Penni budget data on this browser?");
  if (!confirmed) return;

  localStorage.removeItem("penniBudgetState");
  localStorage.removeItem("campusBudgetState");
  Object.assign(state, { ...defaultState });
  saveState();
  updateFields();
  renderCustomCategories();
  updateAll();
  showBackupStatus("Budget data reset on this browser.");
}

function updateAll() {
  saveState();
  updateMetrics();
  updateBars();
  updateInsights();
  updateGoal();
  drawTimeline();
  renderHistoryList();
}

function setSection(sectionId) {
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.section === sectionId);
  });
  document.querySelectorAll(".section-panel").forEach((section) => {
    section.classList.toggle("active", section.id === sectionId);
  });
  const activeButton = document.querySelector(`[data-section="${sectionId}"]`);
  document.getElementById("pageTitle").textContent = activeButton?.dataset.title || activeButton?.textContent.trim() || "Dashboard";
  document.body.classList.remove("nav-open");
  drawTimeline();
}

simpleFields.forEach((field) => {
  const input = document.getElementById(field);
  if (!input) return;

  input.addEventListener("input", (event) => {
    state[field] = input.type === "number" ? Number(event.target.value) : event.target.value;
    updateAll();
  });
});

document.querySelectorAll("[data-section], [data-section-link]").forEach((button) => {
  button.addEventListener("click", () => setSection(button.dataset.section || button.dataset.sectionLink));
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.body.classList.toggle("nav-open");
});

document.getElementById("saveMonthButton").addEventListener("click", saveActiveMonth);
document.getElementById("addCategoryButton").addEventListener("click", addCategory);
document.getElementById("exportDataButton")?.addEventListener("click", exportBudgetData);
document.getElementById("importDataButton")?.addEventListener("click", () => {
  document.getElementById("importDataFile")?.click();
});
document.getElementById("importDataFile")?.addEventListener("change", (event) => {
  importBudgetData(event.target.files?.[0]);
  event.target.value = "";
});
document.getElementById("resetDataButton")?.addEventListener("click", resetBudgetData);

updateFields();
renderCustomCategories();
updateAll();
