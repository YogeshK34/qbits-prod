#!/usr/bin/env node

/**
 * CLI tool to test hybrid signature implementation
 * Usage:
 *   node test-hybrid-signatures.js [message]
 */

const { testHybridSignatures } = require('./hybrid-signature-test');

// Run tests
console.log('Running hybrid signature tests...\n');
const results = testHybridSignatures();
console.log('\nTests completed successfully.');

// If you need the results for further processing, they are available in the 'results' variable