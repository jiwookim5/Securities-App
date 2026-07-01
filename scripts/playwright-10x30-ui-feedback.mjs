import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const outputDir = process.env.PLAYWRIGHT_REPORT_DIR ?? "reports";
const timeoutMs = Number(process.env.PLAYWRIGHT_TURN_TIMEOUT_MS ?? 60_000);
const storageKey = "ai-trading-demo-state-v1";
const tutorialStorageKey = "ai-trading-demo-tutorial-v1";

const profiles = [
  profile("safe_beginner", "BEGINNER", "SAFE", "LONG", "SIMPLE", "LARGE_TEXT", ["ETF", "금융"]),
  profile("safe_intermediate", "INTERMEDIATE", "SAFE", "LONG", "NORMAL", "DEFAULT", ["ETF", "금융", "배당"]),
  profile("safe_expert", "EXPERT", "SAFE", "MID", "DETAILED", "DEFAULT", ["금융", "자동차"]),
  profile("balanced_beginner", "BEGINNER", "BALANCED", "MID", "SIMPLE", "DEFAULT", ["ETF", "인터넷"]),
  profile("balanced_intermediate", "INTERMEDIATE", "BALANCED", "MID", "NORMAL", "DEFAULT", ["반도체", "ETF", "금융"]),
  profile("balanced_expert", "EXPERT", "BALANCED", "SHORT", "DETAILED", "DEFAULT", ["반도체", "인터넷"]),
  profile("aggressive_beginner", "BEGINNER", "AGGRESSIVE", "MID", "SIMPLE", "DEFAULT", ["인터넷", "반도체"]),
  profile("aggressive_intermediate", "INTERMEDIATE", "AGGRESSIVE", "SHORT", "NORMAL", "DEFAULT", ["반도체", "게임"]),
  profile("aggressive_expert", "EXPERT", "AGGRESSIVE", "SHORT", "DETAILED", "DEFAULT", ["반도체", "AI"]),
  profile("high_contrast_safe", "BEGINNER", "SAFE", "LONG", "SIMPLE", "HIGH_CONTRAST", ["ETF", "금융"]),
];

