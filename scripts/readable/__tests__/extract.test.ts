import { extractText, h1Reached, hasOnLine } from "../extract";

const LONG = "Ова е долг пасус од текст за да ја помине прагот на Readability. ".repeat(12);

const header =
  '<header><nav aria-label="Главно"><a href="/">Почетна</a><a href="/x">Рецепт</a></nav><div>Пензија 2060</div></header>';
const table =
  '<div role="list"><div role="listitem"><div dir="auto"><span>Label</span><span>: </span><span>Value</span></div></div></div>' +
  '<div role="table"><div role="row"><div role="cell">A</div><div role="cell">B</div></div></div>' +
  "<table><tr><th>Label2</th><td>Value2</td></tr><tr><th>Empty</th><td></td></tr></table>";

const page = (body: string) =>
  `<!doctype html><html><head><title>T</title></head><body>${header}<main><h1>Title</h1>${body}</main><footer>Foot</footer></body></html>`;

const lines = (text: string) => text.split("\n");

describe("extractText", () => {
  it("strips the chrome, keeps rows and splits div tables (fixture A)", () => {
    const { text } = extractText(page(`<p>${LONG}</p><p>${LONG}</p>${table}`), "http://x/");
    expect(text.startsWith("Title")).toBe(true);
    expect(text).toMatch(/^Label: Value$/m);
    expect(text).toMatch(/^Label2\s+Value2$/m);
    expect(lines(text)).toEqual(expect.arrayContaining(["A", "B", "Empty"]));
    expect(text).not.toContain("Почетна");
    expect(text).not.toContain("Foot");
  });

  it("falls back to <main> when Readability gives up (fixture B)", () => {
    const { text } = extractText(page(`<p>Кратко.</p>${table}`), "http://x/");
    expect(text.startsWith("Title")).toBe(true);
    expect(text).not.toContain("Почетна");
    expect(text).toMatch(/^Label: Value$/m);
  });

  it("collapses whitespace inside a paragraph (fixture C)", () => {
    const { text } = extractText(page(`<p>a\n  b</p><p>${LONG}</p>`), "http://x/");
    expect(lines(text)).toContain("a b");
  });

  it("finds a value with a no-break space (R2 needles)", () => {
    const value = "54,4\u00a0милијарди";
    const { text } = extractText(
      page(`<p>${LONG}</p><div>Износ</div><table><tr><th>Износ</th><td>${value}</td></tr></table>`),
      "http://x/",
    );
    expect(hasOnLine(text, "Износ", value)).toBe(true);
    expect(hasOnLine(text, value, "Износ")).toBe(false);
  });

  it("lets Readability drop chrome-like link lists that are inside <main> (fixture D)", () => {
    const chrome = `<div role="navigation"><ul>${'<li><a href="/x">Врска</a></li>'.repeat(30)}</ul></div>`;
    const html = `<!doctype html><html><head><title>T</title></head><body><main>${chrome}<h1>Наслов</h1><p>${LONG}</p><p>${LONG}</p></main></body></html>`;
    const { text } = extractText(html, "http://x/");
    // The <main> alone would start with thirty links; Readability's result does not.
    expect(text).not.toContain("Врска");
    expect(text).toContain("Ова е долг пасус");
  });

  it("reaches an h1 that repeats the title through the title (fixture E)", () => {
    const html = `<!doctype html><html><head><title>The recipe — Penzija 2060</title></head><body><main><h1>The recipe</h1><p>${LONG}</p><p>${LONG}</p></main></body></html>`;
    const { title, text } = extractText(html, "http://x/");
    // Readability removes the h1 that duplicates the title and reports the title separately.
    expect(text).not.toMatch(/^The recipe$/m);
    expect(h1Reached("<h1>The recipe</h1>", title, text)).toBe(true);
    expect(h1Reached("<h1>Something else</h1>", title, text)).toBe(false);
  });

  it("needs every block of a multi-block h1 (fixture F)", () => {
    const h1 = "<h1><div>Твојата пензија.</div><div>Не во 2060.</div></h1>";
    expect(h1Reached(h1, "Пензија 2060 — твојата пензија. Не во 2060.", "x")).toBe(true);
    expect(h1Reached(h1, "Пензија 2060 — твојата пензија.", "x")).toBe(false);
    expect(h1Reached(h1, "Пензија", "Твојата пензија.\nНе во 2060.\nпасус")).toBe(true);
  });
});
