import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter"
import { components } from "./_generated/api"

export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // Public contact form: per-email + global safety net
  contactSubmit: { kind: "token bucket", rate: 5, period: HOUR, capacity: 5 },
  contactSubmitGlobal: { kind: "fixed window", rate: 60, period: HOUR },

  // RFQ / enquiry submission (web form + MCP agent): per-email + global
  enquirySubmit: { kind: "token bucket", rate: 10, period: HOUR, capacity: 5 },
  enquirySubmitGlobal: { kind: "fixed window", rate: 100, period: HOUR },

  // Checkout order placement: per-email
  placeOrder: { kind: "token bucket", rate: 10, period: HOUR, capacity: 5 },

  // Order / enquiry thread messages: per-user
  postMessage: {
    kind: "token bucket",
    rate: 20,
    period: MINUTE,
    capacity: 10,
  },

  // File / avatar upload URL generation: per-user
  generateUploadUrl: {
    kind: "token bucket",
    rate: 15,
    period: MINUTE,
    capacity: 10,
  },

  // Custom PDF catalogue generation/saving: per-user
  createCustomCatalogue: {
    kind: "token bucket",
    rate: 10,
    period: HOUR,
    capacity: 5,
  },

  // Public catalogue download counter: per-catalogue
  incrementDownload: {
    kind: "fixed window",
    rate: 30,
    period: MINUTE,
    capacity: 30,
  },
})
