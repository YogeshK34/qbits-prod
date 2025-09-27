/**
 * This file adds specialized debugging for gas price calculation issues
 */

// Import ethers
import { ethers } from 'ethers';
import { Provider } from 'zksync-web3';

// Store reference to the original BigNumber.from method
const originalBigNumberFrom = ethers.BigNumber.from;

// Override ethers.BigNumber.from to add debugging
ethers.BigNumber.from = function(value) {
  console.log(`[GAS DEBUG] BigNumber.from called with:`, {
    value: value,
    type: typeof value,
    isObject: typeof value === 'object',
    keys: typeof value === 'object' ? Object.keys(value) : 'n/a',
    hasToString: value && typeof value.toString === 'function',
    stringValue: value && typeof value.toString === 'function' ? value.toString() : 'n/a',
    hasToHexString: value && typeof value.toHexString === 'function'
  });
  
  try {
    const result = originalBigNumberFrom.call(this, value);
    console.log(`[GAS DEBUG] BigNumber.from succeeded:`, {
      result: result.toString()
    });
    return result;
  } catch (error) {
    console.error(`[GAS DEBUG] BigNumber.from failed:`, {
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
};

// Store reference to original Provider.getGasPrice
const originalGetGasPrice = Provider.prototype.getGasPrice;

// Override Provider.getGasPrice
Provider.prototype.getGasPrice = async function() {
  console.log('[GAS DEBUG] getGasPrice called');
  
  try {
    const result = await originalGetGasPrice.apply(this, arguments);
    
    console.log('[GAS DEBUG] getGasPrice returned:', {
      result: result,
      type: typeof result,
      isBigNumber: result && result._isBigNumber,
      hasToHexString: result && typeof result.toHexString === 'function',
      value: result ? result.toString() : 'null'
    });
    
    return result;
  } catch (error) {
    console.error('[GAS DEBUG] getGasPrice failed:', {
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
};

console.log('[GAS DEBUG] Gas price debugging hooks installed');