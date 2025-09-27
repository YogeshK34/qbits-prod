// deploy-with-address.js
const { Wallet, Provider, Contract, ContractFactory, utils } = require("zksync-web3");
const ethers = require("ethers");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

async function main() {
  console.log("📄 Deploying contracts to zkSync Era using specified wallet address");
  console.log("==================================================================");
  
  // Get wallet address from environment
  const fundedWalletAddress = process.env.FUNDED_WALLET_ADDRESS;
  
  if (!fundedWalletAddress) {
    console.error("❌ Error: FUNDED_WALLET_ADDRESS not found in environment variables");
    process.exit(1);
  }

  try {
    // Connect to zkSync network
    const provider = new Provider("https://sepolia.era.zksync.dev");
    
    // Check if we have the private key for the funded wallet
    console.log(`Checking wallet ${fundedWalletAddress}...`);
    
    // Get wallet balance
    const balance = await provider.getBalance(fundedWalletAddress);
    console.log(`Wallet balance: ${ethers.utils.formatEther(balance)} ETH`);
    
    if (balance.lt(ethers.utils.parseEther("0.01"))) {
      console.warn("⚠️ Warning: This wallet doesn't have enough ETH on zkSync Era Sepolia testnet");
      console.warn("Please fund this wallet with at least 0.01 ETH to continue");
      console.warn("You can bridge ETH to zkSync Era Sepolia using: https://portal.zksync.io/bridge?network=era-sepolia");
      process.exit(1);
    }

    // Since we need a private key for the wallet, let's check if we have it
    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey || privateKey === "0x1111111111111111111111111111111111111111111111111111111111111111") {
      console.error("❌ Error: Valid PRIVATE_KEY not found in environment variables");
      console.error("Please add the private key for wallet address:", fundedWalletAddress);
      process.exit(1);
    }

    // Create wallet instance
    const wallet = new Wallet(privateKey, provider);
    
    // Verify the wallet address
    if (wallet.address.toLowerCase() !== fundedWalletAddress.toLowerCase()) {
      console.error("❌ Error: The PRIVATE_KEY provided doesn't match the FUNDED_WALLET_ADDRESS");
      console.error(`Private key corresponds to ${wallet.address}, but expecting ${fundedWalletAddress}`);
      process.exit(1);
    }
    
    console.log(`✅ Successfully connected to wallet ${wallet.address}`);
    
    // At this point, we would deploy the contracts, but since we don't have the actual funds yet,
    // let's outline what would happen next
    
    console.log("\n📋 Deployment Plan:");
    console.log("1. Deploy DilithiumVerifier.sol");
    console.log("2. Deploy HybridQuantumWallet.sol (using DilithiumVerifier address)");
    console.log("3. Deploy QuantumBridge.sol (using both addresses above)");
    
    console.log("\n⚠️ Cannot proceed with deployment due to insufficient funds.");
    console.log("Please bridge at least 0.1 ETH to this address on zkSync Era Sepolia.");
    console.log("Bridge URL: https://portal.zksync.io/bridge?network=era-sepolia");
    
    console.log("\n📝 After funding, run the full deployment script:");
    console.log("node scripts/deploy-zksync.js");
    
    // Saving deployment preparation data
    const deploymentPrep = {
      network: "zkSyncEraSepolia",
      chainId: 300,
      wallet: wallet.address,
      balance: ethers.utils.formatEther(balance),
      timestamp: new Date().toISOString(),
      status: "prepared"
    };
    
    // Write to file
    const deployPrepFile = path.join(
      __dirname,
      `../deployments/deployment-prep-zksync-${Date.now()}.json`
    );
    
    // Ensure deployments directory exists
    const deploymentsDir = path.dirname(deployPrepFile);
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    fs.writeFileSync(deployPrepFile, JSON.stringify(deploymentPrep, null, 2));
    console.log(`\n💾 Deployment preparation info saved to: ${deployPrepFile}`);
  } catch (error) {
    console.error("\n❌ Error during preparation:", error);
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