const cases = [
  modalCase("stock-detail", "삼성전자 상세 정보 보여줘", "OPEN_STOCK_DETAIL", { symbol: "005930" }, "modal-stock-detail"),
  modalCase("buy-ticket", "삼성전자 5주 사고 싶어", "OPEN_TRADE_TICKET", { symbol: "005930", side: "BUY", quantity: 5 }, "modal-trade-ticket"),
  modalCase("sell-ticket", "KB금융 2주 매도하고 싶어", "OPEN_TRADE_TICKET", { symbol: "105560", side: "SELL", quantity: 2 }, "modal-trade-ticket"),
  modalCase("risk-panel", "SK하이닉스 위험도 보여줘", "OPEN_RISK_PANEL", { symbol: "000660" }, "modal-risk"),
  modalCase("comparison-panel", "삼성전자랑 SK하이닉스 비교해줘", "OPEN_COMPARISON_PANEL", { symbols: ["005930", "000660"] }, "modal-comparison"),
  modalCase("market-ranking", "급등 종목 랭킹 보여줘", "SHOW_MARKET_RANKING", { rankingType: "GAINERS" }, "modal-market-ranking", async (page, state) => {
    assert(state.activeTab === "MARKET", "market ranking should move MARKET tab");
    await page.getByTestId("tab-panel-MARKET").waitFor({ state: "visible", timeout: 10_000 });
  }),
  tabCase("asset-tab", "자산 현황 탭 보여줘", "ASSET_SUMMARY"),
  tabCase("portfolio-tab", "포트폴리오 보여줘", "PORTFOLIO"),
  tabCase("recommendation-tab", "추천 탭 보여줘", "RECOMMENDATIONS"),
  tabCase("watchlist-tab", "관심종목 보여줘", "WATCHLIST"),
  tabCase("market-tab", "시장 탭 보여줘", "MARKET"),
  stateCase("watchlist-add", "KB금융 관심종목에 넣어줘", "ADD_TO_WATCHLIST", { symbol: "105560" }, (state) =>
    state.watchlistSymbols.includes("105560")),
  stateCase("watchlist-remove", "NAVER 관심종목 해제해줘", "REMOVE_FROM_WATCHLIST", { symbol: "035420" }, (state) =>
    !state.watchlistSymbols.includes("035420")),
  stateCase("recommend-refresh", "추천 다시 해줘", "UPDATE_RECOMMENDATIONS", {}, (state) =>
    state.recommendations.length === 8),
  stateCase("recommend-exclude", "추천 1위 빼고 다시 추천해줘", "UPDATE_RECOMMENDATIONS", {}, (state) =>
    state.excludedRecommendationSymbols.length >= 1),
  modeCase("global-beginner", "전체를 초보자 화면으로 바꿔줘", "GLOBAL", { skillMode: "BEGINNER" }),
  modeCase("global-expert", "전체를 전문가 화면으로 바꿔줘", "GLOBAL", { skillMode: "EXPERT" }),
  modeCase("global-safe", "전체를 안정형 모드로 바꿔줘", "GLOBAL", { riskMode: "SAFE" }),
  modeCase("global-aggressive", "전체를 공격형 모드로 바꿔줘", "GLOBAL", { riskMode: "AGGRESSIVE" }),
  modeCase("recommendation-high-density", "추천 탭은 정보를 자세히 보여줘", "RECOMMENDATIONS", { density: "HIGH" }),
  modeCase("market-low-density", "시장 탭은 정보량을 조금만 보여줘", "MARKET", { density: "LOW" }),
  modeCase("portfolio-expert-component", "포트폴리오는 전문가 컴포넌트처럼 보여줘", "PORTFOLIO", { skillMode: "EXPERT" }),
  themeCase("theme-dark", "배경을 어둡게 해줘", "FOCUS_DARK"),
  themeCase("theme-green", "초록 테마로 바꿔줘", "SOFT_GREEN"),
  themeCase("theme-ivory", "아이보리 테마로 바꿔줘", "WARM_IVORY"),
  fontCase("font-large", "글자를 크게 해줘", "LARGE"),
  fontCase("font-normal", "글자를 보통 크기로 해줘", "NORMAL"),
  modalCase("recommendation-buy", "추천 종목 바로 매수하고 싶어", "OPEN_TRADE_TICKET", { side: "BUY" }, "modal-trade-ticket"),
  noActionCase("multi-intent-clarify", "삼성전자 5주 사고 SK하이닉스랑 비교해줘", "clarify"),
  noActionCase("fallback", "오늘 점심 뭐 먹을까", "fallback"),
];

if (profiles.length !== 10) throw new Error(`Expected 10 profiles, got ${profiles.length}`);
if (cases.length !== 30) throw new Error(`Expected 30 cases, got ${cases.length}`);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(timeoutMs);

const startedAt = new Date();
const results = [];

try {
  const landing = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs });
  assert(landing?.ok(), `Landing page failed: ${landing?.status()}`);

  for (const testProfile of profiles) {
    await setupProfile(page, testProfile);
    await ensureChatOpen(page);

    for (const scenario of cases) {
      const started = Date.now();
      const result = await runScenario(page, testProfile, scenario);
      results.push({ ...result, durationMs: Date.now() - started });
      await closeAnyModal(page);
      await ensureChatOpen(page);
    }
  }
} finally {
  await browser.close();
}

const passed = results.filter((result) => result.passed).length;
const failed = results.length - passed;
const reportBase = `playwright-10x30-ui-feedback-${startedAt.toISOString().replace(/[:.]/g, "-")}`;
await mkdir(outputDir, { recursive: true });
await writeFile(
  path.join(outputDir, `${reportBase}.json`),
  JSON.stringify({ baseUrl, startedAt, profiles: profiles.length, cases: cases.length, passed, failed, results }, null, 2),
);
await writeFile(
  path.join(outputDir, `${reportBase}.md`),
  markdownReport({ baseUrl, startedAt, passed, failed, results }),
);

