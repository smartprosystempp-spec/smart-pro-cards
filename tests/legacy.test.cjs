'use strict';
/* Το αυθεντικό alpha.10 φυλάσσεται αυτούσιο στο legacy/ (από το PR #1, Νοέμβριος 2026). */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'legacy', 'smart-pro-cards-alpha.10.js');
const data = fs.readFileSync(file);
assert.equal(data.length, 85397, 'Άλλαξε το μέγεθος του αυθεντικού alpha.10');
assert.equal(crypto.createHash('sha256').update(data).digest('hex'),
  'db611964bab281eb0d7e67e5f137189b6dee87a5c0bd5931daaadc9f128177a8', 'Άλλαξε το αυθεντικό alpha.10');
console.log('PASS: το αυθεντικό alpha.10 είναι ανέπαφο');
