/**
 * Quick test for the security fix in the true hybrid binding implementation
 */
const dilithium = require('../lib/dilithium-wasm');
const trueHybrid = require('../lib/true-hybrid-bridge');
const crypto = require('crypto');
const ethers = require('ethers');

async function testSecurityFix() {
  console.log('🔒 Testing Security Fix for Component Substitution Attack');
  console.log('===================================================');

  // Initialize Dilithium WebAssembly module
  await dilithium.initializeWasmModule();
  console.log('WebAssembly module initialized.');

  // Generate hybrid keys
  const hybridKeys = await trueHybrid.generateHybridKeys({
    dilithiumParams: dilithium.PARAMETER_SETS.DILITHIUM3 
  });

  console.log(`\nGenerated keys for address: ${hybridKeys.address}`);
  
  // Generate 2 different messages
  const message1 = crypto.randomBytes(32).toString('hex');
  const message2 = crypto.randomBytes(32).toString('hex');
  
  console.log('\nSigning two different messages...');
  
  // Sign both messages
  const sig1 = await trueHybrid.signWithHybrid(message1, hybridKeys);
  const sig2 = await trueHybrid.signWithHybrid(message2, hybridKeys);
  
  console.log('Both messages signed successfully.');
  
  // Extract public key info
  const publicKeyInfo = trueHybrid.extractPublicKeyInfo(hybridKeys);
  
  // Test 1: Verify both signatures (should pass)
  console.log('\nTest 1: Verifying signatures with correct messages...');
  
  const isValid1 = await trueHybrid.verifyHybridSignature(message1, sig1, publicKeyInfo);
  const isValid2 = await trueHybrid.verifyHybridSignature(message2, sig2, publicKeyInfo);
  
  console.log(`Signature 1 valid with message 1: ${isValid1 ? '✅ YES' : '❌ NO'}`);
  console.log(`Signature 2 valid with message 2: ${isValid2 ? '✅ YES' : '❌ NO'}`);
  
  // Test 2: Cross-verification (should fail)
  console.log('\nTest 2: Cross-verification with wrong messages...');
  
  const isCross1 = await trueHybrid.verifyHybridSignature(message2, sig1, publicKeyInfo);
  const isCross2 = await trueHybrid.verifyHybridSignature(message1, sig2, publicKeyInfo);
  
  console.log(`Signature 1 valid with message 2: ${isCross1 ? '❌ SECURITY ISSUE' : '✅ CORRECTLY INVALID'}`);
  console.log(`Signature 2 valid with message 1: ${isCross2 ? '❌ SECURITY ISSUE' : '✅ CORRECTLY INVALID'}`);
  
  // Test 3: Component substitution attack
  console.log('\nTest 3: Testing component substitution attack...');
  
  // Create mixed signature with components from different signatures
  const mixedSignature = {
    messageHash: sig1.messageHash,
    ecdsa: sig1.ecdsa,
    dilithium: sig2.dilithium, // From a different signature
    binding: sig1.binding,
    context: sig1.context
  };
  
  // Include all the new fields from the enhanced signature format
  if (sig1.ecdsaCommitment) {
    mixedSignature.ecdsaCommitment = sig1.ecdsaCommitment;
  }
  
  if (sig1.dilithiumMessage) {
    mixedSignature.dilithiumMessage = sig1.dilithiumMessage;
  }
  
  if (sig1.jointCommitment) {
    mixedSignature.jointCommitment = sig1.jointCommitment;
  }
  
  const isMixedValid = await trueHybrid.verifyHybridSignature(message1, mixedSignature, publicKeyInfo);
  console.log(`Mixed signature valid: ${isMixedValid ? '❌ SECURITY ISSUE STILL EXISTS' : '✅ SECURITY FIX WORKING'}`);
  
  // Overall result
  console.log('\n===== SECURITY TEST RESULT =====');
  console.log(`Normal signatures work: ${isValid1 && isValid2 ? '✅ YES' : '❌ NO'}`);
  console.log(`Cross-message verification rejected: ${!isCross1 && !isCross2 ? '✅ YES' : '❌ NO'}`);
  console.log(`Component substitution attack prevented: ${!isMixedValid ? '✅ YES' : '❌ NO'}`);
  
  const securityFixed = isValid1 && isValid2 && !isCross1 && !isCross2 && !isMixedValid;
  console.log(`\n${securityFixed ? '✅ SECURITY FIX SUCCESSFUL!' : '❌ SECURITY ISSUE STILL EXISTS'}`);
}

// Run the test
testSecurityFix().catch(error => {
  console.error('Error running security test:', error);
  process.exit(1);
});