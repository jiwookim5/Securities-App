import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const outputDir = process.env.PLAYWRIGHT_REPORT_DIR ?? "reports";
const timeoutMs = Number(process.env.PLAYWRIGHT_TURN_TIMEOUT_MS ?? 60_000);
const storageKey = "ai-trading-demo-state-v1";
const tutorialStorageKey = "ai-trading-demo-tutorial-v1";

const defaultSubTabs = {
  ASSET_SUMMARY: "ASSET_SUMMARY.SUMMARY",
  PORTFOLIO: "PORTFOLIO.HOLDINGS",
  RECOMMENDATIONS: "RECOMMENDATIONS.PICKS",
  WATCHLIST: "WATCHLIST.LIST",
  MARKET: "MARKET.STOCKS",
};

const modeValueLabels = {
  SAFE: "안정형",
  BALANCED: "균형형",
  AGGRESSIVE: "공격형",
  BEGINNER: "초보자",
  INTERMEDIATE: "중급자",
  EXPERT: "전문가",
  LOW: "정보 조금",
  MEDIUM: "정보 중간",
  HIGH: "정보 많음",
};

const subTabTextChecks = {
  "ASSET_SUMMARY.SUMMARY": ["자산 현황", "총 평가금액"],
  "ASSET_SUMMARY.ALLOCATION": ["배분", "현금"],
  "ASSET_SUMMARY.PERFORMANCE": ["성과", "수익"],
  "PORTFOLIO.HOLDINGS": ["보유"],
  "PORTFOLIO.TRADES": ["체결"],
  "PORTFOLIO.DIAGNOSIS": ["진단"],
  "RECOMMENDATIONS.PICKS": ["추천"],
  "RECOMMENDATIONS.POPULAR": ["인기", "거래량"],
  "RECOMMENDATIONS.RATIONALE": ["근거"],
  "RECOMMENDATIONS.EXCLUDED": ["제외"],
  "WATCHLIST.LIST": ["관심"],
  "WATCHLIST.SIGNALS": ["신호"],
  "WATCHLIST.NOTES": ["메모"],
  "MARKET.STOCKS": ["주식"],
  "MARKET.ETF": ["ETF"],
  "MARKET.BONDS": ["채권", "금리"],
  "MARKET.RANKING": ["랭킹"],
};

const themeComputedChecks = {
  CALM_BLUE: { backgroundImageIncludes: "linear-gradient" },
  SOFT_GREEN: { backgroundColor: "rgb(237, 248, 242)" },
  WARM_IVORY: { backgroundColor: "rgb(247, 241, 231)" },
  FOCUS_DARK: { backgroundColor: "rgb(7, 17, 31)" },
};

const proofScreenshotCases = new Set([
  "sub-recommend-rationale",
  "sub-market-bonds",
  "mode-recommend-high-density",
  "theme-dark",
  "font-large",
]);

const profiles = [
  profile("safe_beginner", "BEGINNER", "SAFE", "LONG", "SIMPLE", "LARGE_TEXT", ["ETF", "금융"], "069500"),
  profile("safe_intermediate", "INTERMEDIATE", "SAFE", "LONG", "NORMAL", "DEFAULT", ["ETF", "금융", "배당"], "105560"),
  profile("safe_expert", "EXPERT", "SAFE", "MID", "DETAILED", "DEFAULT", ["금융", "자동차"], "005380"),
  profile("balanced_beginner", "BEGINNER", "BALANCED", "MID", "SIMPLE", "DEFAULT", ["ETF", "인터넷"], "035420"),
  profile("balanced_intermediate", "INTERMEDIATE", "BALANCED", "MID", "NORMAL", "DEFAULT", ["반도체", "ETF", "금융"], "005930"),
  profile("balanced_expert", "EXPERT", "BALANCED", "SHORT", "DETAILED", "DEFAULT", ["반도체", "인터넷"], "000660"),
  profile("aggressive_beginner", "BEGINNER", "AGGRESSIVE", "MID", "SIMPLE", "DEFAULT", ["인터넷", "반도체"], "035720"),
  profile("aggressive_intermediate", "INTERMEDIATE", "AGGRESSIVE", "SHORT", "NORMAL", "DEFAULT", ["반도체", "게임"], "259960"),
  profile("aggressive_expert", "EXPERT", "AGGRESSIVE", "SHORT", "DETAILED", "DEFAULT", ["반도체", "AI"], "000660"),
  profile("high_contrast_safe", "BEGINNER", "SAFE", "LONG", "SIMPLE", "HIGH_CONTRAST", ["ETF", "금융"], "069500"),
];

