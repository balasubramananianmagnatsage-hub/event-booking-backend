// Path aliases for require(): '@models/Category' → src/models/Category.js
//
// The list lives in jsconfig.json ("paths"), which VS Code also reads for
// Ctrl+click / go-to-definition, so editor and runtime always agree.
// Loaded with `node -r ./src/alias.js` (see package.json and nodemon.json) and
// required at the top of server.js and app.js; loading it twice is harmless.

const Module = require('module');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { compilerOptions = {} } = require('../jsconfig.json');
const baseDir = path.join(ROOT, compilerOptions.baseUrl || '.');

// "@models/*": ["src/models/*"] → { name: '@models', dir: '/…/src/models' }
const aliases = Object.entries(compilerOptions.paths || {})
    .map(([key, [target]]) => ({
        name: key.replace(/\/\*$/, ''),
        dir: path.join(baseDir, target.replace(/\/\*$/, '')),
    }))
    .sort((a, b) => b.name.length - a.name.length); // longest first: '@src' must not catch '@srcFoo'

const resolveAlias = (request) => {
    for (const { name, dir } of aliases) {
        if (request === name) return dir; // require('@models') → src/models/index.js
        if (request.startsWith(`${name}/`)) return path.join(dir, request.slice(name.length + 1));
    }
    return request;
};

if (!Module._resolveFilename.__aliasesInstalled) {
    const original = Module._resolveFilename;
    const patched = function resolveFilename(request, ...rest) {
        return original.call(this, resolveAlias(request), ...rest);
    };
    patched.__aliasesInstalled = true;
    Module._resolveFilename = patched;
}

module.exports = { aliases, resolveAlias };
