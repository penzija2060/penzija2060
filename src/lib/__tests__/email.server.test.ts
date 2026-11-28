import { StatusError } from "expo-server";

import { emailConfigured, sendEmail } from "../email.server";

const mockSend = jest.fn();
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({ emails: { send: mockSend } })),
}));

const ORIGINAL_ENV = process.env;
const TOKEN = "ab".repeat(32);
const message = {
  to: "reader.person@example.com",
  subject: "Confirm your pledge",
  html: "<p>…</p>",
  text: `Open the page:\nhttps://site.test/potvrdi?t=${TOKEN}\n\nKeep this email.`,
};

const stubEnv = (values: Record<string, string>) => {
  process.env = { ...values } as NodeJS.ProcessEnv;
};

let log: jest.SpyInstance;

beforeEach(() => {
  mockSend.mockReset();
  log = jest.spyOn(console, "log").mockImplementation(() => undefined);
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
  log.mockRestore();
});

describe("without a Resend key outside production", () => {
  test("logs the subject and the link path with the token replaced, and sends nothing", async () => {
    stubEnv({ NODE_ENV: "development" });
    await expect(sendEmail(message)).resolves.toBeUndefined();
    const logged = log.mock.calls.flat().join("\n");
    expect(logged).toContain("Confirm your pledge");
    expect(logged).toContain("/potvrdi?t=…");
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain("reader.person");
    expect(mockSend).not.toHaveBeenCalled();
  });
});

describe("in production", () => {
  test("without a key it throws a 503 and logs nothing", async () => {
    stubEnv({ NODE_ENV: "production", EMAIL_FROM: "Пензија 2060 <prijavi@example.test>" });
    await expect(sendEmail(message)).rejects.toBeInstanceOf(StatusError);
    await expect(sendEmail(message)).rejects.toMatchObject({ status: 503 });
    expect(log).not.toHaveBeenCalled();
  });

  test("without a sender it throws a 503, even with a key", async () => {
    stubEnv({ NODE_ENV: "production", RESEND_API_KEY: "re_test", EMAIL_FROM: "" });
    await expect(sendEmail(message)).rejects.toMatchObject({ status: 503 });
    expect(mockSend).not.toHaveBeenCalled();
  });

  test("with a key and a sender it sends through Resend", async () => {
    stubEnv({
      NODE_ENV: "production",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "Пензија 2060 <prijavi@example.test>",
    });
    mockSend.mockResolvedValue({ data: { id: "1" }, error: null });
    await sendEmail(message);
    expect(mockSend).toHaveBeenCalledWith({
      from: "Пензија 2060 <prijavi@example.test>",
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
    expect(log).not.toHaveBeenCalled();
  });

  test("a rejection from Resend throws an error named after the failure, not quoting the address", async () => {
    stubEnv({
      NODE_ENV: "production",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "Пензија 2060 <prijavi@example.test>",
    });
    mockSend.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: message.to },
    });
    const error = await sendEmail(message).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).name).toBe("validation_error");
    expect((error as Error).message).toBe("Resend rejected the email");
    expect(JSON.stringify([(error as Error).name, (error as Error).message])).not.toContain(
      "reader.person",
    );
  });
});

test("emailConfigured: always outside production, with a key and a sender in production", () => {
  const base = { resendApiKey: undefined, emailFrom: "" };
  expect(emailConfigured({ ...base, production: false })).toBe(true);
  expect(emailConfigured({ ...base, production: true })).toBe(false);
  expect(emailConfigured({ production: true, resendApiKey: "re_test", emailFrom: "" })).toBe(false);
  expect(
    emailConfigured({ production: true, resendApiKey: undefined, emailFrom: "a <a@b.c>" }),
  ).toBe(false);
  expect(
    emailConfigured({ production: true, resendApiKey: "re_test", emailFrom: "a <a@b.c>" }),
  ).toBe(true);
});
