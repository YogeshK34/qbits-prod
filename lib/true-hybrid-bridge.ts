/**
 * Bridge module to import and use the True Hybrid implementation
 * from hybrid-signature-wasm-final.js
 */

// Import the hybrid signature implementation
import trueHybrid from './hybrid-signature-wasm-final';

// Define TypeScript types for the imported module
interface TrueHybridModule {
  generateKeyPair: () => Promise<{
    privateKey: {
      ecdsa: string;
      dilithium: Uint8Array;
    };
    publicKey: {
      ecdsa: string;
      dilithium: Uint8Array;
    };
  }>;
  
  signHybrid: (
    message: Buffer | string, 
    privateKey: { ecdsa: string; dilithium: Uint8Array }
  ) => Promise<{
    c: Buffer;
    z1: Buffer;
    z2: Uint8Array;
    w1: Buffer;
    w2: Uint8Array;
  }>;
  
  verifyHybrid: (
    message: Buffer | string,
    signature: {
      c: Buffer;
      z1: Buffer;
      z2: Uint8Array;
      w1: Buffer;
      w2: Uint8Array;
    },
    publicKey: { ecdsa: string; dilithium: Uint8Array }
  ) => Promise<boolean>;
  
  signStandard: (
    message: Buffer | string,
    privateKey: { ecdsa: string; dilithium: Uint8Array }
  ) => Promise<{
    ecdsaSignature: { r: string; s: string };
    dilithiumSignature: Uint8Array;
  }>;
  
  verifyStandard: (
    message: Buffer | string,
    signature: {
      ecdsaSignature: { r: string; s: string };
      dilithiumSignature: Uint8Array;
    },
    publicKey: { ecdsa: string; dilithium: Uint8Array }
  ) => Promise<boolean>;
}

// Typed reference to the imported module
const trueHybridImpl = trueHybrid as unknown as TrueHybridModule;

// Cache for keys
let hybridKeyPair: Awaited<ReturnType<typeof trueHybridImpl.generateKeyPair>> | null = null;

/**
 * Get or generate a hybrid key pair
 */
export async function getHybridKeyPair() {
  if (!hybridKeyPair) {
    try {
      hybridKeyPair = await trueHybridImpl.generateKeyPair();
      console.log('True hybrid key pair generated successfully');
    } catch (error) {
      console.error('Error generating hybrid key pair:', error);
      throw new Error('Failed to generate hybrid key pair');
    }
  }
  return hybridKeyPair;
}

/**
 * Sign a message using the true hybrid signature scheme
 */
export async function signWithTrueHybrid(message: string) {
  try {
    const start = performance.now();
    const keyPair = await getHybridKeyPair();
    
    // Convert message to Buffer if needed
    const messageBuffer = typeof message === 'string' ? Buffer.from(message) : message;
    
    // Sign with the true hybrid implementation
    const signature = await trueHybridImpl.signHybrid(messageBuffer, keyPair.privateKey);
    
    // Calculate total size in bytes
    const signatureSize = 
      signature.c.length + 
      signature.z1.length + 
      signature.z2.length;
    
    const time = performance.now() - start;
    
    return {
      signature: JSON.stringify(signature),
      signatureSize,
      publicKey: JSON.stringify(keyPair.publicKey),
      algorithm: "true-hybrid",
      time,
    };
  } catch (error) {
    console.error('Error signing with true hybrid:', error);
    throw new Error('Failed to sign with true hybrid implementation');
  }
}

/**
 * Verify a message using the true hybrid signature scheme
 */
export async function verifyWithTrueHybrid(message: string, signatureStr: string, publicKeyStr: string) {
  try {
    // Parse the signature and public key
    const signature = JSON.parse(signatureStr);
    const publicKey = JSON.parse(publicKeyStr);
    
    // Convert JSON data to Buffer/Uint8Array as needed
    const fixedSignature = {
      c: Buffer.from(signature.c.data),
      z1: Buffer.from(signature.z1.data),
      z2: new Uint8Array(signature.z2.data),
      w1: Buffer.from(signature.w1.data),
      w2: new Uint8Array(signature.w2.data)
    };
    
    const fixedPublicKey = {
      ecdsa: publicKey.ecdsa,
      dilithium: new Uint8Array(publicKey.dilithium.data)
    };
    
    // Convert message to Buffer
    const messageBuffer = Buffer.from(message);
    
    // Verify the signature
    return await trueHybridImpl.verifyHybrid(messageBuffer, fixedSignature, fixedPublicKey);
  } catch (error) {
    console.error('Error verifying with true hybrid:', error);
    return false;
  }
}

/**
 * Sign a message using the standard concatenation approach (not true hybrid)
 */
export async function signWithStandardHybrid(message: string) {
  try {
    const start = performance.now();
    const keyPair = await getHybridKeyPair();
    
    // Convert message to Buffer if needed
    const messageBuffer = typeof message === 'string' ? Buffer.from(message) : message;
    
    // Sign with the standard concatenation implementation
    const signature = await trueHybridImpl.signStandard(messageBuffer, keyPair.privateKey);
    
    // Calculate total size in bytes (r and s are hex strings)
    const signatureSize = 
      (signature.ecdsaSignature.r.length / 2) + 
      (signature.ecdsaSignature.s.length / 2) + 
      signature.dilithiumSignature.length;
    
    const time = performance.now() - start;
    
    return {
      signature: JSON.stringify(signature),
      signatureSize,
      publicKey: JSON.stringify(keyPair.publicKey),
      algorithm: "standard-hybrid",
      time,
    };
  } catch (error) {
    console.error('Error signing with standard hybrid:', error);
    throw new Error('Failed to sign with standard hybrid implementation');
  }
}

/**
 * Verify a message using the standard concatenation approach
 */
export async function verifyWithStandardHybrid(message: string, signatureStr: string, publicKeyStr: string) {
  try {
    // Parse the signature and public key
    const signature = JSON.parse(signatureStr);
    const publicKey = JSON.parse(publicKeyStr);
    
    // Convert JSON data to proper format
    const fixedSignature = {
      ecdsaSignature: signature.ecdsaSignature,
      dilithiumSignature: new Uint8Array(signature.dilithiumSignature.data)
    };
    
    const fixedPublicKey = {
      ecdsa: publicKey.ecdsa,
      dilithium: new Uint8Array(publicKey.dilithium.data)
    };
    
    // Convert message to Buffer
    const messageBuffer = Buffer.from(message);
    
    // Verify the signature
    return await trueHybridImpl.verifyStandard(messageBuffer, fixedSignature, fixedPublicKey);
  } catch (error) {
    console.error('Error verifying with standard hybrid:', error);
    return false;
  }
}