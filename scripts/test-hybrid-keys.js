/**
 * Test script for hybrid key generation and signatures
 * Run with: node scripts/test-hybrid-keys.js
 */

const hybridCrypto = require('../lib/hybrid-keys');

async function main() {
  console.log('🔑 Hybrid Key Generation Demo');
  console.log('==============================\n');
  
  // Generate hybrid keys
  console.log('Generating hybrid keys...');
  const keys = hybridCrypto.generateHybridKeys();
  
  console.log('\n✅ Hybrid keys generated successfully!\n');
  
  // Display key information
  console.log('📝 Key Information:');
  console.log('------------------');
  console.log(`Ethereum Address: ${keys.address}`);
  console.log(`ECDSA Public Key: ${keys.ecdsa.publicKey.slice(0, 32)}...`);
  console.log(`Dilithium Public Key: ${keys.dilithium.publicKey.slice(0, 32)}...`);
  console.log(`Dilithium Parameter Set: ${keys.dilithium.parameterSet}`);
  console.log('');
  
  // Sign a test message
  const message = 'Hello, hybrid cryptography world!';
  console.log(`📝 Signing message: "${message}"`);
  
  const signature = await hybridCrypto.signWithHybrid(message, keys);
  
  console.log('\n✅ Message signed successfully!\n');
  
  // Display signature information
  console.log('📝 Signature Information:');
  console.log('----------------------');
  console.log(`ECDSA Signature: ${signature.ecdsa.slice(0, 32)}...`);
  console.log(`Dilithium Signature: ${signature.dilithium.slice(0, 32)}...`);
  console.log(`Binding Signature: ${signature.binding.slice(0, 32)}...`);
  console.log('');
  
  // Verify the signature
  console.log('🔍 Verifying signature...');
  
  const publicKeys = {
    address: keys.address,
    dilithium: {
      publicKey: keys.dilithium.publicKey
    }
  };
  
  const isValid = hybridCrypto.verifyHybridSignature(message, signature, publicKeys);
  
  console.log(`✅ Signature verification ${isValid ? 'succeeded' : 'failed'}!\n`);
  
  // Print complete key information (in a real app, you wouldn't do this)
  console.log('⚠️  PRIVATE KEY INFORMATION (for demonstration purposes only):');
  console.log('-------------------------------------------------------');
  console.log(`ECDSA Private Key: ${keys.ecdsa.privateKey}`);
  console.log(`Dilithium Private Key: ${keys.dilithium.privateKey.slice(0, 64)}...`);
  console.log('\n⚠️  Never share private keys in a production environment!');
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});