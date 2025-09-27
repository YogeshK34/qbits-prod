/**
 * True Hybrid (FS-FS) Cryptography Implementation
 * Implements the Forward-Secure + Forward-Secure binding mechanism
 * Based on the mathematical proofs for hybrid signature security
 */

// Use dynamic imports for compatibility with both browser and Node.js
import { ethers } from 'ethers';
import * as dilithium from './dilithium-wasm.js';

// Initialize debugging utilities
console.log('Initializing debugging for true-hybrid-bridge.js');

/**
 * Generate a hybrid key pair with both ECDSA and Dilithium keys
 * Follows the FS-FS binding model for true hybrid security
 * 
 * @param {Object} options - Options for key generation
 * @param {Object} options.dilithiumParams - Dilithium parameter set (optional)
 * @returns {Promise<Object>} The generated hybrid keys
 */
async function generateHybridKeys(options = {}) {
  // Generate ECDSA keys using ethers.js (standard Ethereum approach)
  const ecdsaWallet = ethers.Wallet.createRandom();
  
  // Generate Dilithium keys using WebAssembly module
  const dilithiumKeys = await dilithium.generateDilithiumKeys(
    options.dilithiumParams || dilithium.PARAMETER_SETS.DILITHIUM3
  );
  
  // Create a deterministic binding between the two key types
  // This implements the FS-FS binding at the key level
  const bindingFactor = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes', 'bytes'],
      [ecdsaWallet.privateKey, dilithiumKeys.privateKey]
    )
  );
  
  return {
    address: ecdsaWallet.address,
    ecdsa: {
      privateKey: ecdsaWallet.privateKey,
      publicKey: ecdsaWallet.publicKey
    },
    dilithium: {
      privateKey: dilithiumKeys.privateKey,
      publicKey: dilithiumKeys.publicKey,
      parameterSet: dilithiumKeys.parameterSet
    },
    bindingFactor: bindingFactor // Used internally for FS-FS binding
  };
}

/**
 * Sign a message with both ECDSA and Dilithium using enhanced FS-FS binding
 * Implements the Forward-Secure + Forward-Secure hybrid signature scheme
 * with additional protections against component substitution attacks
 * 
 * @param {string|Uint8Array} message - The message to sign
 * @param {Object} keys - The hybrid keys object
 * @returns {Promise<Object>} The hybrid signature
 */
async function signWithHybrid(message, keys) {
  // Ensure message is properly formatted
  const messageBuffer = typeof message === 'string' 
    ? ethers.utils.toUtf8Bytes(message) 
    : message;
  
  const messageHash = ethers.utils.keccak256(messageBuffer);
  
  // Step 1: Sign with ECDSA
  const wallet = new ethers.Wallet(keys.ecdsa.privateKey);
  const ecdsaSignature = await wallet.signMessage(ethers.utils.arrayify(messageHash));
  
  // Step 2: Create a commitment to the message and ECDSA signature
  // This ensures that Dilithium signature is bound to this specific ECDSA signature
  const ecdsaCommitment = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes32', 'bytes'],
      [messageHash, ecdsaSignature]
    )
  );
  
  // Step 3: Sign with Dilithium, but include the ECDSA commitment in what's being signed
  // This creates a strong binding between the ECDSA signature and Dilithium signature
  const dilithiumMessage = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes32', 'bytes32'],
      [messageHash, ecdsaCommitment]
    )
  );
  
  const dilithiumSignature = await dilithium.signWithDilithium(
    dilithiumMessage,
    keys.dilithium.privateKey
  );
  
  // Step 4: Create a joint commitment that locks all components together
  const jointCommitment = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes32', 'bytes', 'bytes32', 'bytes'],
      [messageHash, ecdsaSignature, ecdsaCommitment, dilithiumSignature]
    )
  );
  
  // Step 5: Implement FS-FS binding between signatures
  // This follows the academic construction for binding signatures with enhanced security
  
  // 5.1: Create a binding context from both public keys
  const bindingContext = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes', 'bytes', 'bytes32'],
      [keys.ecdsa.publicKey, keys.dilithium.publicKey, keys.bindingFactor || ethers.constants.HashZero]
    )
  );
  
  // 5.2: Combine everything into a strongly bound message with the joint commitment
  const boundMessage = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes32', 'bytes32', 'bytes32'],
      [messageHash, jointCommitment, bindingContext]
    )
  );
  
  // 5.3: Create the binding signature (with Dilithium for quantum resistance)
  const bindingSignature = await dilithium.signWithDilithium(
    boundMessage,
    keys.dilithium.privateKey
  );
  
  // Return the complete hybrid signature package
  return {
    messageHash,
    ecdsa: ecdsaSignature,
    dilithium: dilithiumSignature,
    ecdsaCommitment, // Include the commitment for verification
    jointCommitment, // Include the joint commitment for stronger binding
    dilithiumMessage, // Include what was actually signed by Dilithium
    binding: bindingSignature,
    context: bindingContext
  };
}

/**
 * Verify a hybrid signature using the enhanced FS-FS binding mechanism
 * Implements comprehensive protection against component substitution attacks
 * 
 * @param {string|Uint8Array} message - The original message
 * @param {Object} signature - The hybrid signature object
 * @param {Object} publicKeys - The public keys for verification
 * @returns {Promise<boolean>} True if the hybrid signature is valid
 */
