import { confirmationEmail, deletedEmail } from "../email";

const URL_WITH_QUERY = `https://site.test/potvrdi?t=${"ab".repeat(32)}&x=1`;

describe("confirmationEmail", () => {
  test.each(["mk", "en"] as const)(
    "%s: carries the link and says to keep the email",
    (language) => {
      const { subject, html, text } = confirmationEmail(language, URL_WITH_QUERY);
      expect(subject).toContain("Пензија 2060");
      expect(text).toContain(URL_WITH_QUERY);
      expect(html).toContain(`<html lang="${language}">`);
      // The keep-this-email note is the one the confirmation page and the privacy page promise.
      const keep = language === "mk" ? "Чувај ја е-поштата" : "Keep the email";
      expect(text).toContain(keep);
      expect(html).toContain(keep);
      expect(text).toMatch(/7/);
    },
  );

  test("the HTML escapes the link, so a query string cannot break out of the attribute", () => {
    const { html } = confirmationEmail("en", 'https://site.test/potvrdi?t=a"b&c=<d>');
    expect(html).toContain("t=a&quot;b&amp;c=&lt;d&gt;");
    expect(html).not.toContain('t=a"b');
  });

  test("the two languages differ", () => {
    expect(confirmationEmail("mk", URL_WITH_QUERY).subject).not.toBe(
      confirmationEmail("en", URL_WITH_QUERY).subject,
    );
  });
});

describe("deletedEmail", () => {
  test.each(["mk", "en"] as const)("%s: says the pledge is deleted, with no link", (language) => {
    const { subject, html, text } = deletedEmail(language);
    expect(subject).toContain("Пензија 2060");
    expect(text).not.toMatch(/https?:\/\//);
    expect(html).not.toContain("<a ");
    expect(text.length).toBeGreaterThan(40);
  });
});
