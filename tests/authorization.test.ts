import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.ts");
const alice = "a".repeat(64);
const bob = "b".repeat(64);
test("quest authorship and approval follow the session", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(api.auth.register, { username: "Guildmaster", password: "fixture", invitePassword: "", token: bob });
  const questId = await t.mutation(api.quests.createRequest, {
    token: bob, requestedBy: "another-user", title: "Quest", description: "Test", rank: "low", stars: 1, category: "hunt",
  });
  expect((await t.query(api.quests.list, {})).page[0].postedBy).toBe("Guildmaster");
  expect((await t.mutation(api.quests.approveQuest, { questId, username: "another-user", token: bob })).ok).toBe(false);
  await t.mutation(api.auth.logout, { token: bob });
  await expect(t.mutation(api.quests.accept, { questId, username: "Guildmaster", token: bob })).rejects.toThrow();
});
