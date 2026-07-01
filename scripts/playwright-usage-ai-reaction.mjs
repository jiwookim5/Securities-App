import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const outputDir = process.env.PLAYWRIGHT_REPORT_DIR ?? "reports";
const timeoutMs = Number(process.env.PLAYWRIGHT_TURN_TIMEOUT_MS ?? 60_000);
const storageKey = "ai-trading-demo-state-v1";
const tutorialStorageKey = "ai-trading-demo-tutorial-v1";
const startedAt = new Date();
const reportBase = `playwright-usage-ai-reaction-${startedAt.toISOString().replace(/[:.]/g, "-")}`;

const results = [];

const usageCases = [
  ["load-dashboard", "대시보드가 로드되고 주요 탭 5개가 보이는지", checkDashboardLoad],
  ["manual-tab-navigation", "사용자가 탭을 직접 전환할 수 있는지", checkManualTabNavigation],
  ["manual-sub-tab-navigation", "사용자가 2단 탭을 직접 전환할 수 있는지", checkManualSubTabs],
  ["ai-widget-open-close", "AI 위젯을 열고 닫을 수 있는지", checkAIWidgetToggle],
  ["mobile-layout-overflow", "모바일 폭에서 가로 오버플로가 없는지", checkMobileOverflow],
];

const aiCases = [
  {
    id: "ai-global-safe-expert-high",
    message: "전체를 안정형, 전문가, 정보 많이 화면으로 바꿔줘",
    expectedActions: [{ type: "APPLY_VIEW_MODE", payload: { scope: "GLOBAL", mode: { riskMode: "SAFE", skillMode: "EXPERT", density: "HIGH" } } }],
    verify: async (page) => {
      await waitForPersisted(page, (state) =>
        state.dynamicUI?.globalMode?.riskMode === "SAFE" &&
        state.dynamicUI?.globalMode?.skillMode === "EXPERT" &&
        state.dynamicUI?.globalMode?.density === "HIGH",
      );
      await expectBodyIncludes(page, ["안정형", "전문가", "정보 많음"]);
    },
  },
  {
    id: "ai-recommendation-component-mode",
    message: "추천 탭은 전문가 정보 많이로 보여줘",
    expectedActions: [{ type: "APPLY_VIEW_MODE", payload: { scope: "RECOMMENDATIONS", mode: { skillMode: "EXPERT", density: "HIGH" } } }],
    verify: async (page) => {
      await waitForPersisted(page, (state) =>
        state.dynamicUI?.componentModes?.RECOMMENDATIONS?.skillMode === "EXPERT" &&
        state.dynamicUI?.componentModes?.RECOMMENDATIONS?.density === "HIGH",
      );
      await page.getByTestId("tab-RECOMMENDATIONS").click();
      await page.getByTestId("tab-panel-RECOMMENDATIONS").waitFor({ state: "visible", timeout: timeoutMs });
      await expectBodyIncludes(page, ["전문가", "정보 많음"]);
    },
  },
  {
    id: "ai-theme-dark",
    message: "배경을 어둡게 바꿔줘",
    expectedActions: [{ type: "SET_APP_THEME", payload: { themeId: "FOCUS_DARK" } }],
    verify: async (page) => {
      await waitForPersisted(page, (state) => state.dynamicUI?.themeId === "FOCUS_DARK");
      const computed = await page.getByTestId("dashboard-main").evaluate((node) => {
        const appFrame = node.closest(".relative.isolate");
        const style = getComputedStyle(appFrame);
        return { className: appFrame?.className ?? "", backgroundColor: style.backgroundColor, color: style.color };
      });
      assert(
        computed.className.includes("bg-[#071019]") ||
          computed.className.includes("bg-[#07111f]") ||
          isDarkCssColor(computed.backgroundColor),
        `다크 배경이 아님: ${JSON.stringify(computed)}`,
      );
    },
  },
  {
    id: "ai-font-large",
    message: "글자 크게 해줘",
    expectedActions: [{ type: "SET_APP_FONT_SCALE", payload: { fontScale: "LARGE" } }],
    verify: async (page) => {
      await waitForPersisted(page, (state) => state.dynamicUI?.fontScale === "LARGE");
      const fontSize = await page.getByTestId("dashboard-main").evaluate((node) => getComputedStyle(node.parentElement).fontSize);
      assert(Number.parseFloat(fontSize) >= 16, `글자 크기가 충분히 커지지 않음: ${fontSize}`);
    },
  },
  {
    id: "ai-market-bonds-route",
    message: "시장 채권 화면 보여줘",
    expectedActions: [
      { type: "SET_ACTIVE_TAB", payload: { tab: "MARKET" } },
      { type: "SET_ACTIVE_SUB_TAB", payload: { tab: "MARKET", subTab: "MARKET.BONDS" } },
    ],
    verify: async (page) => {
      await waitForPersisted(page, (state) => state.activeTab === "MARKET" && state.activeSubTabs?.MARKET === "MARKET.BONDS");
      await page.getByTestId("tab-panel-MARKET").waitFor({ state: "visible", timeout: timeoutMs });
      const current = await page.getByTestId("sub-tab-MARKET.BONDS").getAttribute("aria-current");
      assert(current === "page", `채권 서브탭이 활성화되지 않음: ${current}`);
    },
  },
  {
    id: "ai-trade-ticket",
    message: "삼성전자 5주 사고 싶어",
    expectedActions: [{ type: "OPEN_TRADE_TICKET", payload: { symbol: "005930", side: "BUY", quantity: 5 } }],
    verify: async (page) => {
      await page.getByTestId("modal-trade-ticket").waitFor({ state: "visible", timeout: timeoutMs });
      const modalText = await page.getByTestId("modal-trade-ticket").innerText();
      assert(modalText.includes("삼성전자") && modalText.includes("5"), "삼성전자 5주 주문창 내용이 보이지 않음");
    },
  },
  {
    id: "ai-market-ranking",
    message: "급등 종목 랭킹 보여줘",
    expectedActions: [{ type: "SHOW_MARKET_RANKING", payload: { rankingType: "GAINERS" } }],
    verify: async (page) => {
      await page.getByTestId("modal-market-ranking").waitFor({ state: "visible", timeout: timeoutMs });
      await expectBodyIncludes(page, ["급등"]);
    },
  },
  {
    id: "ai-watchlist-add",
    message: "기아 관심 종목에 넣어줘",
    expectedActions: [{ type: "ADD_TO_WATCHLIST", payload: { symbol: "000270" } }],
    verify: async (page) => {
      await waitForPersisted(page, (state) => state.watchlistSymbols?.includes("000270"));
    },
  },
  {
    id: "ai-recommend-refresh",
    message: "추천 다시 해줘",
    expectedActions: [{ type: "UPDATE_RECOMMENDATIONS" }],
    verify: async (page) => {
      await waitForPersisted(page, (state) => Array.isArray(state.recommendations) && state.recommendations.length === 8);
    },
  },
  {
    id: "ai-multi-intent-clarify",
    message: "삼성전자 5주 사고 SK하이닉스 비교해줘",
    expectedActions: [],
    verifyResponse: (body) => {
      assert(body.trace?.some((trace) => trace.includes("clarify")), `clarify trace가 없음: ${JSON.stringify(body.trace)}`);
      assert(body.message?.includes("하나") || body.message?.includes("한 번에"), `재질문 문구가 약함: ${body.message}`);
    },
  },
];

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultTimeout(timeoutMs);

