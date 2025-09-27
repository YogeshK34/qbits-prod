/**
 * Hybrid Cryptography Module
 * Exports the combined ECDSA and Dilithium functionality
 */

const ecdsa = require('./ecdsa');
const dilithium = require('./dilithium-mock');
const hybrid = require('./hybrid');

module.exports = {
  // Re-export ECDSA functions
  ecdsa: {
    generateKeys: ecdsa.generateECDSAKeys,
    sign: ecdsa.signWithECDSA,
    verify: ecdsa.verifyECDSASignature,
    getAddressFromPublicKey: ecdsa.getAddressFromPublicKey
  },
  
  // Re-export Dilithium functions
  dilithium: {
    generateKeys: dilithium.generateDilithiumKeys,
    sign: dilithium.signWithDilithium,
    verify: dilithium.verifyDilithiumSignature,
    parameterSets: dilithium.PARAMETER_SETS
  },
  
  // Export hybrid functions
  generateHybridKeys: hybrid.generateHybridKeys,
  signWithHybrid: hybrid.signWithHybrid,
  verifyHybridSignature: hybrid.verifyHybridSignature
};