console.log(`Playwright UI feedback 10x30: ${passed}/${results.length} passed`);
if (failed > 0) {
  for (const result of results.filter((item) => !item.passed).slice(0, 80)) {
    console.error(`- ${result.profileId}/${result.id}: ${result.phase} ${result.cause}`);
  }
  process.exitCode = 1;
}

async function runScenario(page, testProfile, scenario) {
  try {
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes("/api/ai/chat") && response.request().method() === "POST",
      { timeout: timeoutMs },
    );
    await page.getByTestId("chat-input").fill(scenario.message);
    await page.getByTestId("chat-send").click();
    const response = await responsePromise;
    const json = await response.json();
    await waitUntilChatReady(page);

    assert(response.ok(), `HTTP ${response.status()}`, "ai");
    assert(json.source === "langgraph", `Expected langgraph source, got ${json.source ?? "unknown"}`, "ai");
    assert(Array.isArray(json.trace) && json.trace.includes("finalize"), "Missing finalize trace", "ai");

    const actions = Array.isArray(json.actions) ? json.actions : [];
    if (scenario.actionType) {
      assert(actions.length === 1, `Expected one action, got ${actions.length}`, "ai");
      assert(actions[0].type === scenario.actionType, `Expected ${scenario.actionType}, got ${actions[0].type}`, "ai");
      if (scenario.payload) assertSubset(actions[0].payload, scenario.payload, "payload", "ai");
      if (scenario.verifyAction) assert(scenario.verifyAction(actions[0]), "Action verifier failed", "ai");
    } else {
      assert(actions.length === 0, `Expected no action, got ${actions.map((action) => action.type).join(",")}`, "ai");
      assert(json.trace.some((trace) => trace.includes(scenario.traceIncludes)), `Trace missing ${scenario.traceIncludes}`, "ai");
    }

    const state = await persistedState(page);
    if (scenario.verifyState) {
      assert(await scenario.verifyState(state, page), "State reflection verifier failed", "frontend");
    }
    if (scenario.verifyDom) {
      await scenario.verifyDom(page, state);
    }

    return {
      id: scenario.id,
      profileId: testProfile.id,
      message: scenario.message,
      passed: true,
      actionType: actions[0]?.type ?? null,
      trace: json.trace,
    };
  } catch (error) {
    return {
      id: scenario.id,
      profileId: testProfile.id,
      message: scenario.message,
      passed: false,
      phase: error.phase ?? "unknown",
      cause: error instanceof Error ? error.message : String(error),
    };
  }
}

