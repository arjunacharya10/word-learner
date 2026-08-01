// Cloudflare Pages gives every deployment its own preview URL in addition to the
// stable production one, but the GitHub OAuth App only has the stable domain
// registered as its callback. The OAuth redirect_uri must always point there,
// regardless of which URL actually served the request — otherwise GitHub rejects
// the request with a redirect_uri mismatch whenever someone reaches the app via
// a preview URL (or has one bookmarked / added to their home screen).
export const CANONICAL_ORIGIN = 'https://word-learner-54q.pages.dev'
