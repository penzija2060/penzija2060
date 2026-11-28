import { eq, sql } from "drizzle-orm";

import { seedSupporter, supporterRowCount } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { supporters } from "../schema";

describe("supporters schema", () => {
  it("assigns consecutive numbers from the sequence at confirmation", async () => {
    const { db, close } = await testDb();
    try {
      const first = await seedSupporter(db);
      const second = await seedSupporter(db);
      expect(first.status).toBe("pending");
      expect(first.number).toBeNull();

      const confirm = async (id: number) =>
        must(
          (
            await db
              .update(supporters)
              .set({ status: "confirmed", number: sql`nextval('supporter_number_seq')` })
              .where(eq(supporters.id, id))
              .returning({ number: supporters.number })
          )[0],
          "confirmed row",
        ).number;

      expect(await confirm(first.id)).toBe(1);
      expect(await confirm(second.id)).toBe(2);
    } finally {
      await close();
    }
  });

  it("rejects a second row with the same email_hmac", async () => {
    const { db, close } = await testDb();
    try {
      await seedSupporter(db, { emailHmac: "same-hmac" });
      await expect(seedSupporter(db, { emailHmac: "same-hmac" })).rejects.toMatchObject({
        cause: { constraint: "supporters_email_hmac_unique" },
      });
      expect(await supporterRowCount(db)).toBe(1);
    } finally {
      await close();
    }
  });
});
