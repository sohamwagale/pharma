/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js"
import type * as catalogues from "../catalogues.js"
import type * as categories from "../categories.js"
import type * as contactMessages from "../contactMessages.js"
import type * as enquiries from "../enquiries.js"
import type * as files from "../files.js"
import type * as http from "../http.js"
import type * as inventory from "../inventory.js"
import type * as products from "../products.js"
import type * as seed from "../seed.js"
import type * as seedData from "../seedData.js"
import type * as siteContent from "../siteContent.js"
import type * as validators from "../validators.js"

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server"

declare const fullApi: ApiFromModules<{
  auth: typeof auth
  catalogues: typeof catalogues
  categories: typeof categories
  contactMessages: typeof contactMessages
  enquiries: typeof enquiries
  files: typeof files
  http: typeof http
  inventory: typeof inventory
  products: typeof products
  seed: typeof seed
  seedData: typeof seedData
  siteContent: typeof siteContent
  validators: typeof validators
}>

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
>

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
>

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">
}
