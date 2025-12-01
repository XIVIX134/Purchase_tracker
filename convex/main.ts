import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// --- Items ---

export const getItems = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("items").order("desc").collect();
  },
});

export const addItem = mutation({
  args: {
    text: v.string(),
    emoji: v.optional(v.string()),
    quantity: v.number(),
    price: v.number(),
    link: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("items", {
      ...args,
      completed: false,
      createdAt: Date.now(),
    });
  },
});

export const toggleComplete = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.id);
    if (item) {
      await ctx.db.patch(args.id, { completed: !item.completed });
    }
  },
});

export const deleteItem = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

export const updateItem = mutation({
  args: {
    id: v.id("items"),
    text: v.string(),
    emoji: v.optional(v.string()),
    quantity: v.number(),
    price: v.number(),
    link: v.string(),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

export const clearCompleted = mutation({
  args: {},
  handler: async (ctx) => {
    const completed = await ctx.db
      .query("items")
      .filter((q) => q.eq(q.field("completed"), true))
      .collect();
    for (const item of completed) {
      await ctx.db.delete(item._id);
    }
  },
});

// --- Budget ---

export const getBudget = query({
  args: {},
  handler: async (ctx) => {
    const budgetDoc = await ctx.db.query("budget").first();
    return budgetDoc?.amount ?? 0;
  },
});

export const updateBudget = mutation({
  args: { amount: v.number() },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("budget").first();
    if (existing) {
      await ctx.db.patch(existing._id, { amount: args.amount });
    } else {
      await ctx.db.insert("budget", { amount: args.amount });
    }
  },
});