import { actor, startSession } from "./session";
import { mutation } from "./_generated/server";
import { v } from "convex/values";

export const register = mutation({
  args: { token: v.string(),
    username: v.string(),
    password: v.string(),
    invitePassword: v.string(),
  },
  handler: async (ctx, { username, password, invitePassword, token }) => {
    const required = process.env.INVITE_PASSWORD;
    if (required != null && required !== "") {
      if (invitePassword !== required) {
        return { ok: false, error: "Invalid invite code" };
      }
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (existing) return { ok: false, error: "Hunter name already taken" };

    const passwordHash = btoa(password);
    const role = "hunter";
    const userId = await ctx.db.insert("users", { username, passwordHash, role });

    await ctx.db.insert("hunters", {
      userId,
      username,
      title: "Greenhorn",
      badges: [],
      huntsCompleted: 0,
      joinedAt: Date.now(),
    });

    await startSession(ctx, userId, token);
    return { ok: true, username, role };
  },
});

export const login = mutation({
  args: { token: v.string(), username: v.string(), password: v.string() },
  handler: async (ctx, { username, password, token }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (!user) return { ok: false, error: "Hunter not found" };
    if (user.passwordHash !== btoa(password))
      return { ok: false, error: "Wrong password" };
    await startSession(ctx, user._id, token);
    return { ok: true, username: user.username, role: user.role || "hunter" };
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await actor(ctx, token);
    await ctx.db.patch(user._id, { sessionDigest: undefined, sessionExpires: undefined });
  },
});