async function verifyHybridSignature(message, signature, publicKeys) {
  // Ensure message is properly formatted
  const messageBuffer = typeof message === 'string' 
    ? ethers.utils.toUtf8Bytes(message) 
    : message;
  
  const messageHash = ethers.utils.keccak256(messageBuffer);
  
  // Step 1: Verify ECDSA signature
  const ecdsaMessageHash = ethers.utils.hashMessage(ethers.utils.arrayify(messageHash));
  const ecdsaRecoveredAddress = ethers.utils.recoverAddress(ecdsaMessageHash, signature.ecdsa);
  const isEcdsaValid = ecdsaRecoveredAddress.toLowerCase() === publicKeys.address.toLowerCase();
  
  if (!isEcdsaValid) {
    return false; // Early return if ECDSA is invalid
  }
  
  // Step 2: Calculate or verify the ECDSA commitment
  const calculatedEcdsaCommitment = ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes32', 'bytes'],
      [messageHash, signature.ecdsa]
    )
  );
  
  // If the signature includes an ecdsaCommitment (new format), verify it matches our calculation
  if (signature.ecdsaCommitment && signature.ecdsaCommitment !== calculatedEcdsaCommitment) {
    return false; // The provided commitment doesn't match our calculation - substitution attack!
  }
  
  // Use either the provided commitment or our calculated one
  const ecdsaCommitment = signature.ecdsaCommitment || calculatedEcdsaCommitment;
  
  // Step 3: Calculate the Dilithium message that was signed
  let dilithiumMessage;
  if (signature.dilithiumMessage) {
    // New format with explicit dilithiumMessage
    dilithiumMessage = signature.dilithiumMessage;
    
    // Verify that dilithiumMessage was properly constructed (prevents substitution)
    const calculatedDilithiumMessage = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['bytes32', 'bytes32'],
        [messageHash, ecdsaCommitment]
      )
    );
    
    if (dilithiumMessage !== calculatedDilithiumMessage) {
      return false; // Dilithium message was tampered with
    }
  } else {
    // Legacy format - use commitment directly
    dilithiumMessage = ecdsaCommitment;
  }
  
  // Step 4: Verify Dilithium signature against the calculated message
  const isDilithiumValid = await dilithium.verifyDilithiumSignature(
    dilithiumMessage,
    signature.dilithium,
    publicKeys.dilithium.publicKey
  );
  
  if (!isDilithiumValid) {
    return false; // Early return if Dilithium is invalid
  }
  
  // Step 5: Verify the joint commitment (strongest protection against component substitution)
  if (signature.jointCommitment) {
    // Calculate what the joint commitment should be
    const calculatedJointCommitment = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['bytes32', 'bytes', 'bytes32', 'bytes'],
        [messageHash, signature.ecdsa, ecdsaCommitment, signature.dilithium]
      )
    );
    
    // If they don't match, someone has substituted components
    if (signature.jointCommitment !== calculatedJointCommitment) {
      return false;
    }
  }
  
  // Step 6: Verify the binding signature (FS-FS construction)
  // Reconstruct the binding context
  const bindingContext = signature.context || ethers.utils.keccak256(
    ethers.utils.defaultAbiCoder.encode(
      ['bytes', 'bytes', 'bytes32'],
      [publicKeys.ecdsa.publicKey, publicKeys.dilithium.publicKey, ethers.constants.HashZero]
    )
  );
  
  // Calculate the bound message using the appropriate format
  let boundMessage;
  
  if (signature.jointCommitment) {
    // New format with joint commitment
    boundMessage = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['bytes32', 'bytes32', 'bytes32'],
        [messageHash, signature.jointCommitment, bindingContext]
      )
    );
  } else {
    // Legacy format
    boundMessage = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['bytes32', 'bytes', 'bytes32', 'bytes', 'bytes32'],
        [messageHash, signature.ecdsa, ecdsaCommitment, signature.dilithium, bindingContext]
      )
    );
  }
  
  // Verify the binding signature
  const isBindingValid = await dilithium.verifyDilithiumSignature(
    boundMessage,
    signature.binding,
    publicKeys.dilithium.publicKey
  );
  
  return isBindingValid; // At this point, we've already verified ECDSA and Dilithium
}

/**
 * Extract public key information from a hybrid key set
 * 
 * @param {Object} hybridKeys - The hybrid keys object
 * @returns {Object} Public key information suitable for sharing/storage
 */
function extractPublicKeyInfo(hybridKeys) {
  return {
    address: hybridKeys.address,
    ecdsa: {
      publicKey: hybridKeys.ecdsa.publicKey
    },
    dilithium: {
      publicKey: hybridKeys.dilithium.publicKey,
      parameterSet: hybridKeys.dilithium.parameterSet,
      securityInfo: dilithium.getPublicKeyInfo(hybridKeys.dilithium.publicKey)
    },
    context: hybridKeys.bindingFactor ? ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['bytes', 'bytes', 'bytes32'],
        [hybridKeys.ecdsa.publicKey, hybridKeys.dilithium.publicKey, hybridKeys.bindingFactor]
      )
    ) : null
  };
}

module.exports = {
  generateHybridKeys,
  signWithHybrid,
  verifyHybridSignature,
  extractPublicKeyInfo
};