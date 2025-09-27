// deploy-hello-zksync.js
const { Wallet, Provider, utils } = require("zksync-web3");
const ethers = require("ethers");
const hardhat = require("hardhat");
require("dotenv").config();

async function main() {
  console.log("Deploying HelloZkSync contract to zkSync Era...");
  
  // Get private key from environment
  const privateKey = process.env.PRIVATE_KEY;
  
  if (!privateKey) {
    console.error("❌ Error: PRIVATE_KEY not found in environment variables");
    process.exit(1);
  }
  
  // Connect to zkSync network
  const provider = new Provider(process.env.ZKSYNC_TESTNET_RPC_URL || "https://sepolia.era.zksync.dev");
  const wallet = new Wallet(privateKey, provider);
  
  console.log(`Deploying from address: ${wallet.address}`);
  
  // Get wallet balance
  const balance = await wallet.getBalance();
  console.log(`Wallet balance: ${ethers.utils.formatEther(balance)} ETH`);
  
  // Compile the contract
  console.log("Compiling the contract...");
  await hardhat.run("compile");
  
  // Deploy using ethers directly since we're having issues with zkSync plugins
  const HelloZkSyncFactory = await hardhat.ethers.getContractFactory("HelloZkSync");
  
  console.log("Deploying contract...");
  const helloContract = await HelloZkSyncFactory.deploy("Hello from zkSync Era!");
  
  console.log(`Deployment transaction sent: ${helloContract.deployTransaction.hash}`);
  console.log("Waiting for confirmation...");
  
  await helloContract.deployed();
  
  console.log(`✅ Contract deployed at: ${helloContract.address}`);
  
  // Interact with the contract
  console.log("\nInteracting with the contract:");
  
  const message = await helloContract.getMessage();
  console.log(`Initial message: ${message}`);
  
  console.log("Updating message...");
  const tx = await helloContract.updateMessage("zkSync Era is awesome!");
  await tx.wait();
  
  const newMessage = await helloContract.getMessage();
  console.log(`Updated message: ${newMessage}`);
  
  console.log("\n✅ Deployment and interaction complete!");
  return helloContract.address;
}

// Execute if run directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Error during deployment:", error);
      process.exit(1);
    });
}

module.exports = main;