const cases = [
  tabCase("nav-asset", "자산 현황 탭 보여줘", "ASSET_SUMMARY"),
  tabCase("nav-portfolio", "포트폴리오 탭 보여줘", "PORTFOLIO"),
  tabCase("nav-recommendations", "추천 탭 보여줘", "RECOMMENDATIONS"),
  tabCase("nav-watchlist", "관심 탭 보여줘", "WATCHLIST"),
  tabCase("nav-market", "시장 탭 보여줘", "MARKET"),

  subTabCase("sub-asset-summary", "자산 현황 화면 보여줘", "ASSET_SUMMARY", "ASSET_SUMMARY.SUMMARY"),
  subTabCase("sub-asset-allocation", "자산 배분 탭 보여줘", "ASSET_SUMMARY", "ASSET_SUMMARY.ALLOCATION"),
  subTabCase("sub-asset-performance", "자산 성과 탭 보여줘", "ASSET_SUMMARY", "ASSET_SUMMARY.PERFORMANCE"),
  subTabCase("sub-portfolio-holdings", "포트폴리오 지분 탭 보여줘", "PORTFOLIO", "PORTFOLIO.HOLDINGS"),
  subTabCase("sub-portfolio-trades", "포트폴리오 체결 탭 보여줘", "PORTFOLIO", "PORTFOLIO.TRADES"),
  subTabCase("sub-portfolio-diagnosis", "포트폴리오 진단 탭 보여줘", "PORTFOLIO", "PORTFOLIO.DIAGNOSIS"),
  subTabCase("sub-recommend-picks", "추천 종목 탭 보여줘", "RECOMMENDATIONS", "RECOMMENDATIONS.PICKS"),
  subTabCase("sub-recommend-popular", "추천 인기 종목 탭 보여줘", "RECOMMENDATIONS", "RECOMMENDATIONS.POPULAR"),
  subTabCase("sub-recommend-rationale", "추천 근거 탭 보여줘", "RECOMMENDATIONS", "RECOMMENDATIONS.RATIONALE"),
  subTabCase("sub-recommend-excluded", "제외목록 탭 보여줘", "RECOMMENDATIONS", "RECOMMENDATIONS.EXCLUDED"),
  subTabCase("sub-watchlist-list", "관심 목록 탭 보여줘", "WATCHLIST", "WATCHLIST.LIST"),
  subTabCase("sub-watchlist-signals", "관심 신호 탭 보여줘", "WATCHLIST", "WATCHLIST.SIGNALS"),
  subTabCase("sub-watchlist-notes", "관심 메모 탭 보여줘", "WATCHLIST", "WATCHLIST.NOTES"),
  subTabCase("sub-market-stocks", "시장 주식 탭 보여줘", "MARKET", "MARKET.STOCKS"),
  subTabCase("sub-market-etf", "시장 ETF 탭 보여줘", "MARKET", "MARKET.ETF"),
  subTabCase("sub-market-bonds", "시장 채권 탭 보여줘", "MARKET", "MARKET.BONDS"),
  subTabCase("sub-market-ranking", "시장 순위 탭 보여줘", "MARKET", "MARKET.RANKING"),

  modeCase("mode-global-safe", "전체를 안정형 화면으로 바꿔줘", "GLOBAL", { riskMode: "SAFE" }),
  modeCase("mode-global-balanced", "전체를 균형형 화면으로 바꿔줘", "GLOBAL", { riskMode: "BALANCED" }),
  modeCase("mode-global-aggressive", "전체를 공격형 화면으로 바꿔줘", "GLOBAL", { riskMode: "AGGRESSIVE" }),
  modeCase("mode-global-beginner", "전체를 초보자 화면으로 바꿔줘", "GLOBAL", { skillMode: "BEGINNER" }),
  modeCase("mode-global-intermediate", "전체를 중급자 화면으로 바꿔줘", "GLOBAL", { skillMode: "INTERMEDIATE" }),
  modeCase("mode-global-expert", "전체를 전문가 화면으로 바꿔줘", "GLOBAL", { skillMode: "EXPERT" }),
  modeCase("mode-global-low-density", "전체 정보량을 조금만 보여줘", "GLOBAL", { density: "LOW" }),
  modeCase("mode-global-medium-density", "전체 정보량을 중간으로 보여줘", "GLOBAL", { density: "MEDIUM" }),
  modeCase("mode-global-high-density", "전체 정보를 자세히 많이 보여줘", "GLOBAL", { density: "HIGH" }),
  modeCase("mode-recommend-high-density", "추천 탭은 정보를 자세히 보여줘", "RECOMMENDATIONS", { density: "HIGH" }),
  modeCase("mode-market-low-density", "시장 탭은 정보량을 조금만 보여줘", "MARKET", { density: "LOW" }),
  modeCase("mode-portfolio-expert", "포트폴리오는 전문가 컴포넌트처럼 보여줘", "PORTFOLIO", { skillMode: "EXPERT" }),

  themeCase("theme-dark", "배경을 어둡게 바꿔줘", "FOCUS_DARK", "bg-[#07111f]"),
  themeCase("theme-green", "초록 테마로 바꿔줘", "SOFT_GREEN", "bg-[#edf8f2]"),
  themeCase("theme-ivory", "아이보리 테마로 바꿔줘", "WARM_IVORY", "bg-[#f7f1e7]"),
  themeCase("theme-blue", "블루 테마로 바꿔줘", "CALM_BLUE", "bg-[linear-gradient"),
  fontCase("font-large", "글자를 크게 해줘", "LARGE", "text-base"),
  fontCase("font-normal", "글자를 보통 크기로 해줘", "NORMAL", "text-[15px]"),

  modalCase("stock-detail", "삼성전자 상세 정보 보여줘", [{ type: "OPEN_STOCK_DETAIL", payload: { symbol: "005930" } }], "modal-stock-detail"),
  modalCase("buy-ticket", "삼성전자 5주 사고 싶어", [{ type: "OPEN_TRADE_TICKET", payload: { symbol: "005930", side: "BUY", quantity: 5 } }], "modal-trade-ticket"),
  modalCase("sell-ticket", "KB금융 2주 매도하고 싶어", [{ type: "OPEN_TRADE_TICKET", payload: { symbol: "105560", side: "SELL", quantity: 2 } }], "modal-trade-ticket"),
  modalCase("recommendation-buy", "추천 종목 바로 매수하고 싶어", [{ type: "OPEN_TRADE_TICKET", payload: { side: "BUY" } }], "modal-trade-ticket"),
  modalCase("risk-explicit", "SK하이닉스 위험도 보여줘", [{ type: "OPEN_RISK_PANEL", payload: { symbol: "000660" } }], "modal-risk"),
  modalCase("risk-recent", "이 종목 리스크 보여줘", [{ type: "OPEN_RISK_PANEL" }], "modal-risk", async (_page, state, response, testProfile) => {
    assert(response.actions[0].payload.symbol === testProfile.recentStockSymbol, `Expected recent symbol ${testProfile.recentStockSymbol}, got ${response.actions[0].payload.symbol}`, "ai");
  }),
  modalCase("comparison", "삼성전자랑 SK하이닉스 비교해줘", [{ type: "OPEN_COMPARISON_PANEL", payload: { symbols: ["005930", "000660"] } }], "modal-comparison"),
  modalCase("market-gainers", "급등 종목 랭킹 보여줘", [{ type: "SHOW_MARKET_RANKING", payload: { rankingType: "GAINERS" } }], "modal-market-ranking"),
  modalCase("market-losers", "급락 종목 랭킹 보여줘", [{ type: "SHOW_MARKET_RANKING", payload: { rankingType: "LOSERS" } }], "modal-market-ranking"),
  modalCase("market-volume", "거래량 급증 랭킹 보여줘", [{ type: "SHOW_MARKET_RANKING", payload: { rankingType: "VOLUME" } }], "modal-market-ranking"),
  modalCase("market-etf", "ETF 랭킹 보여줘", [{ type: "SHOW_MARKET_RANKING", payload: { rankingType: "ETF" } }], "modal-market-ranking"),
  stateCase("watchlist-add", "현대차 관심종목에 넣어줘", [{ type: "ADD_TO_WATCHLIST", payload: { symbol: "005380" } }], (state) => state.watchlistSymbols.includes("005380")),
  stateCase("watchlist-remove", "NAVER 관심종목에서 제거해줘", [{ type: "REMOVE_FROM_WATCHLIST", payload: { symbol: "035420" } }], (state) => !state.watchlistSymbols.includes("035420")),
  stateCase("recommend-refresh", "추천 다시 해줘", [{ type: "UPDATE_RECOMMENDATIONS" }], (state) => state.recommendations.length === 8),
  stateCase("recommend-exclude", "삼성전자는 추천에서 제외하고 다시 추천해줘", [{ type: "UPDATE_RECOMMENDATIONS" }], (state) => state.excludedRecommendationSymbols.includes("005930")),

  noActionCase("multi-intent-clarify", "삼성전자 5주 사고 SK하이닉스 비교해줘", "worker:clarify"),
  noActionCase("fallback", "오늘 점심 뭐 먹을까?", "worker:fallback"),
];

