/**
 * Script to fund an account with test ETH
 * Usage: node fund-account.js <recipientAddress> <amount>
 */

const { ethers } = require('hardhat');

async function main() {
  // Get command line arguments
  const recipientAddress = process.argv[2];
  const amount = process.argv[3] || '1.0'; // Default to 1.0 ETH
  
  if (!recipientAddress) {
    console.error('Please provide a recipient address as the first argument');
    process.exit(1);
  }
  
  // Validate the address
  try {
    ethers.utils.getAddress(recipientAddress); // Will throw if invalid
  } catch (error) {
    console.error('Invalid Ethereum address:', recipientAddress);
    process.exit(1);
  }
  
  console.log(`Funding ${recipientAddress} with ${amount} ETH...`);
  
  // Get signers (test accounts)
  const [sender] = await ethers.getSigners();
  
  // Convert amount to wei
  const amountWei = ethers.utils.parseEther(amount);
  
  // Send transaction
  try {
    const tx = await sender.sendTransaction({
      to: recipientAddress,
      value: amountWei
    });
    
    console.log(`Transaction hash: ${tx.hash}`);
    await tx.wait();
    
    // Get balance after transaction
    const balance = await ethers.provider.getBalance(recipientAddress);
    console.log(`New balance for ${recipientAddress}: ${ethers.utils.formatEther(balance)} ETH`);
    
    console.log('Transaction successful!');
  } catch (error) {
    console.error('Error sending transaction:', error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });