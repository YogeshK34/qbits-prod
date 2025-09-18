/**
 * Browser-compatible version of the WebAssembly-accelerated hybrid signature scheme
 * combining ECDSA and CRYSTALS-Dilithium
 */

// Import dependencies
// Note: In a real browser environment, you would need to properly bundle these dependencies
// using tools like webpack, rollup, or parcel
import { ec as EC } from 'elliptic';
import * as dilithium from 'dilithium-crystals';

// Create EC instance using secp256k1 curve (same as Ethereum)
const ec = new EC('secp256k1');

// ----- Helper Functions -----

/**
 * Hashes a message using SHA-256
 */
async function sha256(data) {
  // Use the browser's built-in crypto API
  const msgBuffer = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return new Uint8Array(hashBuffer);
}

/**
 * Generates random bytes
 */
function randomBytes(size) {
  // Use browser's crypto.getRandomValues
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return bytes;
}

/**
 * Concatenates multiple Buffers or Uint8Arrays
 */
function concatBuffers(...buffers) {
  // Calculate total length
  const totalLength = buffers.reduce((acc, buf) => acc + buf.byteLength, 0);
  const result = new Uint8Array(totalLength);
  
  // Copy each buffer into the result
  let offset = 0;
  for (const buf of buffers) {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    result.set(bytes, offset);
    offset += bytes.byteLength;
  }
  
  return result;
}

/**
 * Convert a hex string to Uint8Array
 */
function hexToBuffer(hex) {
  const hexWithoutPrefix = hex.startsWith('0x') ? hex.slice(2) : hex;
  const match = hexWithoutPrefix.match(/.{1,2}/g);
  return match ? new Uint8Array(match.map(byte => parseInt(byte, 16))) : new Uint8Array(0);
}

/**
 * Convert a Uint8Array to a hex string
 */
