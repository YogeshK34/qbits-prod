/**
 * Script to verify a hybrid signature from a previously executed transaction
 * Usage: node verify-hybrid-signature.js
 */

const fs = require('fs');
const path = require('path');
const trueHybrid = require('../lib/hybrid-signature-wasm-final');

async function main() {
  try {
    // Load the signature data from the file
    const signatureDataPath = path.join(__dirname, 'hybrid-signature-data.json');
    
    if (!fs.existsSync(signatureDataPath)) {
      console.error(`Signature data file not found: ${signatureDataPath}`);
      console.error('Please run test-hybrid-transaction.js first');
      process.exit(1);
    }
    
    const signatureData = JSON.parse(fs.readFileSync(signatureDataPath, 'utf8'));
    const { txHash, signature, publicKey } = signatureData;
    
    console.log('Loaded hybrid signature data:');
    console.log(`- Transaction hash: ${txHash}`);
    console.log(`- ECDSA public key (truncated): ${publicKey.ecdsa.substring(0, 20)}...`);
    console.log(`- Dilithium public key size: ${publicKey.dilithium.data ? publicKey.dilithium.data.length : publicKey.dilithium.length} bytes`);
    
    // Convert the transaction hash to a Buffer
    const messageBuffer = Buffer.from(txHash.substring(2), 'hex');
    
    // Ensure signature has proper format
    const fixedSignature = {
      c: signature.c.data ? Buffer.from(signature.c.data) : signature.c,
      z1: signature.z1.data ? Buffer.from(signature.z1.data) : signature.z1,
      z2: signature.z2.data ? new Uint8Array(signature.z2.data) : signature.z2,
      w1: signature.w1.data ? Buffer.from(signature.w1.data) : signature.w1,
      w2: signature.w2.data ? new Uint8Array(signature.w2.data) : signature.w2,
    };

    // Ensure public key has proper format
    const fixedPublicKey = {
      ecdsa: publicKey.ecdsa,
      dilithium: publicKey.dilithium.data 
        ? new Uint8Array(publicKey.dilithium.data) 
        : publicKey.dilithium,
    };
    
    console.log('\nVerifying hybrid signature...');
    
    // Verify the signature
    const isValid = await trueHybrid.verifyHybrid(messageBuffer, fixedSignature, fixedPublicKey);
    
    if (isValid) {
      console.log('\n✅ Hybrid signature is VALID!');
      console.log('The transaction was signed with a verified hybrid signature');
    } else {
      console.log('\n❌ Hybrid signature is INVALID!');
      console.log('The signature verification failed');
    }
    
    return isValid;
  } catch (error) {
    console.error('Error verifying hybrid signature:', error);
    process.exit(1);
  }
}

main()
  .then((result) => process.exit(result ? 0 : 1))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });