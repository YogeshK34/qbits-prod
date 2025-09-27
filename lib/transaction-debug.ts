/**
 * Advanced transaction debugging utilities
 * Specialized for diagnosing toHexString errors and parameter validation
 */

import { ethers } from 'ethers';
import * as debug from './debug-utils-next';

// Define interfaces for type safety
interface TransactionParameters {
  to?: string;
  value?: any;
  gasLimit?: any;
  gasPrice?: any;
  maxFeePerGas?: any;
  maxPriorityFeePerGas?: any;
  data?: string;
  [key: string]: any;
}

interface ParameterInfo {
  type: string;
  value: string;
  isBigNumber?: boolean;
  hasToHexString?: boolean;
  hasToString?: boolean;
  constructor?: string;
  hexValue?: string;
  hexError?: string;
}

interface InspectionResults {
  valid: boolean;
  parameters: Record<string, ParameterInfo>;
  issues: string[];
  reason?: string;
}

interface SafeTransaction {
  to: string;
  data?: string;
  value?: ethers.BigNumber;
  gasLimit?: ethers.BigNumber;
  gasPrice?: ethers.BigNumber;
  maxFeePerGas?: ethers.BigNumber;
  maxPriorityFeePerGas?: ethers.BigNumber;
}

/**
 * Deep inspection of transaction parameters to identify missing toHexString methods
 * @param txParams - Transaction parameters to validate
 * @returns Validation results with detailed information
 */
export function inspectTransactionParameters(txParams: TransactionParameters): InspectionResults {
  if (!txParams) {
    debug.error('Transaction parameters are undefined');
    return { valid: false, reason: 'undefined_params', parameters: {}, issues: [] };
  }

  const results: InspectionResults = {
    valid: true,
    parameters: {} as Record<string, ParameterInfo>,
    issues: []
  };

  // Helper function to inspect BigNumber-like objects
  const inspectBigNumberParameter = (name: string, value: any): boolean => {
    const paramInfo: ParameterInfo = {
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
    results.parameters['to'] = {
      value: txParams.to,
      type: typeof txParams.to,
      constructor: 'string'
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
        results.parameters['value'] = {
          ...results.parameters['value'],
          hexValue
        };
      } catch (e) {
        const error = e as Error;
        results.parameters['value'] = {
          ...results.parameters['value'],
          hexError: error.message
        };
        results.issues.push(`value.toHexString() throws: ${error.message}`);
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
        results.parameters['gasLimit'] = {
          ...results.parameters['gasLimit'],
          hexValue: hexGasLimit
        };
      } catch (e) {
        const error = e as Error;
        results.parameters['gasLimit'] = {
          ...results.parameters['gasLimit'],
          hexError: error.message
        };
        results.issues.push(`gasLimit.toHexString() throws: ${error.message}`);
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
        results.parameters['gasPrice'] = {
          ...results.parameters['gasPrice'],
          hexValue: hexGasPrice
        };
      } catch (e) {
        const error = e as Error;
        results.parameters['gasPrice'] = {
          ...results.parameters['gasPrice'],
          hexError: error.message
        };
        results.issues.push(`gasPrice.toHexString() throws: ${error.message}`);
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
 * @param txParams - Transaction parameters to sanitize
 * @returns Safe transaction parameters with proper BigNumber instances
 */
export function createSafeTransaction(txParams: TransactionParameters): SafeTransaction {
  const safeTx: SafeTransaction = { 
    to: txParams.to || ''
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
      const error = e as Error;
      debug.error('Could not create safe value parameter:', error);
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
      const error = e as Error;
      debug.error('Could not create safe gasLimit parameter:', error);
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
      const error = e as Error;
      debug.error('Could not create safe gasPrice parameter:', error);
      // Don't set a default - will use provider's default
    }
  }
  
  return safeTx;
}

export default {
  inspectTransactionParameters,
  createSafeTransaction
};