const selectedProfiles = profiles.slice(0, Number(process.env.PLAYWRIGHT_PROFILE_LIMIT ?? profiles.length));
const filteredCases = process.env.PLAYWRIGHT_CASE_FILTER
  ? cases.filter((item) => item.id.includes(process.env.PLAYWRIGHT_CASE_FILTER))
  : cases;
const selectedCases = filteredCases.slice(0, Number(process.env.PLAYWRIGHT_CASE_LIMIT ?? filteredCases.length));

if (profiles.length !== 10) throw new Error(`Expected 10 profiles, got ${profiles.length}`);
if (cases.length !== 56) throw new Error(`Expected 56 cases, got ${cases.length}`);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
page.setDefaultTimeout(timeoutMs);

const startedAt = new Date();
const results = [];
let scenarioErrors = [];

page.on("console", (message) => {
  if (message.type() === "error" && !message.text().includes("Download the React DevTools")) {
    scenarioErrors.push(message.text());
  }
});
page.on("pageerror", (error) => {
  scenarioErrors.push(error.message);
});

try {
  const landing = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs });
  assert(landing?.ok(), `Landing page failed: ${landing?.status()}`, "setup");
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });

  for (const testProfile of selectedProfiles) {
    console.log(`[profile] ${testProfile.id}`);
    for (const scenario of selectedCases) {
      const started = Date.now();
      const result = await runScenario(page, testProfile, scenario);
      results.push({ ...result, durationMs: Date.now() - started });
      const status = result.passed ? "PASS" : "FAIL";
      console.log(`[${status}] ${testProfile.id}/${scenario.id} ${result.durationMs ?? ""}ms`);
      if (!result.passed) {
        await saveFailureScreenshot(page, `${testProfile.id}-${scenario.id}`);
      }
    }
  }
} finally {
  await browser.close();
}

