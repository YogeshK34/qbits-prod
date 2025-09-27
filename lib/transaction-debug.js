/**
 * Advanced transaction debugging utilities
 * Specialized for diagnosing toHexString errors and parameter validation
 */

import { ethers } from 'ethers';
import * as debug from './debug-utils-next';

/**
 * Deep inspection of transaction parameters to identify missing toHexString methods
 * @param {Object} txParams - Transaction parameters to validate
 * @returns {Object} Validation results with detailed information
 */
export function inspectTransactionParameters(txParams) {
  if (!txParams) {
    debug.error('Transaction parameters are undefined');
    return { valid: false, reason: 'undefined_params' };
  }

  const results = {
    valid: true,
    parameters: {},
    issues: []
  };

  // Helper function to inspect BigNumber-like objects
  const inspectBigNumberParameter = (name, value) => {
    const paramInfo = {
      type: typeof value,
      value: value?.toString ? value.toString() : String(value),
      isBigNumber: value?._isBigNumber === true,
      hasToHexString: typeof value?.toHexString === 'function',
      hasToString: typeof value?.toString === 'function',
      constructor: value?.constructor?.name || 'unknown'
    };
    
    results.parameters[name] = paramInfo;
    
    if (!value) {
      results.issues.push(`${name} is ${value === null ? 'null' : 'undefined'}`);
      return false;
    }
    
    if (!paramInfo.isBigNumber) {
      results.issues.push(`${name} is not a BigNumber (type: ${paramInfo.type})`);
      return false;
    }
    
    if (!paramInfo.hasToHexString) {
      results.issues.push(`${name} missing toHexString method`);
      return false;
    }
    
    return true;
  };
  
  // Inspect to address
  if (!txParams.to) {
    results.issues.push('Missing "to" address');
    results.valid = false;
  } else {
    results.parameters.to = {
      value: txParams.to,
      type: typeof txParams.to
    };
  }

  // Inspect value parameter
  if (txParams.value !== undefined) {
    const valueValid = inspectBigNumberParameter('value', txParams.value);
    if (!valueValid) {
      results.valid = false;
    } else {
      // Try calling toHexString to see if it works
      try {
        const hexValue = txParams.value.toHexString();
        results.parameters.value.hexValue = hexValue;
      } catch (e) {
        results.parameters.value.hexError = e.message;
        results.issues.push(`value.toHexString() throws: ${e.message}`);
        results.valid = false;
      }
    }
  }
  
  // Inspect gasLimit parameter
  if (txParams.gasLimit !== undefined) {
    const gasLimitValid = inspectBigNumberParameter('gasLimit', txParams.gasLimit);
    if (!gasLimitValid) {
      results.valid = false;
    } else {
      // Try calling toHexString to see if it works
      try {
        const hexGasLimit = txParams.gasLimit.toHexString();
        results.parameters.gasLimit.hexValue = hexGasLimit;
      } catch (e) {
        results.parameters.gasLimit.hexError = e.message;
        results.issues.push(`gasLimit.toHexString() throws: ${e.message}`);
        results.valid = false;
      }
    }
  }
  
  // Inspect gasPrice parameter
  if (txParams.gasPrice !== undefined) {
    const gasPriceValid = inspectBigNumberParameter('gasPrice', txParams.gasPrice);
    if (!gasPriceValid) {
      results.valid = false;
    } else {
      // Try calling toHexString to see if it works
      try {
        const hexGasPrice = txParams.gasPrice.toHexString();
        results.parameters.gasPrice.hexValue = hexGasPrice;
      } catch (e) {
        results.parameters.gasPrice.hexError = e.message;
        results.issues.push(`gasPrice.toHexString() throws: ${e.message}`);
        results.valid = false;
      }
    }
  }
  
  // Check for EIP-1559 parameters
  if (txParams.maxFeePerGas !== undefined) {
    const maxFeeValid = inspectBigNumberParameter('maxFeePerGas', txParams.maxFeePerGas);
    if (!maxFeeValid) results.valid = false;
  }
  
  if (txParams.maxPriorityFeePerGas !== undefined) {
    const maxPriorityFeeValid = inspectBigNumberParameter('maxPriorityFeePerGas', txParams.maxPriorityFeePerGas);
    if (!maxPriorityFeeValid) results.valid = false;
  }

  // Return the complete inspection results
  return results;
}

/**
 * Create a safe transaction object with guaranteed BigNumber parameters
 * @param {Object} txParams - Transaction parameters to sanitize
 * @returns {Object} Safe transaction parameters with proper BigNumber instances
 */
export function createSafeTransaction(txParams) {
  const safeTx = { 
    to: txParams.to 
  };
  
  // Handle data field
  if (txParams.data) {
    safeTx.data = txParams.data;
  }
  
  // Handle value field - always create a fresh BigNumber
  if (txParams.value !== undefined) {
    try {
      // Get a string representation first
      const valueStr = txParams.value.toString?.() || String(txParams.value);
      safeTx.value = ethers.BigNumber.from(valueStr);
      debug.log('Created safe value parameter:', safeTx.value.toString());
    } catch (e) {
      debug.error('Could not create safe value parameter:', e);
      // Use zero as fallback
      safeTx.value = ethers.BigNumber.from(0);
    }
  }
  
  // Handle gasLimit field - always create a fresh BigNumber
  if (txParams.gasLimit !== undefined) {
    try {
      const limitStr = txParams.gasLimit.toString?.() || String(txParams.gasLimit);
      safeTx.gasLimit = ethers.BigNumber.from(limitStr);
      debug.log('Created safe gasLimit parameter:', safeTx.gasLimit.toString());
    } catch (e) {
      debug.error('Could not create safe gasLimit parameter:', e);
      // Use default as fallback
      safeTx.gasLimit = ethers.BigNumber.from('1000000');
    }
  } else {
    // Always include a gasLimit
    safeTx.gasLimit = ethers.BigNumber.from('1000000');
  }
  
  // Handle gasPrice field - always create a fresh BigNumber
  if (txParams.gasPrice !== undefined) {
    try {
      const priceStr = txParams.gasPrice.toString?.() || String(txParams.gasPrice);
      safeTx.gasPrice = ethers.BigNumber.from(priceStr);
      debug.log('Created safe gasPrice parameter:', safeTx.gasPrice.toString());
    } catch (e) {
      debug.error('Could not create safe gasPrice parameter:', e);
      // Don't set a default - will use provider's default
    }
  }
  
  return safeTx;
}

export default {
  inspectTransactionParameters,
  createSafeTransaction
};