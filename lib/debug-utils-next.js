/**
 * Simple debugging utilities for Next.js
 * This version is compatible with both client and server components
 */

// Log with timestamp
const enhancedLog = (level, ...args) => {
  const now = new Date();
  const timestamp = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;
  
  console[level](`[${timestamp}] [${level.toUpperCase()}]`, ...args);
};

// Export enhanced logging functions
export const log = (...args) => enhancedLog('log', ...args);
export const warn = (...args) => enhancedLog('warn', ...args);
export const error = (...args) => enhancedLog('error', ...args);
export const info = (...args) => enhancedLog('info', ...args);

// Debug gas price calculation
export const debugGasPrice = (gasPrice) => {
  log('Gas Price Debug:', {
    value: gasPrice?.toString?.() || 'undefined',
    type: typeof gasPrice,
    isObject: typeof gasPrice === 'object',
    isBigNumber: gasPrice?._isBigNumber,
    hasToHexString: gasPrice && typeof gasPrice.toHexString === 'function',
  });
  
  if (!gasPrice) {
    warn('Gas price is undefined or null');
  } else if (!gasPrice._isBigNumber) {
    warn('Gas price is not a BigNumber');
  } else if (typeof gasPrice.toHexString !== 'function') {
    warn('Gas price does not have toHexString method');
  }
};

// Debug transaction parameters
export const debugTransaction = (txParams) => {
  log('Transaction parameters:', {
    to: txParams.to,
    value: txParams.value ? 
      (typeof txParams.value.toString === 'function' ? 
        txParams.value.toString() : 
        String(txParams.value)) : 
      'undefined',
    data: txParams.data ? 
      `${txParams.data.substring(0, 10)}... (${txParams.data.length} chars)` : 
      'undefined',
    gasLimit: txParams.gasLimit ? 
      (typeof txParams.gasLimit.toString === 'function' ? 
        txParams.gasLimit.toString() : 
        String(txParams.gasLimit)) : 
      'undefined',
    gasPrice: txParams.gasPrice ? 
      (typeof txParams.gasPrice.toString === 'function' ? 
        txParams.gasPrice.toString() : 
        String(txParams.gasPrice)) : 
      'undefined',
  });
};

// Simple utility to check Buffer availability
export const checkBufferAvailability = () => {
  const result = {
    globalBuffer: typeof Buffer !== 'undefined',
    globalBufferFrom: typeof Buffer !== 'undefined' && typeof Buffer.from === 'function',
    windowBuffer: typeof window !== 'undefined' && typeof window.Buffer !== 'undefined',
    windowBufferFrom: typeof window !== 'undefined' && 
      typeof window.Buffer !== 'undefined' && 
      typeof window.Buffer.from === 'function',
  };
  
  log('Buffer availability:', result);
  return result;
};

export default {
  log,
  warn,
  error,
  info,
  debugGasPrice,
  debugTransaction,
  checkBufferAvailability
};