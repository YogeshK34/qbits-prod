/**
 * Example usage of the WebAssembly-accelerated hybrid signature scheme
 */
const hybridSignature = require('../lib/hybrid-signature-wasm-final');

async function demonstrateHybridSignatures() {
  console.log('=== WebAssembly Hybrid Signature Demo ===\n');

  // Step 1: Generate a key pair
  console.log('1. Generating hybrid key pair...');
  const keyPair = await hybridSignature.generateKeyPair();
  console.log('   ✓ Key pair generated\n');

  // Step 2: Create a message to sign
  const message = Buffer.from('This is a secure message that requires quantum resistance');
  console.log('2. Message to sign:', message.toString());

  // Step 3: Sign the message using the hybrid scheme
  console.log('\n3. Signing message with hybrid scheme...');
  const signature = await hybridSignature.signHybrid(message, keyPair.privateKey);
  console.log('   ✓ Signature created');
  
  // Step 4: Verify the signature
  console.log('\n4. Verifying hybrid signature...');
  const isValid = await hybridSignature.verifyHybrid(message, signature, keyPair.publicKey);
  console.log('   ✓ Signature is', isValid ? 'VALID' : 'INVALID');
  
  // Step 5: Try with a tampered message (negative test case)
  const tamperedMessage = Buffer.from('This message has been tampered with');
  console.log('\n5. Verifying with tampered message...');
  const tamperedResult = await hybridSignature.verifyHybrid(tamperedMessage, signature, keyPair.publicKey);
  console.log('   ✓ Tampered signature is', tamperedResult ? 'VALID (unexpected!)' : 'INVALID (expected)');

  // Step 6: Compare with standard approach
  console.log('\n6. For comparison - standard signature approach...');
  const standardSignature = await hybridSignature.signStandard(message, keyPair.privateKey);
  const standardVerified = await hybridSignature.verifyStandard(message, standardSignature, keyPair.publicKey);
  console.log('   ✓ Standard signature is', standardVerified ? 'VALID' : 'INVALID');

  console.log('\n=== Demo Complete ===');
}

// Run the demo
demonstrateHybridSignatures().catch(error => {
  console.error('Demo failed:', error);
});