/**
 * Utility functions for zkSync transaction handling
 * This file contains helper functions for creating and sending transactions on zkSync
 */

import * as ethers from 'ethers';
import { Provider, Wallet, utils } from 'zksync-web3';
import * as debug from './debug-utils-next';
import * as gasDebug from './gas-debug-next';

// Define transaction debug result interface
interface TransactionInspectionResults {
  valid: boolean;
  parameters: Record<string, any>;
  issues: string[];
}

// Define safe transaction interface 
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
 * Creates a transaction object with all necessary parameters for zkSync
 * Handles errors and edge cases gracefully
 */
export async function createZkSyncTransaction(
  provider: Provider,
  toAddress: string,
  amount: string, 
  data: string | Uint8Array | Buffer | null = null,
  options: {
    gasLimitMultiplier?: number,
    gasPriceMultiplier?: number
  } = {}
) {
  // Default options
  const opts = {
    gasLimitMultiplier: options.gasLimitMultiplier || 1.2,
    gasPriceMultiplier: options.gasPriceMultiplier || 1.2
  };
  
    debug.log('Creating zkSync transaction with params:', {
    to: toAddress,
    amount,
    dataLength: data ? (typeof data === 'string' ? data.length : data.length) : 0,
    options: opts
  });  // Build the basic transaction object
  const txParams: any = {
    to: toAddress,
    value: ethers.utils.parseEther(amount),
  };
  
  // Handle data parameter if provided
  if (data) {
    console.log('Processing transaction data...');
    console.log('Data type:', typeof data);
    if (typeof data === 'object') {
      console.log('Is Buffer?', data instanceof Buffer);
      console.log('Is Uint8Array?', data instanceof Uint8Array);
      console.log('Data length:', data.length);
      console.log('First few bytes (if available):', 
        data.length > 0 ? 
          (data instanceof Buffer ? 
            data.slice(0, Math.min(10, data.length)).toString('hex') : 
            Array.from(data.slice(0, Math.min(10, data.length)))
              .map(b => b.toString(16).padStart(2, '0')).join('')) : 
          'empty');
    }
    
    try {
      // Convert data to hex string if it's a Buffer or Uint8Array
      if (data instanceof Buffer || data instanceof Uint8Array) {
        console.log('Converting Buffer/Uint8Array to hex string');
        try {
          const buffer = Buffer.from(data);
          console.log('Buffer created with length:', buffer.length);
          const hexString = buffer.toString('hex');
          console.log('Converted to hex string with length:', hexString.length);
          txParams.data = '0x' + hexString;
        } catch (bufferError) {
          console.error('Error converting to Buffer:', bufferError);
          // Try a different approach with manual conversion
          const bytes = Array.from(data)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
          console.log('Manual conversion result length:', bytes.length);
          txParams.data = '0x' + bytes;
        }
      } else if (typeof data === 'string') {
        // Ensure data has 0x prefix if it's a hex string
        console.log('Processing string data with length:', data.length);
        txParams.data = data.startsWith('0x') ? data : '0x' + data;
        console.log('Final data string length:', txParams.data.length);
      } else {
        console.warn('Data is neither Buffer, Uint8Array nor string, using empty data');
        txParams.data = '0x';
      }
    } catch (error) {
      console.error('Error processing transaction data:', error);
      console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
      console.log('Data that caused error:', data);
      // Use empty data if there's an error
      txParams.data = '0x';
    }
  } else {
    console.log('No data provided for transaction');
  }
  
  // Set a reasonable gas limit
  txParams.gasLimit = ethers.utils.hexlify(1000000); // Default gas limit
  
  // Try to get gas price from provider
  try {
    debug.log('Getting gas price from provider...');
    const currentGasPrice = await provider.getGasPrice();
    
    // Log detailed information about the gas price object
    debug.debugGasPrice(currentGasPrice);
    
    // Verify we got a valid gas price with extra defensive checks
    if (currentGasPrice && 
        typeof currentGasPrice === 'object' &&
        typeof currentGasPrice.isZero === 'function' &&
        !currentGasPrice.isZero() && 
        currentGasPrice._isBigNumber) {
      
      console.log('Gas price is valid, calculating adjusted gas price...');
      
      try {
        // Increase gas price slightly for faster confirmation
        const multiplier = Math.floor(opts.gasPriceMultiplier * 100);
        console.log(`Using multiplier: ${multiplier} (${opts.gasPriceMultiplier}x)`);
        
        const gasPrice = currentGasPrice.mul(multiplier).div(100);
        console.log('Adjusted gas price calculated:', gasPrice.toString());
        
        // Only set gas price if calculation succeeded
        if (gasPrice && typeof gasPrice.isZero === 'function' && !gasPrice.isZero()) {
          txParams.gasPrice = gasPrice;
          console.log('Using gas price:', ethers.utils.formatUnits(gasPrice, 'gwei'), 'gwei');
        } else {
          console.warn('Adjusted gas price is invalid, using default');
        }
      } catch (calcError) {
        console.error('Error during gas price calculation:', calcError);
        console.log('Gas price object that caused error:', JSON.stringify({
          type: typeof currentGasPrice,
          hasToString: typeof currentGasPrice?.toString === 'function',
          value: typeof currentGasPrice?.toString === 'function' ? currentGasPrice.toString() : 'N/A'
        }));
      }
    } else {
      console.warn('Got invalid gas price from provider:', 
        currentGasPrice !== undefined ? 
          (typeof currentGasPrice.toString === 'function' ? 
            currentGasPrice.toString() : 
            JSON.stringify(currentGasPrice)) : 
          'undefined');
    }
  } catch (error) {
    console.warn('Failed to get gas price, will use provider default:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    // Provider will use default gas price
  }
  
  // Log final transaction parameters
  console.log('Final transaction parameters:', {
    to: txParams.to,
    value: ethers.utils.formatEther(txParams.value) + ' ETH',
    gasLimit: txParams.gasLimit,
    gasPrice: txParams.gasPrice ? ethers.utils.formatUnits(txParams.gasPrice, 'gwei') + ' gwei' : 'default'
  });
  
  return txParams;
}

/**
 * Safely sends a transaction on zkSync and handles common errors
 */
export async function sendZkSyncTransaction(
  wallet: Wallet,
  txParams: any
) {
  try {
    console.log('Sending zkSync transaction...');
    
    // Import the transaction debug module
    const txDebug = await import('./transaction-debug');
    
    // Check Buffer availability
    debug.checkBufferAvailability();
    
    // Validate transaction parameters before sending
    debug.debugTransaction(txParams);
    
    // Verify wallet state
    console.log('Wallet info:', {
      address: wallet.address,
      provider: wallet.provider ? 'connected' : 'not connected',
      signerType: (wallet as any)._signerType || 'unknown',
    });
    
    // Deep inspection of parameters to identify toHexString issues
    debug.log('Running detailed transaction parameter inspection');
    const inspectionResults = txDebug.inspectTransactionParameters(txParams) as TransactionInspectionResults;
    debug.log('Inspection results:', inspectionResults);
    
    if (!inspectionResults.valid) {
      debug.error('Transaction parameter inspection found issues:', inspectionResults.issues);
    }
    
    // Create a completely safe transaction with guaranteed BigNumber parameters
    debug.log('Creating safe transaction parameters');
    const fixedTxParams = txDebug.createSafeTransaction(txParams) as SafeTransaction;
    
    // Validate and fix transaction parameters with the regular validator too
    debug.log('Additional validation with standard validator');
    gasDebug.validateTxParams(fixedTxParams);
    
  // Final validation of transaction parameters
  debug.log('Final transaction parameters before sending:');
  
  // Log final parameter values
  debug.log('Final transaction parameter values:');
  if (fixedTxParams.value) {
    debug.log('value:', fixedTxParams.value.toString());
  }
  if (fixedTxParams.gasLimit) {
    debug.log('gasLimit:', fixedTxParams.gasLimit.toString());
  }
  if (fixedTxParams.gasPrice) {
    debug.log('gasPrice:', fixedTxParams.gasPrice.toString());
  }
  
  // Send the transaction with fixed parameters
  try {
    debug.log('Calling wallet.sendTransaction...');
    
    // Create a simple transaction object that's guaranteed to work
    const safeParams: ethers.providers.TransactionRequest = {
      to: fixedTxParams.to,
    };
    
    // Only add defined parameters
    if (fixedTxParams.data) {
      safeParams.data = fixedTxParams.data;
    }
    
    if (fixedTxParams.value) {
      // Ensure this is a proper BigNumber
      try {
        safeParams.value = ethers.BigNumber.from(fixedTxParams.value.toString());
        debug.log('Safe value parameter set:', safeParams.value.toString());
      } catch (e) {
        debug.error('Failed to convert value to BigNumber:', e);
        // Use a safe default value
        safeParams.value = ethers.BigNumber.from(0);
        debug.log('Using default value of 0');
      }
    }
    
    if (fixedTxParams.gasLimit) {
      // Ensure this is a proper BigNumber
      try {
        safeParams.gasLimit = ethers.BigNumber.from(fixedTxParams.gasLimit.toString());
        debug.log('Safe gasLimit parameter set:', safeParams.gasLimit.toString());
      } catch (e) {
        debug.error('Failed to convert gasLimit to BigNumber:', e);
        // Use a safe default gas limit
        safeParams.gasLimit = ethers.BigNumber.from('1000000');
        debug.log('Using default gasLimit of 1,000,000');
      }
    } else {
      // Always include a gasLimit
      safeParams.gasLimit = ethers.BigNumber.from('1000000');
      debug.log('Added default gasLimit of 1,000,000');
    }
    
    if (fixedTxParams.gasPrice) {
      // Ensure this is a proper BigNumber
      try {
        safeParams.gasPrice = ethers.BigNumber.from(fixedTxParams.gasPrice.toString());
        debug.log('Safe gasPrice parameter set:', safeParams.gasPrice.toString());
      } catch (e) {
        debug.error('Failed to convert gasPrice to BigNumber:', e);
        // Don't set gasPrice, let wallet use provider's default
        debug.log('Using provider default for gasPrice due to conversion error');
      }
    }
    
    // Final check before sending - log the complete safe parameters
    debug.log('Sending transaction with parameters:', {
      to: safeParams.to,
      value: safeParams.value ? safeParams.value.toString() : 'undefined',
      gasLimit: safeParams.gasLimit ? safeParams.gasLimit.toString() : 'undefined',
      gasPrice: safeParams.gasPrice ? safeParams.gasPrice.toString() : 'undefined',
      data: safeParams.data ? 
        (typeof safeParams.data === 'string' ? 
          `${safeParams.data.slice(0, 10)}... (${safeParams.data.length} bytes)` : 
          'BytesLike data') : 
        'undefined'
    });
    
    const tx = await wallet.sendTransaction(safeParams);
    debug.log('Transaction sent successfully with hash:', tx.hash);
    return tx;
  } catch (error) {
    const sendError = error as Error;
    debug.error('EXACT ERROR IN SEND TRANSACTION:', sendError);
    debug.error('Error message:', sendError.message || 'Unknown error');
    debug.error('Error stack:', sendError.stack || 'No stack trace');
    
    if (sendError.message && sendError.message.includes('toHexString')) {
      // Try to identify which parameter is causing the issue by examining each one individually
      debug.error('toHexString error detected! Examining transaction parameters:');
      
      try {
        if (fixedTxParams.value) {
          const valueHex = fixedTxParams.value.toHexString();
          debug.log('value.toHexString() works:', valueHex);
        }
      } catch (e) {
          debug.error('ERROR: value.toHexString() failed');
        }
        
        try {
          if (fixedTxParams.gasLimit) {
            const gasLimitHex = fixedTxParams.gasLimit.toHexString();
            debug.log('gasLimit.toHexString() works:', gasLimitHex);
          }
        } catch (e) {
          debug.error('ERROR: gasLimit.toHexString() failed');
        }
        
        try {
          if (fixedTxParams.gasPrice) {
            const gasPriceHex = fixedTxParams.gasPrice.toHexString();
            debug.log('gasPrice.toHexString() works:', gasPriceHex);
          }
        } catch (e) {
          debug.error('ERROR: gasPrice.toHexString() failed');
        }
        
        // Last resort - try a simplified transaction with only essential parameters
        debug.log('Attempting simplified transaction as last resort');
        const basicParams: ethers.providers.TransactionRequest = {
          to: fixedTxParams.to,
          gasLimit: ethers.BigNumber.from('1000000')
        };
        
        if (fixedTxParams.data) {
          basicParams.data = fixedTxParams.data;
        }
        
        if (fixedTxParams.value) {
          try {
            basicParams.value = ethers.BigNumber.from(0);
          } catch (e) {
            debug.error('Even creating a zero value failed:', e);
          }
        }
        
        try {
          debug.log('Sending minimal transaction with parameters:', basicParams);
          const tx = await wallet.sendTransaction(basicParams);
          debug.log('Transaction succeeded with minimal parameters! Hash:', tx.hash);
          return tx;
        } catch (error) {
          const retryError = error as Error;
          debug.error('Retry with minimal parameters also failed:', retryError.message || 'Unknown error');
          throw retryError;
        }
      }
      
      throw sendError;
    }
  } catch (error: any) {
    console.error('Error in sendZkSyncTransaction:', error);
    
    // Check for the specific toHexString error
    if (error.message && error.message.includes('toHexString')) {
      console.error('Detected toHexString error. Transaction parameter details:');
      try {
        const txDebug = await import('./transaction-debug');
        const detailedInspection = txDebug.inspectTransactionParameters(txParams);
        console.error('Detailed inspection results:', JSON.stringify(detailedInspection, null, 2));
      } catch (inspectionError) {
        console.error('Error during parameter inspection:', inspectionError);
        
        // Fallback to basic inspection
        try {
          console.error('Basic parameter inspection:');
          console.error('gasPrice type:', typeof txParams.gasPrice);
          console.error('gasLimit type:', typeof txParams.gasLimit);
          console.error('value type:', typeof txParams.value);
        } catch (e) {
          console.error('Error even during basic parameter inspection:', e);
        }
      }
    }
    
    // Process common zkSync error cases
    if (error.message) {
      if (error.message.includes('insufficient funds')) {
        throw new Error('Insufficient funds for transaction. Please check your wallet balance.');
      } else if (error.message.includes('gas required exceeds')) {
        throw new Error('Gas estimation failed. The transaction may be invalid or too complex.');
      } else if (error.message.includes('nonce')) {
        throw new Error('Transaction nonce mismatch. Try resetting your wallet connection.');
      } else if (error.message.includes('cannot estimate gas')) {
        throw new Error('Cannot estimate gas. The transaction may be invalid or the network congested.');
      } else if (error.message.includes('toHexString')) {
        throw new Error('Transaction parameter format error. This is likely an issue with the gas price or gas limit formatting.');
      }
    }
    
    // If no specific error was identified, re-throw with more context
    throw new Error(`zkSync transaction failed: ${error.message || 'Unknown error'}`);
  }
}