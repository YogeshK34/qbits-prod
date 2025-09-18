/**
 * Simple test to explore the dilithium-crystals API
 */

const dilithium = require('dilithium-crystals');

async function testDilithiumAPI() {
  console.log('Dilithium API Test');
  console.log('------------------');
  
  console.log('Available methods:');
  console.log(Object.keys(dilithium));
  
  // Try to initialize if there's an init function
  if (typeof dilithium.init === 'function') {
    console.log('\nInitializing dilithium...');
    await dilithium.init();
    console.log('Initialization complete');
  } else {
    console.log('\nNo init function found');
  }
  
  // Check for key generation
  if (typeof dilithium.generateKeyPair === 'function') {
    console.log('\nGenerating key pair...');
    const keyPair = dilithium.generateKeyPair();
    console.log('Key pair generated:');
    console.log('- Public key size:', keyPair.publicKey?.length || 'unknown');
    console.log('- Private key size:', keyPair.privateKey?.length || 'unknown');
  } else if (typeof dilithium.keyGen === 'function') {
    console.log('\nGenerating key pair using keyGen...');
    const keyPair = dilithium.keyGen();
    console.log('Key pair generated:');
    console.log('- Public key size:', keyPair.publicKey?.length || 'unknown');
    console.log('- Private key size:', keyPair.privateKey?.length || 'unknown');
  } else {
    console.log('\nNo key generation function found');
    // Try other possible names
    const possibleFunctions = [
      'generate', 'createKeyPair', 'genKeys', 'keygen', 'keypair',
      'createKeys', 'makeKeyPair'
    ];
    
    for (const funcName of possibleFunctions) {
      if (typeof dilithium[funcName] === 'function') {
        console.log(`Found possible key generation function: ${funcName}`);
      }
    }
  }
  
  console.log('\nDetailed API exploration:');
  for (const key of Object.keys(dilithium)) {
    const value = dilithium[key];
    const type = typeof value;
    console.log(`- ${key}: ${type}`);
    
    if (type === 'function') {
      try {
        console.log(`  Function signature: ${value.toString().split('{')[0]}`);
      } catch (e) {
        console.log(`  Function details not available`);
      }
    }
  }
}

testDilithiumAPI().catch(console.error);