try {
  for (const [id, description, fn] of usageCases) {
    await runCase("usage", id, description, async () => {
      await resetApp(page);
      await fn(page);
    });
  }

  for (const scenario of aiCases) {
    await runCase("ai", scenario.id, scenario.message, async () => {
      await resetApp(page);
      const body = await sendAI(page, scenario.message);
      assert(body?.source === "langgraph", `langgraph 응답이 아님: ${body?.source ?? "unknown"}`);
      assert(Array.isArray(body.trace) && body.trace.includes("finalize"), `finalize trace가 없음: ${JSON.stringify(body.trace)}`);
      assertExpectedActions(body.actions ?? [], scenario.expectedActions);
      if (scenario.verifyResponse) scenario.verifyResponse(body);
      if (scenario.verify) await scenario.verify(page, body);
      await assertNoHorizontalOverflow(page);
    });
  }

  await resetApp(page);
  await sendAI(page, "전체를 안정형, 전문가, 정보 많이 화면으로 바꿔줘");
  await page.getByTestId("right-chat-panel").locator("button").first().click().catch(() => undefined);
  await page.screenshot({ path: path.join(outputDir, `${reportBase}-final.png`), fullPage: true });
} finally {
  await browser.close();
}

const passed = results.filter((result) => result.passed).length;
const failed = results.length - passed;
await writeFile(path.join(outputDir, `${reportBase}.json`), JSON.stringify({ baseUrl, startedAt, total: results.length, passed, failed, results }, null, 2));
await writeFile(path.join(outputDir, `${reportBase}.md`), markdownReport({ baseUrl, startedAt, passed, failed, results }));

