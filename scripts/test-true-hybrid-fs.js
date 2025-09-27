/**
 * Test script for the true hybrid (FS-FS) signature implementation
 * Demonstrates key generation, signing, verification, and zkSNARK proof generation
 */
const fs = require('fs');
const path = require('path');
const ethers = require('ethers');
const trueHybrid = require('../lib/true-hybrid-bridge');
const zkSnark = require('../lib/zk-snark-dilithium');
const dilithium = require('../lib/dilithium-wasm');

// Initialize WebAssembly module
async function initializeWasm() {
  console.log('Initializing WebAssembly modules...');
  try {
    await dilithium.initializeWasmModule();
    console.log('✅ Dilithium WebAssembly module initialized successfully');
    
    await zkSnark.initializeZkSnarkComponents();
    console.log('✅ zkSNARK components initialized successfully');
    
    return true;
  } catch (error) {
    console.error('Failed to initialize WebAssembly:', error);
    return false;
  }
}

// Generate hybrid keys
async function generateAndShowKeys() {
  console.log('\n📝 Generating true hybrid (FS-FS) keys...');
  
  // Generate keys with the true hybrid binding
  const hybridKeys = await trueHybrid.generateHybridKeys({
    dilithiumParams: dilithium.PARAMETER_SETS.DILITHIUM3
  });
  
  console.log(`\n✅ Generated hybrid keys for address: ${hybridKeys.address}`);
  console.log('🔑 ECDSA Public Key:', hybridKeys.ecdsa.publicKey);
  console.log(`🔑 Dilithium Public Key: ${hybridKeys.dilithium.publicKey.slice(0, 32)}... (${hybridKeys.dilithium.publicKey.length} bytes)`);
  console.log('🔗 Binding Factor:', hybridKeys.bindingFactor);
  
  return hybridKeys;
}

// Sign a message with hybrid keys
async function signMessage(hybridKeys, message) {
  console.log(`\n📝 Signing message: "${message}"`);
  
  // Start timer
  const startTime = Date.now();
  
  // Create hybrid signature with FS-FS binding
  const signature = await trueHybrid.signWithHybrid(message, hybridKeys);
  
  // End timer
  const endTime = Date.now();
  
  console.log(`\n✅ Created hybrid signature in ${endTime - startTime}ms`);
  console.log('🔏 ECDSA Signature:', signature.ecdsa);
  console.log(`🔏 Dilithium Signature: ${signature.dilithium.slice(0, 32)}... (${signature.dilithium.length} bytes)`);
  console.log(`🔗 Binding Signature: ${signature.binding.slice(0, 32)}... (${signature.binding.length} bytes)`);
  
  return signature;
}

// Verify a hybrid signature
async function verifySignature(message, signature, publicKeys) {
  console.log('\n🔍 Verifying hybrid signature...');
  
  // Start timer
  const startTime = Date.now();
  
  // Verify the hybrid signature
  const isValid = await trueHybrid.verifyHybridSignature(
    message, 
    signature, 
    publicKeys
  );
  
  // End timer
  const endTime = Date.now();
  
  console.log(`\n✅ Signature verification result: ${isValid ? 'VALID ✅' : 'INVALID ❌'}`);
  console.log(`⏱️ Verification completed in ${endTime - startTime}ms`);
  
  return isValid;
}

// Generate zkSNARK proof for Dilithium verification
async function generateProof(message, signature, publicKeys) {
  console.log('\n🧮 Generating zkSNARK proof for Dilithium signature...');
  
  // Start timer
  const startTime = Date.now();
  
  // Generate the zkSNARK proof
  const proof = await zkSnark.generateDilithiumProof(
    message,
    signature.dilithium,
    publicKeys.dilithium.publicKey,
    { parameterSet: publicKeys.dilithium.parameterSet }
  );
  
  // End timer
  const endTime = Date.now();
  
  console.log(`\n✅ Generated zkSNARK proof in ${endTime - startTime}ms`);
  console.log(`📊 Proof size: ${JSON.stringify(proof).length} bytes`);
  console.log('📄 Public inputs:', proof.publicInputs);
  
  // Format for Ethereum
  const ethProof = zkSnark.formatProofForEthereum(proof);
  console.log('\n📝 Ethereum-compatible proof format created');
  
  return { proof, ethProof };
}