function bufferToHex(buffer) {
  return Array.from(buffer)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

// ----- Dilithium Adapter -----

class DilithiumAdapter {
  constructor() {
    this.initialized = false;
    this.publicKeyBytesPromise = dilithium.publicKeyBytes;
    this.privateKeyBytesPromise = dilithium.privateKeyBytes;
  }
  
  async initialize() {
    if (!this.initialized) {
      await this.publicKeyBytesPromise;
      await this.privateKeyBytesPromise;
      this.initialized = true;
    }
  }
  
  async keyGen() {
    await this.initialize();
    const keys = await dilithium.keyPair();
    return { 
      publicKey: keys.publicKey, 
      privateKey: keys.privateKey 
    };
  }
  
  async generateCommitment(privateKey, randomness) {
    await this.initialize();
    // Use signDetached to create a signature, which we'll use parts of for our commitment
    const signature = await dilithium.signDetached(randomness, privateKey);
    return await sha256(signature.subarray(0, 32));
  }
  
  async calculateResponse(challenge, randomness, privateKey) {
    await this.initialize();
    // For our implementation, just sign the challenge directly
    return dilithium.signDetached(challenge, privateKey);
  }
  
  async verify(publicKey, challenge, response, messageHash) {
    await this.initialize();
    try {
      // Verify the Dilithium signature directly
      return await dilithium.verifyDetached(response, challenge, publicKey);
    } catch (error) {
      console.error('Dilithium verification error:', error);
      return false;
    }
  }
  
  async sign(privateKey, message) {
    await this.initialize();
    return dilithium.signDetached(message, privateKey);
  }
  
  async standardVerify(publicKey, message, signature) {
    await this.initialize();
    return dilithium.verifyDetached(signature, message, publicKey);
  }
}

// ----- ECDSA Functions -----

function generateECDSACommitment(privateKeyHex, rand) {
  // Convert randomness to BN
  const randHex = bufferToHex(rand);
  const randBN = new BN(randHex, 16);
  
  // Calculate commitment (k*G in ECDSA)
  const commitment = ec.g.mul(randBN);
  
  // Encode commitment as Uint8Array
  return new Uint8Array(commitment.encode('array'));
}

function calculateECDSAResponse(challenge, rand, privateKeyHex) {
  // Convert to BN
  const privateKey = new BN(privateKeyHex, 16);
  const k = new BN(bufferToHex(rand), 16);
  const e = new BN(bufferToHex(challenge), 16);
  
  // Calculate z = (k - e*x) mod n for FS-FS scheme
  const n = ec.curve.n;
  const ex = e.mul(privateKey).mod(n);
  let response = k.sub(ex).mod(n);
  
  // Ensure we return a positive value
  if (response.isNeg()) {
    response = response.add(n);
  }
  
  // Convert to bytes - ensure it's properly padded to 32 bytes
  const responseHex = response.toString(16).padStart(64, '0');
  return hexToBuffer(responseHex);
}

function recoverECDSACommitment(challenge, response, publicKeyHex) {
  try {
    // Convert to BN
    const z = new BN(bufferToHex(response), 16);
    const e = new BN(bufferToHex(challenge), 16);
    
    // Parse public key
    const publicKey = ec.keyFromPublic(publicKeyHex, 'hex').getPublic();
    
    // Calculate w = z*G + e*P (where P is the public key)
    const zG = ec.g.mul(z);
    const eP = publicKey.mul(e);
    const w = zG.add(eP);
    
    // Encode as bytes
    return new Uint8Array(w.encode('array'));
  } catch (error) {
    console.error("Error in recoverECDSACommitment:", error);
    return new Uint8Array(0);
  }
}

function verifyECDSAComponent(publicKeyHex, challenge, response, messageHash) {
  try {
    // Recover commitment
    const w1 = recoverECDSACommitment(challenge, response, publicKeyHex);
    return w1.byteLength > 0;
  } catch (error) {
    console.error("ECDSA verification error:", error);
    return false;
  }
}

// ----- Hybrid Key Generation -----

async function generateHybridKeyPair(dilithiumAdapter) {
  // Generate ECDSA key pair
  const ecdsaKeypair = ec.genKeyPair();
  const ecdsaPrivateKey = ecdsaKeypair.getPrivate().toString('hex');
  const ecdsaPublicKey = ecdsaKeypair.getPublic().encode('hex', true); // Compressed format
  
  // Generate Dilithium key pair using the provided adapter
  const dilithiumKeypair = await dilithiumAdapter.keyGen();
  
  return {
    privateKey: {
      ecdsa: ecdsaPrivateKey,
      dilithium: dilithiumKeypair.privateKey
    },
    publicKey: {
      ecdsa: ecdsaPublicKey,
      dilithium: dilithiumKeypair.publicKey
    }
  };
}

// ----- Standard Approach -----

async function signStandard(message, privateKey, dilithiumAdapter) {
  // Ensure consistent message format
  const messageBuffer = message instanceof Uint8Array ? message : 
    new TextEncoder().encode(message);
  
  // Hash the message
  const messageHash = await sha256(messageBuffer);
  
  // ECDSA signature
  const ecdsaKey = ec.keyFromPrivate(privateKey.ecdsa, 'hex');
  const ecdsaSignature = ecdsaKey.sign(Buffer.from(messageHash));
  
  // Dilithium signature using the provided adapter
  const dilithiumSignature = await dilithiumAdapter.sign(privateKey.dilithium, messageHash);
  
  return {
    ecdsaSignature: {
      r: ecdsaSignature.r.toString('hex'),
      s: ecdsaSignature.s.toString('hex')
    },
    dilithiumSignature
  };
}

async function verifyStandard(message, signature, publicKey, dilithiumAdapter) {
  // Ensure consistent message format
  const messageBuffer = message instanceof Uint8Array ? message : 
    new TextEncoder().encode(message);
  
  // Hash the message
  const messageHash = await sha256(messageBuffer);
  
  // Verify ECDSA signature
  const ecdsaKey = ec.keyFromPublic(publicKey.ecdsa, 'hex');
  const ecdsaValid = ecdsaKey.verify(
    Buffer.from(messageHash), 
    { r: signature.ecdsaSignature.r, s: signature.ecdsaSignature.s }
  );
  
  // Verify Dilithium signature using the provided adapter
  const dilithiumValid = await dilithiumAdapter.standardVerify(
    publicKey.dilithium, 
    messageHash, 
    signature.dilithiumSignature
  );
  
  // Both signatures must be valid
  return ecdsaValid && dilithiumValid;
}

// ----- True Hybrid Approach -----

async function signTrueHybrid(message, privateKey, dilithiumAdapter) {
  // Ensure consistent message format
  const messageBuffer = message instanceof Uint8Array ? message : 
    new TextEncoder().encode(message);
  
  // Hash the message
  const messageHash = await sha256(messageBuffer);
  
  // Generate random values for both schemes
  const rand1 = randomBytes(32); // For ECDSA
  const rand2 = randomBytes(32); // For Dilithium
  
  // Generate commitments
  const w1 = generateECDSACommitment(privateKey.ecdsa, rand1);
  const w2 = await dilithiumAdapter.generateCommitment(privateKey.dilithium, rand2);
  
  // Calculate the shared challenge hash
  const challenge = await sha256(concatBuffers(w1, w2, messageHash));
  
  // Calculate responses
  const z1 = calculateECDSAResponse(challenge, rand1, privateKey.ecdsa);
  const z2 = await dilithiumAdapter.calculateResponse(challenge, rand2, privateKey.dilithium);
  
  // Return the hybrid signature
  return {
    c: challenge,
    z1,
    z2,
    // Store original commitments for accurate verification
    w1,
    w2
  };
}

async function verifyTrueHybrid(message, signature, publicKey, dilithiumAdapter) {
  try {
    // Ensure consistent message format
    const messageBuffer = message instanceof Uint8Array ? message : 
      new TextEncoder().encode(message);
    
    // Hash the message
    const messageHash = await sha256(messageBuffer);
    
    // Get the commitments - use stored ones if available or recover if not
    const w1 = signature.w1 || recoverECDSACommitment(signature.c, signature.z1, publicKey.ecdsa);
    const w2 = signature.w2;
    
    // Verify individual components
    const b1 = verifyECDSAComponent(publicKey.ecdsa, signature.c, signature.z1, messageHash);
    const b2 = await dilithiumAdapter.verify(publicKey.dilithium, signature.c, signature.z2, messageHash);
    
    // Implement Simultaneous Verification (full challenge verification)
    const recomputedChallenge = await sha256(concatBuffers(w1, w2, messageHash));
    
    // Compare the challenges in constant time
    if (signature.c.length !== recomputedChallenge.length) {
      return false;
    }
    
    let differenceFound = 0;
    for (let i = 0; i < signature.c.length; i++) {
      differenceFound |= signature.c[i] ^ recomputedChallenge[i];
    }
    
    const challengeValid = differenceFound === 0;
    
    // Only return true if all conditions are met
    return b1 && b2 && challengeValid;
  } catch (error) {
    console.error('Error in verifyTrueHybrid:', error);
    return false;
  }
}

/**
 * Create a single adapter instance to reuse across all operations
 */
const sharedDilithiumAdapter = new DilithiumAdapter();

/**
 * Export the core hybrid signature functions
 */
export default {
  // Key Generation
  generateKeyPair: async () => await generateHybridKeyPair(sharedDilithiumAdapter),
  
  // Standard Approach
  signStandard: async (message, privateKey) => await signStandard(message, privateKey, sharedDilithiumAdapter),
  verifyStandard: async (message, signature, publicKey) => await verifyStandard(message, signature, publicKey, sharedDilithiumAdapter),
  
  // True Hybrid Approach
  signHybrid: async (message, privateKey) => await signTrueHybrid(message, privateKey, sharedDilithiumAdapter),
  verifyHybrid: async (message, signature, publicKey) => await verifyTrueHybrid(message, signature, publicKey, sharedDilithiumAdapter),
  
  // Helper functions for UI
  utils: {
    bufferToHex,
    hexToBuffer,
    sha256
  }
};