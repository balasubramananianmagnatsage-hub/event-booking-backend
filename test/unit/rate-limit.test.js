const { test } = require('tap');
const { RateLimitPolicy } = require('../../src/config/rate-limit');

const policy = new RateLimitPolicy({
    multiplier: 10,
    timeWindow: '1 minute',
    defaultMax: 1000,
    rules: [
        { pattern: /\/admin\/_o\/auth\/login$/, max: 10 },
        { pattern: /\/auth\/login$/, max: 20 },
    ],
    exempt: [/^\/healthcheck$/],
});

test('RateLimitPolicy', async (t) => {
    t.same(policy.configFor({ url: '/api/v1/admin/_o/auth/login', method: 'POST' }), { max: 100, timeWindow: '1 minute' },
        'the first matching rule wins, times the multiplier');
    t.same(policy.configFor({ url: '/api/v1/_o/auth/login', method: 'POST' }), { max: 200, timeWindow: '1 minute' });
    t.same(policy.configFor({ url: '/api/v1/_o/event/list', method: 'GET' }), { max: 10000, timeWindow: '1 minute' },
        'routes without a rule get the default');
    t.equal(policy.configFor({ url: '/healthcheck', method: 'GET' }), false, 'exempt routes have no limit');
    t.equal(policy.configFor({ url: '/api/v1/_o/auth/login', method: 'OPTIONS' }), false, 'CORS preflight is not limited');

    const off = new RateLimitPolicy({ enabled: false, defaultMax: 1 });
    t.equal(off.configFor({ url: '/api/v1/_o/auth/login', method: 'POST' }), false, 'disabled turns every limit off');
});
