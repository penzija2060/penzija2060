// Measures Cumulative Layout Shift of the built site, per route and viewport:
//   pnpm export:web && pnpm cls:serve         (the production build is what visitors get; plain
//                                              `npx expo serve` answers 503 for `/` and `/en`)
//   pnpm cls http://localhost:8081            (add route paths after the origin to measure only those)
// Chrome (the installed Google Chrome, nothing is downloaded) loads every page with the cache off,
// a slow network (400 kbit/s, 400 ms latency) and a 4x slower CPU, so web fonts and the page's
// JavaScript arrive late and any shift they cause is large enough to see. After the load it waits,
// scrolls to the bottom in steps (shifts while scrolling count) and waits again. Prints one line
// per route and viewport, `CLS <score> <route> <viewport>`, then the nodes that moved most, and
// exits non-zero when any score is above 0. Options: --no-throttle (a fast look while iterating),
// --viewport=desktop|mobile, --stored=<age>,<salary> (measure the given routes as a visitor whose
// calculator stored these inputs), --scheme=dark|light (the colour scheme the browser reports; the site
// is light only, so dark is the strict case, and fixing it makes the result independent of the
// machine's own setting), --jobs=<n> (pages measured at once, default 4).
import puppeteer, { type Browser, type CDPSession, type Page } from "puppeteer-core";

// The pages that render without a token or a session. `/potvrdi` is POST-only and `/dobredojde`
// needs a token.
const ROUTES: Target[] = [
  { route: "/" },
  { route: "/presmetaj" },
  { route: "/presmetaj?vozrast=40&plata=50000" },
  { route: "/recept" },
  { route: "/recept/3" },
  { route: "/recept/10" },
  { route: "/patot" },
  { route: "/prasanja" },
  { route: "/sojuznici" },
  { route: "/pratenici" },
  { route: "/pratenici?partija=ВЛЕН" },
  { route: "/za-nas" },
  { route: "/privatnost" },
  { route: "/izvori" },
  // A link to an anchor: the page scrolls to it once it is there, which must not count as a shift.
  { route: "/za-nas#greska" },
  { route: "/izvori#mapas-ar-2024" },
  { route: "/odjavi" },
  // The review page as a visitor sees it: the sign-in. The review state needs an account and a
  // session, which the stand-in database does not have (accounts are made from the CLI, never
  // seeded), so it is checked by eye (see the task report).
  { route: "/pregled" },
  { route: "/en" },
  { route: "/en/presmetaj" },
  { route: "/en/recept/3" },
  { route: "/en/patot" },
  { route: "/en/prasanja" },
  { route: "/en/sojuznici" },
  { route: "/en/pratenici" },
  { route: "/en/za-nas" },
  { route: "/en/privatnost" },
  { route: "/en/izvori" },
  // The 404 pages: a step that does not exist (the middleware's own HTML), and any other address
  // (the router's not-found screen).
  { route: "/recept/11" },
  { route: "/nepoznato" },
  // A returning visitor: the calculator's stored inputs replace the server's defaults (30 years,
  // 72.500) once the page's script runs. Long figures (a high salary, the longest pension
  // figures), the shortest (no salary, so no pension and no difference to show) and the numbers
  // that make a sentence wrap differently must change text only.
  ...["/", "/presmetaj", "/recept/3", "/en", "/en/recept/3"].flatMap((route) =>
    [
      { age: 20, salary: 300_000 },
      { age: 63, salary: 0 },
      { age: 63, salary: 5000 },
      { age: 40, salary: 120_000 },
    ].map((stored) => ({ route, stored })),
  ),
];

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
];

// 400 kbit/s down and up, 400 ms round trip.
const NETWORK = {
  offline: false,
  latency: 400,
  downloadThroughput: 50_000,
  uploadThroughput: 50_000,
};
const CPU_SLOWDOWN = 4;
const SETTLE_MS = 3000;
const SCROLL_SETTLE_MS = 1000;
const TOP_NODES = 5;

type Target = { route: string; stored?: { age: number; salary: number } };
type Rect = { x: number; y: number; width: number; height: number };
type Source = { node: string; previousRect: Rect; currentRect: Rect };
type Shift = { value: number; startTime: number; hadRecentInput: boolean; sources: Source[] };
type Result = { label: string; viewport: string; score: number; shifts: Shift[]; error?: string };

declare global {
  interface Window {
    __shifts: Shift[];
  }
}

