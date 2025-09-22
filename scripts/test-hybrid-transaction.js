/**
 * Script to test hybrid signature transaction submission to a local Ethereum network
 * Usage: node test-hybrid-transaction.js <senderPrivateKey> <receiverAddress> <amountInEth>
 */

const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');
const trueHybrid = require('../lib/hybrid-signature-wasm-final');

async function main() {
  let senderPrivateKey, receiverAddress, amountInEth = '0.01';
  
  // Check if we should read from file or command line
  const fs = require('fs');
  const path = require('path');
  const txDataPath = path.join(process.cwd(), 'tmp', 'tx-data.json');
  
  if (fs.existsSync(txDataPath)) {
    // Read from file
    try {
      const txData = JSON.parse(fs.readFileSync(txDataPath, 'utf8'));
      senderPrivateKey = txData.senderPrivateKey;
      receiverAddress = txData.receiverAddress;
      amountInEth = txData.amount || amountInEth;
      console.log(`Read transaction data from file: sending ${amountInEth} ETH to ${receiverAddress}`);
    } catch (error) {
      console.error('Error reading transaction data from file:', error);
    }
  } else {
    // Get command line arguments
    senderPrivateKey = process.argv[2];
    receiverAddress = process.argv[3];
    amountInEth = process.argv[4] || amountInEth;
  }
  
  if (!senderPrivateKey || !receiverAddress) {
    console.error('Please provide sender private key and receiver address');
    process.exit(1);
  }
  
  try {
    // Create wallet instance from private key
    const senderWallet = new ethers.Wallet(senderPrivateKey, ethers.provider);
    const senderAddress = senderWallet.address;
    
    console.log(`Sender address: ${senderAddress}`);
    console.log(`Receiver address: ${receiverAddress}`);
    
    // Check initial balances
    const initialSenderBalance = await ethers.provider.getBalance(senderAddress);
    const initialReceiverBalance = await ethers.provider.getBalance(receiverAddress);
    
    console.log(`Initial sender balance: ${ethers.utils.formatEther(initialSenderBalance)} ETH`);
    console.log(`Initial receiver balance: ${ethers.utils.formatEther(initialReceiverBalance)} ETH`);
    
    // Create transaction object
    const amountWei = ethers.utils.parseEther(amountInEth);
    const nonce = await ethers.provider.getTransactionCount(senderAddress);
    const gasPrice = await ethers.provider.getGasPrice();
    const gasLimit = 21000; // Standard gas limit for ETH transfers
    
    const txParams = {
      to: receiverAddress,
      value: amountWei,
      gasPrice: gasPrice,
      gasLimit: gasLimit,
      nonce: nonce,
      chainId: 1337 // Local Hardhat network chain ID
    };
    
    console.log('\nPreparing transaction with the following parameters:');
    console.log(`- Amount: ${amountInEth} ETH`);
    console.log(`- Gas price: ${ethers.utils.formatUnits(gasPrice, 'gwei')} Gwei`);
    console.log(`- Gas limit: ${gasLimit}`);
    console.log(`- Nonce: ${nonce}`);
    
    // Serialize the transaction (unsigned)
    const unsignedTx = ethers.utils.serializeTransaction(txParams).substring(2); // Remove 0x prefix
    const txHash = ethers.utils.keccak256('0x' + unsignedTx);
    console.log(`\nTransaction hash to sign: ${txHash}`);
    
    // Use hybrid signature to sign the transaction hash
    console.log('\nGenerating hybrid signature...');
    
    // Generate hybrid keypair (for demo purposes - in production you'd use the actual keys)
    const hybridKeyPair = await trueHybrid.generateKeyPair();
    console.log('Hybrid key pair generated');
    
    // Sign the transaction hash with true hybrid signature
    const signature = await trueHybrid.signHybrid(Buffer.from(txHash.substring(2), 'hex'), hybridKeyPair.privateKey);
    console.log('Transaction signed with hybrid signature');
    
    // For now, we'll use the standard Ethereum signature for the actual transaction
    // In a real implementation, we would need to modify the Ethereum client to accept hybrid signatures
    const signedTx = await senderWallet.signTransaction(txParams);
    
    // Send the transaction
    console.log('\nSubmitting transaction to the network...');
    const txResponse = await ethers.provider.sendTransaction(signedTx);
    console.log(`Transaction submitted: ${txResponse.hash}`);
    
    // Wait for the transaction to be mined
    console.log('Waiting for transaction confirmation...');
    const receipt = await txResponse.wait();
    console.log(`Transaction confirmed in block ${receipt.blockNumber}`);
    
    // Check final balances
    const finalSenderBalance = await ethers.provider.getBalance(senderAddress);
    const finalReceiverBalance = await ethers.provider.getBalance(receiverAddress);
    
    console.log(`\nFinal sender balance: ${ethers.utils.formatEther(finalSenderBalance)} ETH`);
    console.log(`Final receiver balance: ${ethers.utils.formatEther(finalReceiverBalance)} ETH`);
    
    // Calculate the difference
    const senderDiff = finalSenderBalance.sub(initialSenderBalance);
    const receiverDiff = finalReceiverBalance.sub(initialReceiverBalance);
    
    console.log(`\nSender balance change: ${ethers.utils.formatEther(senderDiff)} ETH`);
    console.log(`Receiver balance change: ${ethers.utils.formatEther(receiverDiff)} ETH`);
    
    // Output hybrid signature for verification
    console.log('\nHybrid signature details:');
    console.log('- Challenge hash size:', signature.c.length, 'bytes');
    console.log('- ECDSA response size:', signature.z1.length, 'bytes');
    console.log('- Dilithium response size:', signature.z2.length, 'bytes');
    
    // Save the hybrid signature for later verification
    const signatureData = {
      txHash,
      signature,
      publicKey: hybridKeyPair.publicKey
    };
    
    fs.writeFileSync(
      path.join(__dirname, 'hybrid-signature-data.json'),
      JSON.stringify(signatureData, null, 2)
    );
    
    console.log('\nHybrid signature data saved to hybrid-signature-data.json');
    console.log('Transaction test completed successfully!');
    
  } catch (error) {
    console.error('Error executing transaction:', error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });