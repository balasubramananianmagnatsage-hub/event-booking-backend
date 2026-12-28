const env = require('./environment');

/**
 * Rate limits for the whole API, in one place. The rate-limit plugin asks this
 * class for each route's limit as the route is registered, so route files do not
 * configure anything.
 *
 * Every route gets its own counter per IP. A route uses the first rule whose
 * pattern matches its full URL, or the default limit. `max` values are the
 * production numbers; the real limit is max x RATE_LIMIT_MULTIPLIER per
 * RATE_LIMIT_WINDOW:
 *   production   max      per 15 minutes
 *   development  max x 10 per 1 minute
 * RATE_LIMIT_ENABLED=false turns all limits off. Counts are kept in memory, so
 * restarting the server resets them.
 *
 * To give a route a different limit, add a rule below. A route can still set
 * its own `config: { rateLimit: {...} }` or `config: { rateLimit: false }`,
 * which wins over these rules.
 */
class RateLimitPolicy {
    constructor({ enabled = true, multiplier = 1, timeWindow = '15 minutes', defaultMax, rules = [], exempt = [] }) {
        this.enabled = enabled;
        this.multiplier = multiplier;
        this.timeWindow = timeWindow;
        this.defaultMax = defaultMax;
        this.rules = rules;
        this.exempt = exempt;
    }

    // The base (production) max for a route URL
    baseMaxFor(url) {
        const rule = this.rules.find(({ pattern }) => pattern.test(url));
        return rule ? rule.max : this.defaultMax;
    }

    isExempt(url, method) {
        return method === 'OPTIONS' || this.exempt.some((pattern) => pattern.test(url));
    }

    /**
     * The value to put in a route's config.rateLimit:
     * { max, timeWindow }, or false for no limit.
     */
    configFor({ url, method }) {
        if (!this.enabled || this.isExempt(url, method)) return false;
        return {
            max: Math.ceil(this.baseMaxFor(url) * this.multiplier),
            timeWindow: this.timeWindow,
        };
    }
}

const rateLimitPolicy = new RateLimitPolicy({
    enabled: env.rateLimit.enabled,
    multiplier: env.rateLimit.multiplier,
    timeWindow: env.rateLimit.window,

    // Any route without a rule: about one request per second on average
    defaultMax: 1000,

    // First match wins, so put the more specific patterns first.
    // Stricter limits for routes that can be brute-forced or that send emails.
    rules: [
        { pattern: /\/admin\/_o\/auth\/login$/, max: 10 },
        { pattern: /\/auth\/login$/, max: 20 },
        { pattern: /\/auth\/google$/, max: 20 },
        { pattern: /\/auth\/register$/, max: 10 },
        { pattern: /\/auth\/verify-email$/, max: 20 },
        { pattern: /\/auth\/resend-otp$/, max: 5 },
        { pattern: /\/auth\/forgot-password$/, max: 5 },
        { pattern: /\/auth\/reset-password$/, max: 10 },
        { pattern: /\/auth\/change-password$/, max: 10 },
        // Organiser onboarding link: public, saves as the organiser types
        { pattern: /\/_o\/organizer-onboarding\//, max: 300 },
    ],

    // Never limited
    exempt: [/^\/healthcheck$/],
});

module.exports = { RateLimitPolicy, rateLimitPolicy };
