import { cronJobs } from "convex/server"
import { internal } from "./_generated/api"

const crons = cronJobs()

// Run daily operational alerts for expiring lots, low stock, and RFQ SLA breaches
crons.daily(
  "operational alerts",
  { hourUTC: 8, minuteUTC: 0 },
  internal.alerts.runOperationalChecks
)

export default crons
