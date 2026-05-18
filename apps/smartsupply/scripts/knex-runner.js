// Tiny launcher so the knex CLI works regardless of whether `knex` was
// hoisted by npm workspaces to the repo root or installed locally.
require('ts-node/register/transpile-only');
require(require.resolve('knex/bin/cli.js'));
