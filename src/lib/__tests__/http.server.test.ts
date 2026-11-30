import { readBody } from "../http.server";

// A request that counts how often its body is read, so a test can tell "refused before reading"
// from "read, then refused".
function requestWith(body: string, headers: Record<string, string> = {}) {
  const text = jest.fn(async () => body);
  return { request: { headers: new Headers(headers), text } as unknown as Request, text };
}

describe("readBody", () => {
  it("reads a JSON object", async () => {
    const { request } = requestWith('{"email":"a@example.com"}', { "content-length": "25" });

    expect(await readBody(request)).toEqual({ email: "a@example.com" });
  });

  it("refuses a body whose content-length is more than the cap, without reading it", async () => {
    const { request, text } = requestWith("{}", { "content-length": "4097" });

    expect(await readBody(request)).toBeNull();
    expect(text).not.toHaveBeenCalled();
  });

  it("takes the cap a route asks for, in the header check as in the read", async () => {
    const declared = requestWith("{}", { "content-length": "5000" });
    expect(await readBody(declared.request, 16_384)).toEqual({});
    expect(declared.text).toHaveBeenCalledTimes(1);

    const tooBig = requestWith("{}", { "content-length": "16385" });
    expect(await readBody(tooBig.request, 16_384)).toBeNull();
    expect(tooBig.text).not.toHaveBeenCalled();
  });

  it("accepts a content-length equal to the cap", async () => {
    const { request, text } = requestWith("{}", { "content-length": "4096" });

    expect(await readBody(request)).toEqual({});
    expect(text).toHaveBeenCalledTimes(1);
  });

  it("still refuses a body that is longer than the cap once read, whatever the header says", async () => {
    const long = JSON.stringify({ note: "x".repeat(5000) });
    const declared: Record<string, string>[] = [
      {},
      { "content-length": "10" },
      { "content-length": "nonsense" },
    ];
    for (const headers of declared) {
      const { request, text } = requestWith(long, headers);

      expect(await readBody(request)).toBeNull();
      expect(text).toHaveBeenCalledTimes(1);
    }
  });

  it("ignores a content-length that is not a plain number and falls back to the read", async () => {
    for (const value of ["", "abc", "-5", "1e9", "4097abc"]) {
      const { request, text } = requestWith("{}", { "content-length": value });

      expect(await readBody(request)).toEqual({});
      expect(text).toHaveBeenCalledTimes(1);
    }
  });

  it("answers null for a body that is not a JSON object", async () => {
    for (const body of ["not json", "[]", "null", "7", '"text"']) {
      expect(await readBody(requestWith(body).request)).toBeNull();
    }
  });
});