// Runs in the page before any of its scripts. Records every layout-shift entry with the nodes that
// moved, described by their tag, a few ancestors and a snippet of text (the class names of
// React Native Web are hashes, so the text is what identifies a node).
function observeShifts() {
  type LayoutShiftSource = {
    node: Node | null;
    previousRect: DOMRectReadOnly;
    currentRect: DOMRectReadOnly;
  };
  type LayoutShiftEntry = PerformanceEntry & {
    value: number;
    hadRecentInput: boolean;
    sources: LayoutShiftSource[];
  };

  const describe = (node: Node | null): string => {
    if (!node) return "(removed from the page)";
    const element = node instanceof Element ? node : node.parentElement;
    if (!element) return "(detached)";
    const path: string[] = [];
    for (
      let current: Element | null = element;
      current && current !== document.body && path.length < 3;
      current = current.parentElement
    ) {
      const testId = current.getAttribute("data-testid");
      const role = current.getAttribute("role");
      path.unshift(
        current.tagName.toLowerCase() +
          (current.id ? `#${current.id}` : "") +
          (testId ? `[data-testid=${testId}]` : "") +
          (role ? `[role=${role}]` : ""),
      );
    }
    const text = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    return `${path.join(" > ")}${text ? ` "${text}"` : ""}`;
  };
  const rect = ({ x, y, width, height }: DOMRectReadOnly): Rect => ({ x, y, width, height });

  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as LayoutShiftEntry[]) {
      window.__shifts.push({
        value: entry.value,
        startTime: Math.round(entry.startTime),
        hadRecentInput: entry.hadRecentInput,
        sources: entry.sources.map((source) => ({
          node: describe(source.node),
          previousRect: rect(source.previousRect),
          currentRect: rect(source.currentRect),
        })),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function measure(
  browser: Browser,
  origin: string,
  { route, stored }: Target,
  viewport: (typeof VIEWPORTS)[number],
  options: { throttle: boolean; scheme: string },
): Promise<Result> {
  const { throttle, scheme } = options;
  // A context of its own: no cookie, cache or connection is shared between measurements.
  const context = await browser.createBrowserContext();
  const label = stored ? `${route} [stored ${stored.age}y ${stored.salary}]` : route;
  const result: Result = { label, viewport: viewport.name, score: 0, shifts: [] };
  try {
    const page: Page = await context.newPage();
    await page.setViewport({
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
    });
    await page.setCacheEnabled(false);
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
    page.setDefaultNavigationTimeout(300_000);
    if (throttle) {
      const session: CDPSession = await page.createCDPSession();
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", NETWORK);
      await session.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
    }
    // tsx compiles with `keepNames`, which wraps every named function in a `__name(...)` call;
    // the functions sent to the page need that helper to exist there.
    await page.evaluateOnNewDocument("globalThis.__name = (fn) => fn;");
    await page.evaluateOnNewDocument(observeShifts);
    if (stored) {
      // What the calculator persists (src/features/calculator/store.ts through MMKV's web
      // storage, key `<id>\\<name>`).
      await page.evaluateOnNewDocument(
        (value: string) => localStorage.setItem("penzija2060\\calculator", value),
        JSON.stringify({ state: { inputs: stored }, version: 1 }),
      );
    }

    await page.goto(new URL(route, origin).href, { waitUntil: "networkidle0" });
    await sleep(SETTLE_MS);
    // Down to the bottom in screen-sized steps, so content below the fold is seen shifting too.
    // The document itself does not scroll (a React Native Web ScrollView fills the screen), so
    // scroll the element that has the most to scroll.
    await page.evaluate(async (step: number) => {
      const pause = () => new Promise((resolve) => setTimeout(resolve, 250));
      const overflow = (element: Element) => element.scrollHeight - element.clientHeight;
      const scrollable = [document.documentElement, ...document.body.querySelectorAll("*")].filter(
        (element) =>
          overflow(element) > 1 &&
          (element === document.documentElement ||
            ["auto", "scroll"].includes(getComputedStyle(element).overflowY)),
      );
      const scroller = scrollable.sort((a, b) => overflow(b) - overflow(a))[0];
      if (!scroller) return;
      for (let y = 0; y < overflow(scroller); y += step) {
        scroller.scrollTop = y;
        await pause();
      }
      scroller.scrollTop = overflow(scroller);
    }, viewport.height * 0.8);
    await sleep(SCROLL_SETTLE_MS);

    const shifts = await page.evaluate(() => window.__shifts);
    result.shifts = shifts.filter((shift) => !shift.hadRecentInput);
    result.score = result.shifts.reduce((sum, shift) => sum + shift.value, 0);
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
  } finally {
    // A browser that has died takes its contexts with it; the error above is the news.
    await context.close().catch(() => undefined);
  }
  return result;
}

const area = (rect: Rect) => rect.width * rect.height;
// The bounding box of where a node was and where it is now: the region the shift disturbed.
function span(source: Source): number {
  const left = Math.min(source.previousRect.x, source.currentRect.x);
  const top = Math.min(source.previousRect.y, source.currentRect.y);
  const right = Math.max(
    source.previousRect.x + source.previousRect.width,
    source.currentRect.x + source.currentRect.width,
  );
  const bottom = Math.max(
    source.previousRect.y + source.previousRect.height,
    source.currentRect.y + source.currentRect.height,
  );
  return area({ x: left, y: top, width: right - left, height: bottom - top });
}

// A layout-shift entry has one value and several sources; the value is split between the sources
// by the area each disturbed, which names the node that moved most. An estimate, not a metric.
function topNodes(shifts: Shift[]): { node: string; value: number; at: number; move: string }[] {
  const nodes = new Map<string, { value: number; at: number; move: string }>();
  for (const shift of shifts) {
    const total = shift.sources.reduce((sum, source) => sum + span(source), 0);
    for (const source of shift.sources) {
      const share = total > 0 ? span(source) / total : 1 / Math.max(shift.sources.length, 1);
      const entry = nodes.get(source.node) ?? { value: 0, at: shift.startTime, move: "" };
      entry.value += shift.value * share;
      const dy = Math.round(source.currentRect.y - source.previousRect.y);
      const dx = Math.round(source.currentRect.x - source.previousRect.x);
      const dh = Math.round(source.currentRect.height - source.previousRect.height);
      const dw = Math.round(source.currentRect.width - source.previousRect.width);
      entry.move = `dx ${dx} dy ${dy} dw ${dw} dh ${dh}`;
      nodes.set(source.node, entry);
    }
  }
  return [...nodes.entries()]
    .map(([node, entry]) => ({ node, ...entry }))
    .sort((a, b) => b.value - a.value)
    .slice(0, TOP_NODES);
}

const format = (score: number) => (score === 0 ? "0.00" : score.toFixed(4));

async function main() {
  const args = process.argv.slice(2);
  const flags = args.filter((arg) => arg.startsWith("--"));
  const positional = args.filter((arg) => !arg.startsWith("--"));
  const [origin, ...routes] = positional;
  if (!origin) {
    console.error(
      "Usage: pnpm cls <origin> [route ...] [--no-throttle] [--viewport=desktop|mobile] [--stored=age,salary] [--scheme=dark|light] [--jobs=n]",
    );
    process.exitCode = 2;
    return;
  }
  const flag = (name: string) => flags.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];
  const throttle = !flags.includes("--no-throttle");
  const only = flag("viewport");
  const viewports = VIEWPORTS.filter(
    (viewport) => !only || (only === "mobile") === viewport.mobile,
  );
  const scheme = flag("scheme") ?? "dark";
  const jobs = Math.max(1, Number(flag("jobs") ?? 4));
  const [age, salary] = (flag("stored") ?? "").split(",").map(Number);
  const stored =
    age !== undefined && salary !== undefined && !Number.isNaN(age + salary)
      ? { age, salary }
      : undefined;
  const list: Target[] = routes.length > 0 ? routes.map((route) => ({ route, stored })) : ROUTES;

  const browser = await puppeteer.launch({ channel: "chrome", headless: true });
  try {
    const queue = list.flatMap((target) => viewports.map((viewport) => ({ target, viewport })));
    const results: (Result | undefined)[] = [];
    let next = 0;
    const worker = async () => {
      for (let index = next++; index < queue.length; index = next++) {
        const job = queue[index];
        if (!job) continue;
        results[index] = await measure(browser, origin, job.target, job.viewport, {
          throttle,
          scheme,
        });
      }
    };
    await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));

    let worst = 0;
    let failed = false;
    for (const result of results) {
      if (!result) continue;
      if (result.error) {
        failed = true;
        console.log(`ERROR ${result.label} ${result.viewport}: ${result.error}`);
        continue;
      }
      worst = Math.max(worst, result.score);
      console.log(`CLS ${format(result.score)} ${result.label} ${result.viewport}`);
      for (const { node, value, at, move } of topNodes(result.shifts)) {
        console.log(`    ${value.toFixed(4)}  ${node}  (${move}, at ${at} ms)`);
      }
    }
    console.log(
      `worst CLS ${format(worst)} (${scheme} scheme${throttle ? "" : ", not throttled"})`,
    );
    if (failed || worst > 0) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
