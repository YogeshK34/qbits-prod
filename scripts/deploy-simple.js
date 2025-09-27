// deploy-simple.js
const { Wallet, Provider, Contract, ContractFactory } = require("zksync-web3");
const ethers = require("ethers");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

async function main() {
  console.log("Deploying HelloZkSync contract to zkSync Era using simplified approach...");
  
  // Get private key from environment
  const privateKey = process.env.PRIVATE_KEY;
  
  if (!privateKey) {
    console.error("❌ Error: PRIVATE_KEY not found in environment variables");
    process.exit(1);
  }
  
  try {
    // Connect to zkSync network
    const provider = new Provider("https://sepolia.era.zksync.dev");
    const wallet = new Wallet(privateKey, provider);
    
    console.log(`Deploying from address: ${wallet.address}`);
    
    // Get wallet balance
    const balance = await wallet.getBalance();
    console.log(`Wallet balance: ${ethers.utils.formatEther(balance)} ETH`);
    
    if (balance.lt(ethers.utils.parseEther("0.001"))) {
      console.warn("⚠️ Warning: Low balance, deployment might fail");
    }
    
    // Load contract artifacts
    const contractPath = path.join(__dirname, "../artifacts/contracts/HelloZkSync.sol/HelloZkSync.json");
    if (!fs.existsSync(contractPath)) {
      console.error("❌ Contract artifacts not found. Please compile first with: npx hardhat compile");
      process.exit(1);
    }
    
    const contractArtifact = JSON.parse(fs.readFileSync(contractPath));
    
    // Create contract factory
    const factory = new ContractFactory(
      contractArtifact.abi,
      contractArtifact.bytecode,
      wallet
    );
    
    // Deploy contract
    console.log("Deploying contract...");
    const initialMessage = "Hello from zkSync Era!";
    
    const deploymentTx = await factory.deploy(initialMessage);
    
    // Wait for deployment to complete
    console.log(`Transaction hash: ${deploymentTx.hash}`);
    console.log("Waiting for deployment confirmation...");
    
    const contract = await deploymentTx.deployed();
    
    console.log(`✅ Contract deployed at: ${contract.address}`);
    
    // Interact with the contract
    console.log("\nInteracting with the contract:");
    
    const message = await contract.getMessage();
    console.log(`Initial message: ${message}`);
    
    console.log("Updating message...");
    const tx = await contract.updateMessage("zkSync Era is awesome!");
    await tx.wait();
    
    const newMessage = await contract.getMessage();
    console.log(`Updated message: ${newMessage}`);
    
    console.log("\n✅ Deployment and interaction complete!");
    return contract.address;
  } catch (error) {
    console.error("❌ Error during deployment:", error);
    throw error;
  }
}

// Execute if run directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = main;
