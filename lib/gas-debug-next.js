/**
 * Simplified gas debugging module for Next.js
 * Compatible with both client and server components
 */

import { ethers } from 'ethers';
import * as debug from './debug-utils-next';

// Function to monitor gas price calculation
export function debugGasPrice(provider) {
  if (!provider || typeof provider.getGasPrice !== 'function') {
    debug.warn('Provider does not have getGasPrice method');
    return;
  }
  
  // Store original method
  const originalGetGasPrice = provider.getGasPrice;
  
  // Override the method
  provider.getGasPrice = async function() {
    debug.log('Provider.getGasPrice called');
    
    try {
      const result = await originalGetGasPrice.apply(this, arguments);
      debug.log('Gas price received:', result?.toString?.() || 'undefined');
      debug.debugGasPrice(result);
      return result;
    } catch (error) {
      debug.error('Error in getGasPrice:', error);
      throw error;
    }
  };
  
  debug.log('Gas price debugging installed on provider');
}

// Function to ensure transaction parameters are valid
export function validateTxParams(txParams) {
  if (!txParams) {
    debug.error('Transaction parameters are undefined');
    return false;
  }
  
  // Check required fields
  if (!txParams.to) {
    debug.error('Transaction missing "to" address');
    return false;
  }
  
  // Check value
  if (txParams.value) {
    if (!txParams.value._isBigNumber) {
      debug.warn('Transaction value is not a BigNumber');
      
      try {
        // Try to convert to BigNumber
        txParams.value = ethers.BigNumber.from(txParams.value);
        debug.log('Converted value to BigNumber:', txParams.value.toString());
      } catch (e) {
        debug.error('Failed to convert value to BigNumber:', e);
        return false;
      }
    }
  }
  
  // Check gas limit
  if (txParams.gasLimit) {
    if (!txParams.gasLimit._isBigNumber) {
      debug.warn('Transaction gasLimit is not a BigNumber');
      
      try {
        // Try to convert to BigNumber
        txParams.gasLimit = ethers.BigNumber.from(txParams.gasLimit);
        debug.log('Converted gasLimit to BigNumber:', txParams.gasLimit.toString());
      } catch (e) {
        debug.error('Failed to convert gasLimit to BigNumber:', e);
        return false;
      }
    }
  } else {
    // Set default gas limit
    txParams.gasLimit = ethers.BigNumber.from(1000000);
    debug.log('Set default gasLimit:', txParams.gasLimit.toString());
  }
  
  // Check gas price
  if (txParams.gasPrice) {
    if (!txParams.gasPrice._isBigNumber) {
      debug.warn('Transaction gasPrice is not a BigNumber');
      
      try {
        // Try to convert to BigNumber
        txParams.gasPrice = ethers.BigNumber.from(txParams.gasPrice);
        debug.log('Converted gasPrice to BigNumber:', txParams.gasPrice.toString());
      } catch (e) {
        debug.error('Failed to convert gasPrice to BigNumber:', e);
        // Remove invalid gas price
        delete txParams.gasPrice;
        debug.log('Removed invalid gasPrice');
      }
    }
  }
  
  return true;
}

export default {
  debugGasPrice,
  validateTxParams
};