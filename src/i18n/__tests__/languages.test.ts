import { isLanguage } from "../languages";

describe("isLanguage", () => {
  it("accepts the two languages of the site", () => {
    expect(isLanguage("mk")).toBe(true);
    expect(isLanguage("en")).toBe(true);
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "prototype"])(
    "does not accept %j, a name every object inherits",
    (name) => {
      expect(isLanguage(name)).toBe(false);
    },
  );

  it.each(["isPrototypeOf", "propertyIsEnumerable", "__lookupGetter__", "length", "push", "0"])(
    "does not accept %j, a name the list or an object inherits",
    (name) => {
      expect(isLanguage(name)).toBe(false);
    },
  );

  it.each(["", "de", "MK", "en-US", " mk"])("does not accept %j", (value) => {
    expect(isLanguage(value)).toBe(false);
  });

  it("does not accept a missing language", () => {
    expect(isLanguage(null)).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
  });
});