async function setupProfile(page, testProfile) {
  await page.evaluate(
    ({ key, tutorialKey }) => {
      window.localStorage.removeItem(key);
      window.localStorage.setItem(tutorialKey, "dismissed");
    },
    { key: storageKey, tutorialKey: tutorialStorageKey },
  );
  await page.reload({ waitUntil: "domcontentloaded", timeout: timeoutMs });
  await page.waitForFunction((key) => window.localStorage.getItem(key), storageKey);
  await page.evaluate(
    ({ key, testProfile }) => {
      const raw = window.localStorage.getItem(key);
      const state = raw ? JSON.parse(raw) : {};
      state.profile = testProfile.profile;
      state.layoutPreset = "BALANCED_DASHBOARD";
      state.activeTab = "ASSET_SUMMARY";
      state.dynamicUI = defaultDynamicUI(testProfile.profile);
      state.uiPersonalization = {
        ...(state.uiPersonalization ?? {}),
        fontScale: testProfile.profile.accessibilityMode === "LARGE_TEXT" ? "LARGE" : "NORMAL",
        highContrast: testProfile.profile.accessibilityMode === "HIGH_CONTRAST",
      };
      state.excludedRecommendationSymbols = [];
      state.watchlistSymbols = ["005930", "000660", "035420", "035720", "005380", "069500", "360750"];
      state.portfolio = {
        initialCash: 10000000,
        cashBalance: 10000000,
        holdings: [{ symbol: "105560", quantity: 5, averagePrice: 76000 }],
        tradeHistory: [],
      };
      state.activeModal = undefined;
      state.tradeTicket = undefined;
      state.toast = undefined;
      state.chatMessages = [];
      window.localStorage.setItem(key, JSON.stringify(state));

      function defaultDynamicUI(profile) {
        return {
          globalMode: {
            riskMode: profile.riskProfile,
            skillMode: profile.skillLevel,
            density: profile.uiDensity === "SIMPLE" ? "LOW" : profile.uiDensity === "DETAILED" ? "HIGH" : "MEDIUM",
          },
          componentModes: {},
          themeId: profile.accessibilityMode === "HIGH_CONTRAST" ? "FOCUS_DARK" : "CALM_BLUE",
          fontScale: profile.accessibilityMode === "LARGE_TEXT" ? "LARGE" : "NORMAL",
        };
      }
    },
    { key: storageKey, testProfile },
  );
  await page.reload({ waitUntil: "domcontentloaded", timeout: timeoutMs });
  await page.waitForFunction(
    ({ key }) => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return false;
      const state = JSON.parse(raw);
      return state.profile?.skillLevel && state.activeTab === "ASSET_SUMMARY" && state.dynamicUI?.globalMode;
    },
    { key: storageKey },
  );
}

async function ensureChatOpen(page) {
  if ((await page.getByTestId("chat-input").count()) > 0) return;
  await page.getByTestId("ai-widget").click();
  await page.getByTestId("chat-input").waitFor({ state: "visible", timeout: 10_000 });
}

async function waitUntilChatReady(page) {
  await page.waitForFunction(() => {
    const button = document.querySelector("[data-testid='chat-send']");
    return button && !button.disabled;
  });
}

async function closeAnyModal(page) {
  const overlay = page.locator("[data-testid$='-overlay']");
  const count = await overlay.count();
  if (count === 0) return;
  for (let index = count - 1; index >= 0; index -= 1) {
    const item = overlay.nth(index);
    if (await item.isVisible().catch(() => false)) {
      await item.locator("button").first().click();
      await item.waitFor({ state: "detached", timeout: 10_000 }).catch(() => undefined);
    }
  }
}

async function persistedState(page) {
  const state = await page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, storageKey);
  assert(state, "Persisted state was not written", "frontend");
  return state;
}

function profile(id, skillLevel, riskProfile, investmentHorizon, uiDensity, accessibilityMode, interestedSectors) {
  return {
    id,
    profile: {
      skillLevel,
      riskProfile,
      investmentHorizon,
      interestedSectors,
      preferredInfoTypes: ["AI_SUMMARY", "CHART", "NEWS"],
      uiDensity,
      accessibilityMode,
    },
  };
}

function modalCase(id, message, actionType, payload, modalTestId, extraVerify) {
  return {
    id,
    message,
    actionType,
    payload,
    verifyDom: async (page, state) => {
      await page.getByTestId(modalTestId).waitFor({ state: "visible", timeout: 10_000 });
      if (extraVerify) await extraVerify(page, state);
    },
  };
}

function tabCase(id, message, tab) {
  return {
    id,
    message,
    actionType: "SET_ACTIVE_TAB",
    payload: { tab },
    verifyState: (state) => state.activeTab === tab,
    verifyDom: async (page) => {
      await page.getByTestId(`tab-panel-${tab}`).waitFor({ state: "visible", timeout: 10_000 });
      const current = await page.getByTestId(`tab-${tab}`).getAttribute("aria-current");
      assert(current === "page", `${tab} tab did not become active`, "frontend");
    },
  };
}

