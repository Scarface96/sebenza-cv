import type { OrderStatus } from "./schema";

const labels: Record<OrderStatus, string> = {
  new: "Order received",
  deposit_paid: "Deposit paid",
  in_progress: "Being written",
  draft_sent: "Draft sent to you",
  completed: "Completed",
  cancelled: "Cancelled",
};

const clientDescriptions: Record<OrderStatus, string> = {
  new: "We've got your order. Pay your 50% deposit so we can start.",
  deposit_paid: "Deposit received. Send us your info on WhatsApp if you haven't yet.",
  in_progress: "We're writing your documents now.",
  draft_sent: "Your draft is ready. Check it and tell us about any changes.",
  completed: "All done. Good luck with your applications!",
  cancelled: "This order was cancelled. Contact us if this is a mistake.",
};

/** Happy-path order of statuses, used for progress timelines. */
const flow: OrderStatus[] = ["new", "deposit_paid", "in_progress", "draft_sent", "completed"];

const badgeVariant: Record<
  OrderStatus,
  "primary" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  new: "warning",
  deposit_paid: "primary",
  in_progress: "primary",
  draft_sent: "secondary",
  completed: "success",
  cancelled: "destructive",
};

export const orderStatus = { labels, clientDescriptions, flow, badgeVariant };