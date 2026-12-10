import { extractText, hasOnLine } from "../extract";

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
});
