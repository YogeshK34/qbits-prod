const { ethers } = require("hardhat");

/**
 * Script to send a transaction with hybrid signature
 * This is a simplified mock version for testing purposes
 * 
 * Usage: npx hardhat run scripts/send-transaction.js --network localhost
 */
async function main() {
  // Get signers
  const [sender] = await ethers.getSigners();
  
  // Use a default recipient (Account #1)
  const recipientAddress = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Hardhat's second account
  const amountInEth = "1.0"; // Default amount
  
  console.log("\n=== Hybrid Signature Transaction Demo ===");
  console.log("Sender:", sender.address);
  console.log("Recipient:", recipientAddress);
  console.log("Amount:", amountInEth, "ETH");
  
  // Get initial balances
  const senderBalanceBefore = await ethers.provider.getBalance(sender.address);
  const recipientBalanceBefore = await ethers.provider.getBalance(recipientAddress);
  
  console.log("\nInitial balances:");
  console.log("Sender:", ethers.utils.formatEther(senderBalanceBefore), "ETH");
  console.log("Recipient:", ethers.utils.formatEther(recipientBalanceBefore), "ETH");
  
  // Simulate creating a hybrid signature
  console.log("\n1. Creating hybrid signature...");
  
  // Mock hybrid signature data - in a real implementation this would be actual hybrid signatures
  const mockHybridSignature = {
    ecdsaPart: "0x" + "1".repeat(64), // Mock ECDSA signature
    dilithiumPart: "0x" + "2".repeat(128), // Mock Dilithium signature
    combined: "0x" + "3".repeat(64) // Mock combined hash
  };
  
  console.log("✅ Hybrid signature created");
  console.log("   - ECDSA component:", mockHybridSignature.ecdsaPart.slice(0, 20) + "...");
  console.log("   - Dilithium component:", mockHybridSignature.dilithiumPart.slice(0, 20) + "...");
  
  // Send the transaction
  console.log("\n2. Sending transaction...");
  const tx = await sender.sendTransaction({
    to: recipientAddress,
    value: ethers.utils.parseEther(amountInEth),
    // In a real implementation, we might include the signature in the data field
    data: ethers.utils.hexlify(ethers.utils.toUtf8Bytes("Hybrid signed transaction"))
  });
  
  console.log("Transaction hash:", tx.hash);
  
  // Wait for the transaction to be mined
  console.log("Waiting for confirmation...");
  const receipt = await tx.wait();
  console.log("✅ Transaction confirmed in block:", receipt.blockNumber);
  console.log("Gas used:", receipt.gasUsed.toString());
  
  // Get final balances
  const senderBalanceAfter = await ethers.provider.getBalance(sender.address);
  const recipientBalanceAfter = await ethers.provider.getBalance(recipientAddress);
  
  console.log("\nFinal balances:");
  console.log("Sender:", ethers.utils.formatEther(senderBalanceAfter), "ETH");
  console.log("Recipient:", ethers.utils.formatEther(recipientBalanceAfter), "ETH");
  
  const senderChange = ethers.utils.formatEther(senderBalanceAfter.sub(senderBalanceBefore));
  const recipientChange = ethers.utils.formatEther(recipientBalanceAfter.sub(recipientBalanceBefore));
  
  console.log("\nBalance changes:");
  console.log("Sender: ", senderChange, "ETH (includes gas fees)");
  console.log("Recipient: +", recipientChange, "ETH");
  
  console.log("\n=== Transaction completed successfully ===");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });