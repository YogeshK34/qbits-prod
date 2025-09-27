/**
 * Test script for using hybrid signatures with zkSync Era
 * This script demonstrates how to properly generate, sign, and verify hybrid signatures
 * and then use them with zkSync Era transactions
 */

const ethers = require('ethers');
const { Provider, Wallet } = require('zksync-web3');
const trueHybrid = require('../lib/hybrid-signature-wasm-final');

async function main() {
  try {
    console.log('=== Testing Hybrid Signatures with zkSync Era ===\n');
    
    // Step 1: Generate hybrid key pair
    console.log('1. Generating hybrid key pair...');
    const keyPair = await trueHybrid.generateKeyPair();
    
    console.log('✓ Key pair generated successfully');
    console.log(`- ECDSA Address: ${keyPair.publicKey.ecdsa}`);
    console.log(`- ECDSA Private Key (truncated): ${keyPair.privateKey.ecdsa.substring(0, 10)}...`);
    console.log(`- Dilithium Public Key Size: ${keyPair.publicKey.dilithium.length} bytes\n`);
    
    // Step 2: Create transaction data
    console.log('2. Creating transaction data...');
    const txData = {
      to: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // Example recipient
      value: ethers.utils.parseEther('0.001')
    };
    
    console.log(`✓ Transaction data created`);
    console.log(`- Recipient: ${txData.to}`);
    console.log(`- Value: ${ethers.utils.formatEther(txData.value)} ETH\n`);
    
    // Step 3: Create message hash from transaction data
    console.log('3. Creating message hash...');
    const messageHash = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ['address', 'uint256'],
        [txData.to, txData.value]
      )
    );
    
    console.log(`✓ Message hash created: ${messageHash}\n`);
    
    // Step 4: Sign the transaction with hybrid signature
    console.log('4. Signing transaction with hybrid signature...');
    
    // Option 1: Using the true hybrid FS-FS approach (recommended)
    const trueHybridSignature = await trueHybrid.signHybrid(
      Buffer.from(ethers.utils.arrayify(messageHash)),
      keyPair.privateKey
    );
    
    console.log(`✓ Hybrid signature generated`);
    console.log(`- Challenge size: ${trueHybridSignature.c.length} bytes`);
    console.log(`- ECDSA response size: ${trueHybridSignature.z1.length} bytes`);
    console.log(`- Dilithium response size: ${trueHybridSignature.z2.length} bytes\n`);
    
    // Step 5: Verify the hybrid signature
    console.log('5. Verifying hybrid signature...');
    
    // Verify with true hybrid approach
    const isValid = await trueHybrid.verifyHybrid(
      Buffer.from(ethers.utils.arrayify(messageHash)),
      trueHybridSignature,
      keyPair.publicKey
    );
    
    if (isValid) {
      console.log('✓ Hybrid signature verification SUCCESSFUL\n');
    } else {
      console.error('✗ Hybrid signature verification FAILED\n');
      throw new Error('Hybrid signature verification failed');
    }
    
    // Step 6: Connect to zkSync Era Sepolia testnet
    console.log('6. Connecting to zkSync Era Sepolia testnet...');
    
    const zkSyncProvider = new Provider('https://sepolia.era.zksync.dev');
    const zkSyncWallet = new Wallet(keyPair.privateKey.ecdsa).connect(zkSyncProvider);
    
    console.log(`✓ Connected to zkSync Era Sepolia testnet`);
    console.log(`- Address: ${zkSyncWallet.address}`);
    
    // Step 7: Check balance
    const balance = await zkSyncWallet.getBalance();
    console.log(`- Balance: ${ethers.utils.formatEther(balance)} ETH\n`);
    
    if (balance.lt(txData.value)) {
      console.log('⚠️ Insufficient balance to send transaction. Please fund the account first.');
      console.log(`Account needs at least ${ethers.utils.formatEther(txData.value)} ETH plus gas.\n`);
      return;
    }
    
    // Step 8: Prepare for sending transaction with hybrid verification payload
    console.log('7. Preparing transaction for zkSync Era...');
    
    // For zkSync, we'll use the regular ECDSA transaction but include the hybrid signature as data
    // In a real contract-based implementation, this data would be verified on-chain
    const hybridSignatureData = Buffer.concat([
      Buffer.from(trueHybridSignature.c),
      Buffer.from(trueHybridSignature.z1),
      Buffer.from(trueHybridSignature.z2)
    ]);
    
    // Step 9: Send transaction to zkSync Era
    console.log('8. Sending transaction to zkSync Era...');
    
    const tx = await zkSyncWallet.sendTransaction({
      to: txData.to,
      value: txData.value,
      data: '0x' + hybridSignatureData.toString('hex').substring(0, 100) // Truncated for demo
    });
    
    console.log(`✓ Transaction sent: ${tx.hash}`);
    console.log('- Waiting for confirmation...');
    
    const receipt = await tx.wait();
    
    console.log(`✓ Transaction confirmed!`);
    console.log(`- Block: ${receipt.blockNumber}`);
    console.log(`- Gas used: ${receipt.gasUsed.toString()}`);
    console.log(`- Explorer URL: https://sepolia.explorer.zksync.io/tx/${tx.hash}\n`);
    
    console.log('=== Hybrid Signature Test with zkSync Era Completed Successfully ===');
    
    return {
      keyPair,
      signature: trueHybridSignature,
      txHash: tx.hash
    };
    
  } catch (error) {
    console.error('Error in hybrid signature test:', error);
    process.exit(1);
  }
}

// Run the script
main().then((result) => {
  // For testing purposes, exit after completion
  setTimeout(() => process.exit(0), 1000);
}).catch((error) => {
  console.error(error);
  process.exit(1);
});