const passed = results.filter((result) => result.passed).length;
const failed = results.length - passed;
const reportBase = `playwright-ai-model-10x${selectedCases.length}-${startedAt.toISOString().replace(/[:.]/g, "-")}`;
await mkdir(outputDir, { recursive: true });
await writeFile(
  path.join(outputDir, `${reportBase}.json`),
  JSON.stringify(
    {
      baseUrl,
      startedAt,
      profiles: selectedProfiles.length,
      cases: selectedCases.length,
      total: results.length,
      passed,
      failed,
      results,
    },
    null,
    2,
  ),
);
await writeFile(
  path.join(outputDir, `${reportBase}.md`),
  markdownReport({ baseUrl, startedAt, profiles: selectedProfiles.length, cases: selectedCases.length, passed, failed, results }),
);

console.log(`Playwright AI model 10x${selectedCases.length}: ${passed}/${results.length} passed`);
if (failed > 0) {
  for (const result of results.filter((item) => !item.passed).slice(0, 120)) {
    console.error(`- ${result.profileId}/${result.id}: ${result.phase} ${result.cause}`);
  }
  process.exitCode = 1;
}

async function runScenario(page, testProfile, scenario) {
  scenarioErrors = [];
  let lastBody = null;
  try {
    await setupProfile(page, testProfile);
    await ensureChatOpen(page);

    const responsePromise = page.waitForResponse(
      (response) => response.url().includes("/api/ai/chat") && response.request().method() === "POST",
      { timeout: timeoutMs },
    );
    await page.getByTestId("chat-input").fill(scenario.message);
    await page.getByTestId("chat-send").click();
    const response = await responsePromise;
    const body = await response.json().catch(() => null);
    lastBody = body;
    await waitUntilChatReady(page);
    await page.waitForTimeout(150);

    assert(response.ok(), `HTTP ${response.status()} ${JSON.stringify(body)}`, "ai");
    assert(body?.source === "langgraph", `Expected langgraph source, got ${body?.source ?? "unknown"}`, "ai");
    assert(Array.isArray(body.trace) && body.trace.includes("finalize"), "Missing finalize trace", "ai");
    assertExpectedActions(body.actions ?? [], scenario.expectedActions, scenario);

    const state = await persistedState(page);
    if (scenario.verifyState) {
      assert(await scenario.verifyState(state, page, body, testProfile), "State reflection verifier failed", "frontend");
    }
    if (scenario.verifyDom) {
      await scenario.verifyDom(page, state, body, testProfile);
    }
    await assertNoHorizontalOverflow(page);
    if (testProfile.id === "safe_beginner" && proofScreenshotCases.has(scenario.id)) {
      await saveProofScreenshot(page, scenario.id);
    }
    if (scenarioErrors.length > 0) {
      throw phaseError(`Console/page errors: ${scenarioErrors.join(" | ")}`, "frontend");
    }

    return {
      id: scenario.id,
      profileId: testProfile.id,
      message: scenario.message,
      passed: true,
      actions: (body.actions ?? []).map((action) => ({ type: action.type, payload: action.payload })),
      trace: body.trace,
      ui: await compactUiSnapshot(page),
    };
  } catch (error) {
    return {
      id: scenario.id,
      profileId: testProfile.id,
      message: scenario.message,
      passed: false,
      phase: error.phase ?? "unknown",
      cause: error instanceof Error ? error.message : String(error),
      consoleErrors: scenarioErrors,
      response: lastBody,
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
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });
  await page.waitForFunction((key) => window.localStorage.getItem(key), storageKey);
  await page.evaluate(
    ({ key, testProfile, defaultSubTabs }) => {
      const raw = window.localStorage.getItem(key);
      const state = raw ? JSON.parse(raw) : {};
      state.profile = testProfile.profile;
      state.layoutPreset = "BALANCED_DASHBOARD";
      state.activeTab = "ASSET_SUMMARY";
      state.activeSubTabs = defaultSubTabs;
      state.dynamicUI = defaultDynamicUI(testProfile.profile);
      state.uiPersonalization = {
        ...(state.uiPersonalization ?? {}),
        fontScale: testProfile.profile.accessibilityMode === "LARGE_TEXT" ? "LARGE" : "NORMAL",
        highContrast: testProfile.profile.accessibilityMode === "HIGH_CONTRAST",
      };
      state.excludedRecommendationSymbols = [];
      state.watchlistSymbols = ["005930", "000660", "035420", "069500", "360750"];
      state.portfolio = {
        initialCash: 10000000,
        cashBalance: 10000000,
        holdings: [{ symbol: "105560", quantity: 5, averagePrice: 76000 }],
        tradeHistory: [],
      };
      state.recentStockSymbol = testProfile.recentStockSymbol;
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
    { key: storageKey, testProfile, defaultSubTabs },
  );
  await page.reload({ waitUntil: "domcontentloaded", timeout: timeoutMs });
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });
  await page.waitForFunction(
    ({ key }) => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return false;
      const state = JSON.parse(raw);
      return state.profile?.skillLevel && state.activeTab === "ASSET_SUMMARY" && state.recentStockSymbol;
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

async function persistedState(page) {
  const state = await page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, storageKey);
  assert(state, "Persisted state was not written", "frontend");
  return state;
}

async function saveFailureScreenshot(page, id) {
  await mkdir(outputDir, { recursive: true });
  const safeId = id.replace(/[^a-z0-9_.-]+/gi, "_");
  await page.screenshot({ path: path.join(outputDir, `failure-${safeId}.png`), fullPage: true }).catch(() => undefined);
}

async function saveProofScreenshot(page, id) {
  await mkdir(outputDir, { recursive: true });
  if ((await page.getByTestId("right-chat-panel").count()) > 0) {
    await page.getByLabel("AI 채팅 닫기").click().catch(() => undefined);
    await page.waitForTimeout(150);
  }
  await page.getByTestId("dashboard-main").screenshot({
    path: path.join(outputDir, `ui-proof-${id}.png`),
  });
}

async function compactUiSnapshot(page) {
  return page.evaluate(() => {
    const panel = document.querySelector("[data-sub-tab-id]");
    const root = document.querySelector("[data-testid='dashboard-main']")?.parentElement;
    const rootStyle = root ? getComputedStyle(root) : undefined;
    return {
      activeTab: panel?.getAttribute("data-section-id") ?? null,
      activeSubTab: panel?.getAttribute("data-sub-tab-id") ?? null,
      rootFontSize: rootStyle?.fontSize ?? null,
      rootBackgroundColor: rootStyle?.backgroundColor ?? null,
      rootBackgroundImage: rootStyle?.backgroundImage === "none" ? "none" : "present",
    };
  });
}

