import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  items: defineTable({
    text: v.string(),
    emoji: v.optional(v.string()),
    quantity: v.number(),
    price: v.number(),
    link: v.string(),
    completed: v.boolean(),
    createdAt: v.number(),
  }),
  budget: defineTable({
    amount: v.number(),
  }),
});