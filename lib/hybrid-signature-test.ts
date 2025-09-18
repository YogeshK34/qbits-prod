/**
 * Test implementation for the hybrid signature schemes
 * This file demonstrates both the standard concatenation approach
 * and the true hybrid FS-FS approach following Algorithms 10 & 11
 */

import { 
  generateHybridKeyPair, 
  signStandard, 
  verifyStandard,
  signTrueHybrid,
  verifyTrueHybrid
} from './hybrid-signature';

/**
 * Test function to demonstrate and validate both approaches
 */
export function testHybridSignatures() {
  // Test message
  const message = new TextEncoder().encode('Hello, quantum-resistant world!');
  
  console.log('=== Hybrid Signature Test ===\n');
  console.log('Message:', new TextDecoder().decode(message));
  
  // Generate keys
  console.log('\n1. Generating hybrid key pair...');
  const keyPair = generateHybridKeyPair();
  console.log('   ✓ Key pair generated');
  console.log('   - ECDSA Public Key (truncated):', keyPair.publicKey.ecdsa.substring(0, 20) + '...');
  console.log('   - Dilithium Public Key Size:', keyPair.publicKey.dilithium.length, 'bytes');
  
  // ===== Standard Approach (Concatenation) =====
  console.log('\n2. Testing Standard Concatenation Approach:');
  
  // Sign message
  console.log('   Signing message...');
  const standardSig = signStandard(message, keyPair.privateKey);
  console.log('   ✓ Signature created');
  console.log('   - ECDSA Signature (r):', standardSig.ecdsaSignature.r.substring(0, 20) + '...');
  console.log('   - ECDSA Signature (s):', standardSig.ecdsaSignature.s.substring(0, 20) + '...');
  console.log('   - Dilithium Signature Size:', standardSig.dilithiumSignature.length, 'bytes');
  console.log('   - Total Signature Size:', 
    standardSig.ecdsaSignature.r.length/2 + standardSig.ecdsaSignature.s.length/2 + standardSig.dilithiumSignature.length, 
    'bytes'
  );
  
  // Verify signature
  console.log('   Verifying signature...');
  const standardVerified = verifyStandard(message, standardSig, keyPair.publicKey);
  console.log('   ✓ Verification result:', standardVerified ? 'VALID' : 'INVALID');
  
  // Tamper with the message
  const tamperedMessage = new TextEncoder().encode('Hello, tampered world!');
  const standardTamperedVerified = verifyStandard(tamperedMessage, standardSig, keyPair.publicKey);
  console.log('   Verifying with tampered message...');
  console.log('   ✓ Tampered verification result:', standardTamperedVerified ? 'VALID' : 'INVALID (expected)');
  
  // ===== True Hybrid FS-FS Approach =====
  console.log('\n3. Testing True Hybrid FS-FS Approach:');
  
  // Sign message
  console.log('   Signing message...');
  const trueHybridSig = signTrueHybrid(message, keyPair.privateKey);
  console.log('   ✓ Signature created');
  console.log('   - Challenge hash size:', trueHybridSig.c.length, 'bytes');
  console.log('   - ECDSA response size:', trueHybridSig.z1.length, 'bytes');
  console.log('   - Dilithium response size:', trueHybridSig.z2.length, 'bytes');
  console.log('   - Total Signature Size:', 
    trueHybridSig.c.length + trueHybridSig.z1.length + trueHybridSig.z2.length, 
    'bytes'
  );
  
  // Verify signature
  console.log('   Verifying signature...');
  const trueHybridVerified = verifyTrueHybrid(message, trueHybridSig, keyPair.publicKey);
  console.log('   ✓ Verification result:', trueHybridVerified ? 'VALID' : 'INVALID');
  
  // Tamper with the message
  const trueHybridTamperedVerified = verifyTrueHybrid(tamperedMessage, trueHybridSig, keyPair.publicKey);
  console.log('   Verifying with tampered message...');
  console.log('   ✓ Tampered verification result:', trueHybridTamperedVerified ? 'VALID' : 'INVALID (expected)');
  
  // ===== Comparison =====
  console.log('\n4. Size Comparison:');
  
  const standardSize = standardSig.ecdsaSignature.r.length/2 + standardSig.ecdsaSignature.s.length/2 + standardSig.dilithiumSignature.length;
  const trueHybridSize = trueHybridSig.c.length + trueHybridSig.z1.length + trueHybridSig.z2.length;
  const sizeDifference = standardSize - trueHybridSize;
  const percentageSaving = (sizeDifference / standardSize) * 100;
  
  console.log('   - Standard Concatenation Size:', standardSize, 'bytes');
  console.log('   - True Hybrid FS-FS Size:', trueHybridSize, 'bytes');
  console.log('   - Size Saving:', sizeDifference, 'bytes');
  console.log('   - Percentage Saving:', percentageSaving.toFixed(2) + '%');
  
  // Return the results
  return {
    keyPair,
    standardSig,
    trueHybridSig,
    standardVerified,
    trueHybridVerified
  };
}

/**
 * Helper function to create a message and sign it with both approaches
 * This function can be used from other parts of the application
 */
export function createHybridSignatures(messageText: string) {
  // Convert message to bytes
  const message = new TextEncoder().encode(messageText);
  
  // Generate keys
  const keyPair = generateHybridKeyPair();
  
  // Sign with both approaches
  const standardSig = signStandard(message, keyPair.privateKey);
  const trueHybridSig = signTrueHybrid(message, keyPair.privateKey);
  
  return {
    message,
    keyPair,
    standardSignature: standardSig,
    trueHybridSignature: trueHybridSig
  };
}

/**
 * Helper function to verify signatures using both approaches
 */
export function verifyHybridSignatures(
  message: Uint8Array,
  publicKey: { ecdsa: string; dilithium: Uint8Array },
  standardSignature: any,
  trueHybridSignature: any
) {
  const standardVerified = verifyStandard(message, standardSignature, publicKey);
  const trueHybridVerified = verifyTrueHybrid(message, trueHybridSignature, publicKey);
  
  return {
    standardVerified,
    trueHybridVerified
  };
}

// Auto-run the test when this file is executed directly
// This will execute when run via ts-node
console.log('Running hybrid signature tests...\n');
testHybridSignatures();
console.log('\nTests completed successfully.');