async function assertNoHorizontalOverflow(page) {
  const metrics = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert(
    metrics.scrollWidth <= metrics.width + 1,
    `Horizontal overflow: scrollWidth ${metrics.scrollWidth}, width ${metrics.width}`,
    "frontend",
  );
}

async function assertVisibleBox(locator, label) {
  await locator.waitFor({ state: "visible", timeout: 10_000 });
  const box = await locator.boundingBox();
  assert(Boolean(box), `${label} has no bounding box`, "frontend");
  assert(box.width > 0 && box.height > 0, `${label} has invalid size ${JSON.stringify(box)}`, "frontend");
}

function profile(id, skillLevel, riskProfile, investmentHorizon, uiDensity, accessibilityMode, interestedSectors, recentStockSymbol) {
  return {
    id,
    recentStockSymbol,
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

function tabCase(id, message, tab) {
  return {
    id,
    message,
    allowDefaultSubTab: true,
    expectedActions: [{ type: "SET_ACTIVE_TAB", payload: { tab } }],
    verifyState: (state) => state.activeTab === tab,
    verifyDom: async (page) => {
      const panel = page.getByTestId(`tab-panel-${tab}`);
      await assertVisibleBox(panel, `tab-panel-${tab}`);
      const sectionId = await panel.getAttribute("data-section-id");
      assert(sectionId === tab, `Expected data-section-id ${tab}, got ${sectionId}`, "frontend");
      const current = await page.getByTestId(`tab-${tab}`).getAttribute("aria-current");
      assert(current === "page", `${tab} tab did not become active`, "frontend");
      const panelText = await page.getByTestId(`dashboard-section-${tab}`).innerText();
      assert(panelText.trim().length > 0, `${tab} panel rendered empty content`, "frontend");
    },
  };
}

function subTabCase(id, message, tab, subTab) {
  return {
    id,
    message,
    expectedActions: [
      { type: "SET_ACTIVE_TAB", payload: { tab } },
      { type: "SET_ACTIVE_SUB_TAB", payload: { tab, subTab } },
    ],
    verifyState: (state) => state.activeTab === tab && state.activeSubTabs?.[tab] === subTab,
    verifyDom: async (page) => {
      const panel = page.getByTestId(`tab-panel-${tab}`);
      await assertVisibleBox(panel, `tab-panel-${tab}`);
      const visibleSubTab = await page.locator("[data-sub-tab-id]").first().getAttribute("data-sub-tab-id");
      assert(visibleSubTab === subTab, `Expected visible sub tab ${subTab}, got ${visibleSubTab}`, "frontend");
      const current = await page.getByTestId(`sub-tab-${subTab}`).getAttribute("aria-current");
      assert(current === "page", `${subTab} sub tab did not become active`, "frontend");
      const activeButton = page.getByTestId(`sub-tab-${subTab}`);
      const activeStyle = await activeButton.evaluate((node) => {
        const style = getComputedStyle(node);
        return { backgroundColor: style.backgroundColor, color: style.color };
      });
      assert(activeStyle.backgroundColor !== "rgba(0, 0, 0, 0)", `${subTab} active button has transparent background`, "frontend");
      const panelText = await page.getByTestId(`dashboard-section-${tab}`).innerText();
      for (const text of subTabTextChecks[subTab] ?? []) {
        assert(panelText.includes(text), `${subTab} visible panel missing text "${text}"`, "frontend");
      }
    },
  };
}

function modeCase(id, message, scope, mode) {
  return {
    id,
    message,
    expectedActions: [{ type: "APPLY_VIEW_MODE", payload: { scope, mode } }],
    verifyState: (state) => {
      const actual = scope === "GLOBAL" ? state.dynamicUI.globalMode : state.dynamicUI.componentModes?.[scope];
      return Object.entries(mode).every(([key, value]) => actual?.[key] === value);
    },
    verifyDom: async (page, state) => {
      const tab = scope === "GLOBAL" ? state.activeTab : scope;
      if (scope !== "GLOBAL") await page.getByTestId(`tab-${scope}`).click();
      await page.getByTestId(`tab-panel-${tab}`).waitFor({ state: "visible", timeout: 10_000 });
      const text = await page.locator("body").innerText();
      for (const value of Object.values(mode)) {
        const label = modeValueLabels[value] ?? value;
        assert(text.includes(label), `Mode label ${label} missing in UI`, "frontend");
      }
      const panel = page.getByTestId(`tab-panel-${tab}`);
      await assertVisibleBox(panel, `mode panel ${tab}`);
      const modeSummary = await page.getByText(Object.values(mode).map((value) => modeValueLabels[value] ?? value)[0], { exact: false }).first();
      await assertVisibleBox(modeSummary, `visible mode label ${JSON.stringify(mode)}`);
    },
  };
}

function themeCase(id, message, themeId, classToken) {
  return {
    id,
    message,
    expectedActions: [{ type: "SET_APP_THEME", payload: { themeId } }],
    verifyState: (state) => state.dynamicUI.themeId === themeId,
    verifyDom: async (page) => {
      const rootClass = await page.getByTestId("dashboard-main").evaluate((node) => node.parentElement?.className ?? "");
      assert(rootClass.includes(classToken), `Theme class ${classToken} missing`, "frontend");
      const computed = await page.getByTestId("dashboard-main").evaluate((node) => {
        const style = getComputedStyle(node.parentElement);
        return {
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          color: style.color,
        };
      });
      const expected = themeComputedChecks[themeId];
      if (expected.backgroundColor) {
        assert(computed.backgroundColor === expected.backgroundColor, `Expected theme background ${expected.backgroundColor}, got ${computed.backgroundColor}`, "frontend");
      }
      if (expected.backgroundImageIncludes) {
        assert(computed.backgroundImage.includes(expected.backgroundImageIncludes), `Expected background image containing ${expected.backgroundImageIncludes}, got ${computed.backgroundImage}`, "frontend");
      }
    },
  };
}

function fontCase(id, message, fontScale, classToken) {
  return {
    id,
    message,
    expectedActions: [{ type: "SET_APP_FONT_SCALE", payload: { fontScale } }],
    verifyState: (state) => state.dynamicUI.fontScale === fontScale,
    verifyDom: async (page) => {
      const rootClass = await page.getByTestId("dashboard-main").evaluate((node) => node.parentElement?.className ?? "");
      assert(rootClass.includes(classToken), `Font class ${classToken} missing`, "frontend");
      const fontSize = await page.getByTestId("dashboard-main").evaluate((node) => getComputedStyle(node.parentElement).fontSize);
      const numericSize = Number.parseFloat(fontSize);
      assert(fontScale === "LARGE" ? numericSize >= 16 : numericSize <= 15.5, `Unexpected computed font size ${fontSize}`, "frontend");
    },
  };
}

function modalCase(id, message, expectedActions, modalTestId, extraVerify) {
  return {
    id,
    message,
    expectedActions,
    verifyDom: async (page, state, response, testProfile) => {
      await assertVisibleBox(page.getByTestId(modalTestId), modalTestId);
      if (extraVerify) await extraVerify(page, state, response, testProfile);
    },
  };
}

function stateCase(id, message, expectedActions, verifyState) {
  return { id, message, expectedActions, verifyState };
}

function noActionCase(id, message, traceIncludes) {
  return {
    id,
    message,
    expectedActions: [],
    verifyDom: async (_page, _state, response) => {
      assert(response.trace.some((trace) => trace.includes(traceIncludes)), `Trace missing ${traceIncludes}`, "ai");
    },
  };
}

function assertExpectedActions(actualActions, expectedActions, scenario) {
  assert(Array.isArray(actualActions), "actions is not an array", "ai");
  const hasAllowedDefaultSubTab =
    scenario.allowDefaultSubTab &&
    actualActions.length === expectedActions.length + 1 &&
    actualActions[1]?.type === "SET_ACTIVE_SUB_TAB" &&
    actualActions[1]?.payload?.tab === expectedActions[0]?.payload?.tab;
  assert(
    actualActions.length === expectedActions.length || hasAllowedDefaultSubTab,
    `Expected ${expectedActions.length} actions, got ${actualActions.length}: ${actualActions.map((action) => action.type).join(",")}`,
    "ai",
  );
  for (let index = 0; index < expectedActions.length; index += 1) {
    const actual = actualActions[index];
    const expected = expectedActions[index];
    assert(actual.type === expected.type, `Action ${index} expected ${expected.type}, got ${actual.type}`, "ai");
    if (expected.payload) assertSubset(actual.payload, expected.payload, `actions.${index}.payload`, "ai");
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
      assert(actualValue === value, `${pathName}.${key} expected ${JSON.stringify(value)}, got ${JSON.stringify(actualValue)}`, phase);
    }
  }
}

function assert(condition, message, phase = "unknown") {
  if (!condition) throw phaseError(message, phase);
}

function phaseError(message, phase) {
  const error = new Error(message);
  error.phase = phase;
  return error;
}

function markdownReport({ baseUrl, startedAt, profiles, cases, passed, failed, results }) {
  const lines = [
    `# Playwright AI Model 10x${cases}`,
    "",
    `- Base URL: ${baseUrl}`,
    `- Started: ${startedAt.toISOString()}`,
    `- Profiles: ${profiles}`,
    `- Cases per profile: ${cases}`,
    `- Result: ${passed}/${results.length} passed`,
    `- Failed: ${failed}`,
    "",
    "| Profile | Case | Result | Phase | Duration | Cause |",
    "| --- | --- | --- | --- | ---: | --- |",
  ];
  for (const result of results) {
    lines.push(`| ${result.profileId} | ${result.id} | ${result.passed ? "PASS" : "FAIL"} | ${result.phase ?? ""} | ${result.durationMs}ms | ${escapePipe(result.cause ?? "")} |`);
  }
  return `${lines.join("\n")}\n`;
}

function escapePipe(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}