// Generate recursive proof for the entire hybrid signature
async function generateRecursiveProof(message, signature, publicKeys) {
  console.log('\n🧩 Generating recursive proof for hybrid signature verification...');
  
  // Generate individual proofs
  const dilithiumProof = await zkSnark.generateDilithiumProof(
    message,
    signature.dilithium,
    publicKeys.dilithium.publicKey
  );
  
  const bindingProof = await zkSnark.generateDilithiumProof(
    signature.boundMessage || ethers.utils.id('binding-context'),
    signature.binding,
    publicKeys.dilithium.publicKey
  );
  
  // Generate a recursive proof that combines both
  const recursiveProof = await zkSnark.generateRecursiveProof(
    [dilithiumProof, bindingProof],
    { 
      context: signature.context,
      ecdsaSignature: signature.ecdsa
    }
  );
  
  console.log('\n✅ Generated recursive zkSNARK proof');
  console.log('📊 Recursive proof combines multiple verifications into a single proof');
  console.log('📄 Aggregate hash:', recursiveProof.publicInputs.aggregateHash);
  
  return recursiveProof;
}

// Save demo results to a file
function saveResults(results) {
  const resultsDir = path.join(__dirname, '../results');
  
  // Create results directory if it doesn't exist
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir);
  }
  
  const filename = path.join(resultsDir, `true-hybrid-demo-${Date.now()}.json`);
  
  // Remove private keys before saving
  const safeResults = { ...results };
  if (safeResults.keys) {
    delete safeResults.keys.ecdsa.privateKey;
    delete safeResults.keys.dilithium.privateKey;
  }
  
  fs.writeFileSync(filename, JSON.stringify(safeResults, null, 2));
  console.log(`\n💾 Results saved to ${filename}`);
}

// Main function
async function main() {
  console.log('🚀 Starting True Hybrid (FS-FS) Signature Demo');
  console.log('===============================================');
  
  // Initialize WebAssembly
  const initialized = await initializeWasm();
  if (!initialized) {
    console.error('Failed to initialize. Exiting.');
    process.exit(1);
  }
  
  // Generate hybrid keys
  const hybridKeys = await generateAndShowKeys();
  
  // Extract public key info (what would be shared)
  const publicKeyInfo = trueHybrid.extractPublicKeyInfo(hybridKeys);
  
  // Sign a test message
  const testMessage = "Transfer 1.5 ETH to 0x742d35Cc6634C0532925a3b844Bc454e4438f44e";
  const signature = await signMessage(hybridKeys, testMessage);
  
  // Verify the signature
  const isValid = await verifySignature(testMessage, signature, publicKeyInfo);
  
  // Generate zkSNARK proof
  const zkProof = await generateProof(testMessage, signature, publicKeyInfo);
  
  // Generate recursive proof
  const recursiveProof = await generateRecursiveProof(testMessage, signature, publicKeyInfo);
  
  // Save results
  const results = {
    timestamp: new Date().toISOString(),
    message: testMessage,
    keys: publicKeyInfo,
    signature,
    verificationResult: isValid,
    zkProof: zkProof.proof,
    recursiveProof
  };
  
  saveResults(results);
  
  console.log('\n🎉 Demo completed successfully!');
  console.log('This implementation demonstrates a true hybrid (FS-FS) signature scheme');
  console.log('combining ECDSA and CRYSTALS-Dilithium with mathematical binding for security.');
}

// Run the demo
main().catch(error => {
  console.error('Error in demo:', error);
  process.exit(1);
});