console.log(`Playwright usage + AI reaction: ${passed}/${results.length} passed`);
if (failed > 0) {
  for (const result of results.filter((item) => !item.passed)) {
    console.error(`- ${result.group}/${result.id}: ${result.cause}`);
  }
  process.exitCode = 1;
}

async function runCase(group, id, description, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ group, id, description, passed: true, durationMs: Date.now() - started });
  } catch (error) {
    const screenshot = path.join(outputDir, `${reportBase}-failure-${id}.png`);
    await page.screenshot({ path: screenshot, fullPage: true }).catch(() => undefined);
    results.push({
      group,
      id,
      description,
      passed: false,
      durationMs: Date.now() - started,
      cause: error instanceof Error ? error.message : String(error),
      screenshot,
    });
  }
}

async function resetApp(page) {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs });
  await page.evaluate(
    ({ key, tutorialKey }) => {
      window.localStorage.removeItem(key);
      window.localStorage.setItem(tutorialKey, "dismissed");
    },
    { key: storageKey, tutorialKey: tutorialStorageKey },
  );
  await page.reload({ waitUntil: "domcontentloaded", timeout: timeoutMs });
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });
  await page.waitForFunction((key) => window.localStorage.getItem(key), storageKey, { timeout: timeoutMs });
}

async function checkDashboardLoad(page) {
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });
  const tabCount = await page.locator("[data-testid^='tab-']").count();
  assert(tabCount >= 5, `탭 수가 부족함: ${tabCount}`);
  await expectBodyIncludes(page, ["AI Trading Demo", "자산", "포트폴리오", "추천", "관심", "시장"]);
  await assertNoHorizontalOverflow(page);
}

async function checkManualTabNavigation(page) {
  for (const tab of ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"]) {
    await page.getByTestId(`tab-${tab}`).click();
    await page.getByTestId(`tab-panel-${tab}`).waitFor({ state: "visible", timeout: timeoutMs });
    const current = await page.getByTestId(`tab-${tab}`).getAttribute("aria-current");
    assert(current === "page", `${tab} 탭이 활성화되지 않음: ${current}`);
  }
}

async function checkManualSubTabs(page) {
  const targets = [
    ["ASSET_SUMMARY", "ASSET_SUMMARY.ALLOCATION"],
    ["PORTFOLIO", "PORTFOLIO.DIAGNOSIS"],
    ["RECOMMENDATIONS", "RECOMMENDATIONS.POPULAR"],
    ["WATCHLIST", "WATCHLIST.SIGNALS"],
    ["MARKET", "MARKET.BONDS"],
  ];
  for (const [tab, subTab] of targets) {
    await page.getByTestId(`tab-${tab}`).click();
    await page.getByTestId(`sub-tab-${subTab}`).click();
    const current = await page.getByTestId(`sub-tab-${subTab}`).getAttribute("aria-current");
    assert(current === "page", `${subTab} 서브탭이 활성화되지 않음: ${current}`);
  }
}

async function checkAIWidgetToggle(page) {
  await page.getByTestId("ai-widget").click();
  await page.getByTestId("right-chat-panel").waitFor({ state: "visible", timeout: timeoutMs });
  await page.getByTestId("right-chat-panel").locator("button").first().click();
  await page.getByTestId("ai-widget").waitFor({ state: "visible", timeout: timeoutMs });
}

async function checkMobileOverflow(page) {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.getByTestId("dashboard-main").waitFor({ state: "visible", timeout: timeoutMs });
  await assertNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 390, height: 844 });
}

async function sendAI(page, message) {
  await closeAnyModal(page);
  if ((await page.getByTestId("chat-input").count()) === 0) {
    await page.getByTestId("ai-widget").click();
    await page.getByTestId("chat-input").waitFor({ state: "visible", timeout: timeoutMs });
  }
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes("/api/ai/chat") && response.request().method() === "POST",
    { timeout: timeoutMs },
  );
  await page.getByTestId("chat-input").fill(message);
  await page.getByTestId("chat-send").click();
  const response = await responsePromise;
  const body = await response.json().catch(() => null);
  assert(response.ok(), `AI HTTP ${response.status()} ${JSON.stringify(body)}`);
  await page.waitForFunction(() => {
    const button = document.querySelector("[data-testid='chat-send']");
    return button && !button.disabled;
  }, { timeout: timeoutMs });
  await page.waitForTimeout(200);
  return body;
}

async function closeAnyModal(page) {
  const overlays = page.locator("[data-testid$='-overlay']");
  const count = await overlays.count();
  for (let index = count - 1; index >= 0; index -= 1) {
    const overlay = overlays.nth(index);
    if (await overlay.isVisible().catch(() => false)) {
      await overlay.locator("button").first().click();
      await overlay.waitFor({ state: "detached", timeout: 10_000 }).catch(() => undefined);
    }
  }
}

async function waitForPersisted(page, predicate) {
  await page.waitForFunction(
    ({ key, predicateText }) => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return false;
      const state = JSON.parse(raw);
      return Function("state", `return (${predicateText})(state);`)(state);
    },
    { key: storageKey, predicateText: predicate.toString() },
    { timeout: timeoutMs },
  );
}

async function expectBodyIncludes(page, texts) {
  const bodyText = await page.locator("body").innerText({ timeout: timeoutMs });
  for (const text of texts) {
    assert(bodyText.includes(text), `화면에 "${text}" 텍스트가 없음`);
  }
}

async function assertNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  assert(
    overflow.scrollWidth <= overflow.innerWidth + 2 && overflow.bodyScrollWidth <= overflow.innerWidth + 2,
    `가로 오버플로 감지: ${JSON.stringify(overflow)}`,
  );
}

function isDarkCssColor(value) {
  const rgb = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!rgb) return false;
  const [, red, green, blue] = rgb.map(Number);
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  return luminance < 0.18;
}

function assertExpectedActions(actualActions, expectedActions) {
  assert(Array.isArray(actualActions), "actions가 배열이 아님");
  assert(actualActions.length === expectedActions.length, `action 개수 불일치: expected ${expectedActions.length}, got ${actualActions.length}`);
  for (let index = 0; index < expectedActions.length; index += 1) {
    const actual = actualActions[index];
    const expected = expectedActions[index];
    assert(actual.type === expected.type, `action[${index}] type 불일치: expected ${expected.type}, got ${actual.type}`);
    if (expected.payload) assertSubset(actual.payload, expected.payload, `action[${index}].payload`);
  }
}

function assertSubset(actual, expected, pathName) {
  for (const [key, value] of Object.entries(expected)) {
    const actualValue = actual?.[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      assertSubset(actualValue, value, `${pathName}.${key}`);
    } else {
      assert(actualValue === value, `${pathName}.${key} expected ${JSON.stringify(value)}, got ${JSON.stringify(actualValue)}`);
    }
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function markdownReport({ baseUrl, startedAt, passed, failed, results }) {
  const lines = [
    "# Playwright Usage + AI Reaction",
    "",
    `- Base URL: ${baseUrl}`,
    `- Started: ${startedAt.toISOString()}`,
    `- Result: ${passed}/${results.length} passed`,
    `- Failed: ${failed}`,
    "",
    "| Group | Case | Result | Duration | Details |",
    "| --- | --- | --- | ---: | --- |",
  ];
  for (const result of results) {
    lines.push(
      `| ${result.group} | ${result.id} | ${result.passed ? "PASS" : "FAIL"} | ${result.durationMs}ms | ${escapePipe(result.cause ?? result.description ?? "")} |`,
    );
  }
  return `${lines.join("\n")}\n`;
}

function escapePipe(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}
