/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as addresses from "../addresses.js";
import type * as aggregates from "../aggregates.js";
import type * as alerts from "../alerts.js";
import type * as auth from "../auth.js";
import type * as catalogues from "../catalogues.js";
import type * as categories from "../categories.js";
import type * as contactMessages from "../contactMessages.js";
import type * as crons from "../crons.js";
import type * as customCatalogues from "../customCatalogues.js";
import type * as email from "../email.js";
import type * as enquiries from "../enquiries.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as inventory from "../inventory.js";
import type * as mcp from "../mcp.js";
import type * as mcpTools from "../mcpTools.js";
import type * as notifications from "../notifications.js";
import type * as orders from "../orders.js";
import type * as products from "../products.js";
import type * as rateLimiter from "../rateLimiter.js";
import type * as seed from "../seed.js";
import type * as seedData from "../seedData.js";
import type * as settings from "../settings.js";
import type * as siteContent from "../siteContent.js";
import type * as timeline from "../timeline.js";
import type * as validators from "../validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  addresses: typeof addresses;
  aggregates: typeof aggregates;
  alerts: typeof alerts;
  auth: typeof auth;
  catalogues: typeof catalogues;
  categories: typeof categories;
  contactMessages: typeof contactMessages;
  crons: typeof crons;
  customCatalogues: typeof customCatalogues;
  email: typeof email;
  enquiries: typeof enquiries;
  files: typeof files;
  http: typeof http;
  inventory: typeof inventory;
  mcp: typeof mcp;
  mcpTools: typeof mcpTools;
  notifications: typeof notifications;
  orders: typeof orders;
  products: typeof products;
  rateLimiter: typeof rateLimiter;
  seed: typeof seed;
  seedData: typeof seedData;
  settings: typeof settings;
  siteContent: typeof siteContent;
  timeline: typeof timeline;
  validators: typeof validators;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  mcp: import("@convex-dev/mcp/_generated/component.js").ComponentApi<"mcp">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  aggregate: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"aggregate">;
  shardedCounter: import("@convex-dev/sharded-counter/_generated/component.js").ComponentApi<"shardedCounter">;
};
