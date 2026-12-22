/**
 * The demo storefront shows fictional apps, ratings, and checkout flows, and has no
 * access control. It is off unless a developer sets OPENSTORE_DEMO=1.
 */
export const demoEnabled = process.env.OPENSTORE_DEMO === "1";