function stateCase(id, message, actionType, payload, verifyState) {
  return { id, message, actionType, payload, verifyState };
}

function modeCase(id, message, scope, mode) {
  return {
    id,
    message,
    actionType: "APPLY_VIEW_MODE",
    payload: { scope, mode },
    verifyState: (state) => {
      const actual = scope === "GLOBAL" ? state.dynamicUI.globalMode : state.dynamicUI.componentModes?.[scope];
      return Object.entries(mode).every(([key, value]) => actual?.[key] === value);
    },
  };
}

function themeCase(id, message, themeId) {
  return {
    id,
    message,
    actionType: "SET_APP_THEME",
    payload: { themeId },
    verifyState: (state) => state.dynamicUI.themeId === themeId,
    verifyDom: async (page) => {
      const rootClass = await page.getByTestId("dashboard-main").evaluate((node) => node.parentElement?.className ?? "");
      if (themeId === "FOCUS_DARK") assert(rootClass.includes("bg-slate-950"), "Dark theme class missing", "frontend");
      if (themeId === "SOFT_GREEN") assert(rootClass.includes("bg-[#f2faf6]"), "Green theme class missing", "frontend");
      if (themeId === "WARM_IVORY") assert(rootClass.includes("bg-[#fbf7ef]"), "Ivory theme class missing", "frontend");
    },
  };
}

function fontCase(id, message, fontScale) {
  return {
    id,
    message,
    actionType: "SET_APP_FONT_SCALE",
    payload: { fontScale },
    verifyState: (state) => state.dynamicUI.fontScale === fontScale,
    verifyDom: async (page) => {
      const rootClass = await page.getByTestId("dashboard-main").evaluate((node) => node.parentElement?.className ?? "");
      assert(
        fontScale === "LARGE" ? rootClass.includes("text-base") : rootClass.includes("text-[15px]"),
        "Font class missing",
        "frontend",
      );
    },
  };
}

function noActionCase(id, message, traceIncludes) {
  return { id, message, actionType: null, traceIncludes };
}

function assert(condition, message, phase = "unknown") {
  if (!condition) {
    const error = new Error(message);
    error.phase = phase;
    throw error;
  }
}

function assertSubset(actual, expected, pathName = "payload", phase = "ai") {
  for (const [key, value] of Object.entries(expected)) {
    const actualValue = actual?.[key];
    if (Array.isArray(value)) {
      assert(
        Array.isArray(actualValue) && value.every((item, index) => actualValue[index] === item),
        `${pathName}.${key} expected ${JSON.stringify(value)}, got ${JSON.stringify(actualValue)}`,
        phase,
      );
    } else if (value && typeof value === "object") {
      assertSubset(actualValue, value, `${pathName}.${key}`, phase);
    } else {
      assert(
        actualValue === value,
        `${pathName}.${key} expected ${JSON.stringify(value)}, got ${JSON.stringify(actualValue)}`,
        phase,
      );
    }
  }
}

function markdownReport({ baseUrl, startedAt, passed, failed, results }) {
  const lines = [
    "# Playwright 10x30 UI Feedback",
    "",
    `- Base URL: ${baseUrl}`,
    `- Started: ${startedAt.toISOString()}`,
    `- Result: ${passed}/${results.length} passed`,
    `- Failed: ${failed}`,
    "",
    "| Profile | Case | Result | Phase | Action | Duration | Cause |",
    "| --- | --- | --- | --- | --- | ---: | --- |",
  ];
  for (const result of results) {
    lines.push(
      `| ${result.profileId} | ${result.id} | ${result.passed ? "PASS" : "FAIL"} | ${result.phase ?? ""} | ${result.actionType ?? ""} | ${
        result.durationMs
      }ms | ${result.cause ?? ""} |`,
    );
  }
  return `${lines.join("\n")}\n`;
}
