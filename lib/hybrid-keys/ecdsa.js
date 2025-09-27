/**
 * ECDSA Key Generation Module
 * Handles the generation of Ethereum-compatible ECDSA key pairs
 */

const ethers = require('ethers');

/**
 * Generate a new ECDSA key pair for Ethereum
 * @returns {Object} An object containing the address, private key, and public key
 */
function generateECDSAKeys() {
  // Create a random wallet using ethers.js
  const wallet = ethers.Wallet.createRandom();
  
  return {
    address: wallet.address,
    privateKey: wallet.privateKey,
    publicKey: wallet.publicKey
  };
}

/**
 * Get the Ethereum address from an ECDSA public key
 * @param {string} publicKey - The ECDSA public key (with 0x prefix)
 * @returns {string} The Ethereum address derived from the public key
 */
function getAddressFromPublicKey(publicKey) {
  return ethers.utils.computeAddress(publicKey);
}

/**
 * Sign a message with an ECDSA private key
 * @param {string} message - The message to sign
 * @param {string} privateKey - The ECDSA private key
 * @returns {Promise<string>} The signature
 */
async function signWithECDSA(message, privateKey) {
  const wallet = new ethers.Wallet(privateKey);
  const messageHash = ethers.utils.hashMessage(message);
  return wallet.signMessage(ethers.utils.arrayify(messageHash));
}

/**
 * Verify an ECDSA signature
 * @param {string} message - The original message
 * @param {string} signature - The signature to verify
 * @param {string} address - The Ethereum address of the signer
 * @returns {boolean} True if the signature is valid
 */
function verifyECDSASignature(message, signature, address) {
  const messageHash = ethers.utils.hashMessage(message);
  const recoveredAddress = ethers.utils.verifyMessage(
    ethers.utils.arrayify(messageHash),
    signature
  );
  return recoveredAddress.toLowerCase() === address.toLowerCase();
}

module.exports = {
  generateECDSAKeys,
  getAddressFromPublicKey,
  signWithECDSA,
  verifyECDSASignature
};