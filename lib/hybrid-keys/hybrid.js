/**
 * Hybrid Key Manager
 * Combines ECDSA and Dilithium key generation and management
 */

const ecdsa = require('./ecdsa');
const dilithium = require('./dilithium-mock');

/**
 * Generate a new hybrid key pair with both ECDSA and Dilithium keys
 * @param {Object} options - Options for key generation
 * @param {Object} options.dilithiumParams - Dilithium parameter set (optional)
 * @returns {Object} The generated hybrid keys
 */
function generateHybridKeys(options = {}) {
  // Generate ECDSA keys
  const ecdsaKeys = ecdsa.generateECDSAKeys();
  
  // Generate Dilithium keys
  const dilithiumKeys = dilithium.generateDilithiumKeys(
    options.dilithiumParams || dilithium.PARAMETER_SETS.DILITHIUM3
  );
  
  return {
    address: ecdsaKeys.address,
    ecdsa: {
      privateKey: ecdsaKeys.privateKey,
      publicKey: ecdsaKeys.publicKey
    },
    dilithium: {
      privateKey: dilithiumKeys.privateKey,
      publicKey: dilithiumKeys.publicKey,
      parameterSet: dilithiumKeys.parameterSet
    }
  };
}

/**
 * Sign a message with both ECDSA and Dilithium
 * @param {string} message - The message to sign
 * @param {Object} keys - The hybrid keys object
 * @returns {Promise<Object>} The hybrid signature
 */
async function signWithHybrid(message, keys) {
  // Sign with ECDSA
  const ecdsaSignature = await ecdsa.signWithECDSA(
    message,
    keys.ecdsa.privateKey
  );
  
  // Sign with Dilithium
  const dilithiumSignature = dilithium.signWithDilithium(
    message,
    keys.dilithium.privateKey
  );
  
  // Create a binding between the two signatures
  // This implements a simplified version of the binding mechanism
  const boundMessage = message + ecdsaSignature;
  const boundSignature = dilithium.signWithDilithium(
    boundMessage,
    keys.dilithium.privateKey
  );
  
  return {
    message,
    ecdsa: ecdsaSignature,
    dilithium: dilithiumSignature,
    binding: boundSignature
  };
}

/**
 * Verify a hybrid signature
 * @param {string} message - The original message
 * @param {Object} signature - The hybrid signature object
 * @param {Object} publicKeys - The public keys for verification
 * @returns {boolean} True if both signatures are valid
 */
function verifyHybridSignature(message, signature, publicKeys) {
  // Verify ECDSA signature
  const isEcdsaValid = ecdsa.verifyECDSASignature(
    message,
    signature.ecdsa,
    publicKeys.address
  );
  
  // Verify Dilithium signature
  const isDilithiumValid = dilithium.verifyDilithiumSignature(
    message,
    signature.dilithium,
    publicKeys.dilithium.publicKey
  );
  
  // Verify the binding
  const boundMessage = message + signature.ecdsa;
  const isBindingValid = dilithium.verifyDilithiumSignature(
    boundMessage,
    signature.binding,
    publicKeys.dilithium.publicKey
  );
  
  // All components must be valid
  return isEcdsaValid && isDilithiumValid && isBindingValid;
}

module.exports = {
  generateHybridKeys,
  signWithHybrid,
  verifyHybridSignature
};