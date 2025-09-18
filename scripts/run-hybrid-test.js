// This is a CommonJS script to test the hybrid signature implementation
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== Hybrid Signature Test ===\n');

// Compile the TypeScript files to JavaScript
console.log('1. Compiling TypeScript files...');
try {
  execSync('npx tsc --outDir ./dist lib/hybrid-signature.ts lib/hybrid-signature-test.ts --esModuleInterop --target ES2020 --module commonjs', 
    { stdio: 'inherit' });
  console.log('   ✓ Compilation successful');
} catch (error) {
  console.error('   ✗ Compilation failed:', error.message);
  process.exit(1);
}

// Now import the compiled JavaScript files
console.log('\n2. Importing hybrid signature modules...');
try {
  const hybridSignature = require('../dist/lib/hybrid-signature');
  const { testHybridSignatures } = require('../dist/lib/hybrid-signature-test');
  console.log('   ✓ Modules imported successfully');

  console.log('\n3. Running hybrid signature tests...');
  const results = testHybridSignatures();
  
  console.log('\n4. Test results:');
  console.log('   - Standard verification:', results.standardVerified ? 'VALID' : 'INVALID');
  console.log('   - True Hybrid verification:', results.trueHybridVerified ? 'VALID' : 'INVALID');

  console.log('\nTests completed successfully.');
} catch (error) {
  console.error('   ✗ Test failed:', error.message);
  console.error(error.stack);
  process.exit(1);
}