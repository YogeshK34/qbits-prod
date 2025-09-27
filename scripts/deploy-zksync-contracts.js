// api/deploy-zksync-contracts.js - Can be adapted for Next.js API route
const { Wallet, Provider, utils } = require("zksync-web3");
const ethers = require("ethers");
const fs = require("fs");
const path = require("path");

/**
 * Deploy contracts to zkSync Era
 * 
 * @param {string} privateKey - The private key for the wallet
 * @param {string} walletAddress - The wallet address (for verification)
 * @returns {Promise<Object>} Deployment information
 */
async function deployContracts(privateKey, walletAddress) {
  if (!privateKey || !walletAddress) {
    throw new Error("Private key and wallet address are required");
  }

  console.log("🚀 Starting zkSync Era Contract Deployment");
  console.log("======================================");

  try {
    // Connect to zkSync network
    const provider = new Provider("https://sepolia.era.zksync.dev");
    const wallet = new Wallet(privateKey, provider);
    
    // Verify the wallet address
    if (wallet.address.toLowerCase() !== walletAddress.toLowerCase()) {
      throw new Error(`Wallet address mismatch. Expected ${walletAddress}, got ${wallet.address}`);
    }
    
    console.log(`Deploying from address: ${wallet.address}`);
    
    // Check balance
    const balance = await wallet.getBalance();
    console.log(`Wallet balance: ${ethers.utils.formatEther(balance)} ETH`);
    
    if (balance.lt(ethers.utils.parseEther("0.01"))) {
      throw new Error("Insufficient balance for deployment. Need at least 0.01 ETH");
    }
    
    // Deployment results
    const deploymentInfo = {
      network: "zkSyncEraSepolia",
      deployedBy: wallet.address,
      timestamp: new Date().toISOString(),
      contracts: {}
    };
    
    // 1. Deploy DilithiumVerifier
    console.log("\n📦 Deploying DilithiumVerifier...");
    const verifierArtifact = loadArtifact("DilithiumVerifier");
    const verifierFactory = new ethers.ContractFactory(
      verifierArtifact.abi, 
      verifierArtifact.bytecode,
      wallet
    );
    
    const verifier = await verifierFactory.deploy();
    await verifier.deployed();
    
    console.log(`✅ DilithiumVerifier deployed at: ${verifier.address}`);
    deploymentInfo.contracts.DilithiumVerifier = {
      address: verifier.address,
      txHash: verifier.deployTransaction.hash
    };
    
    // 2. Deploy HybridQuantumWallet
    console.log("\n📦 Deploying HybridQuantumWallet...");
    const walletArtifact = loadArtifact("HybridQuantumWallet");
    const walletFactory = new ethers.ContractFactory(
      walletArtifact.abi,
      walletArtifact.bytecode,
      wallet
    );
    
    const hybridWallet = await walletFactory.deploy(verifier.address);
    await hybridWallet.deployed();
    
    console.log(`✅ HybridQuantumWallet deployed at: ${hybridWallet.address}`);
    deploymentInfo.contracts.HybridQuantumWallet = {
      address: hybridWallet.address,
      txHash: hybridWallet.deployTransaction.hash,
      constructorArgs: [verifier.address]
    };
    
    // 3. Deploy QuantumBridge
    console.log("\n📦 Deploying QuantumBridge...");
    const bridgeArtifact = loadArtifact("QuantumBridge");
    const bridgeFactory = new ethers.ContractFactory(
      bridgeArtifact.abi,
      bridgeArtifact.bytecode,
      wallet
    );
    
    // For the bridge, we need a genesis state root - generate a simple one for demo purposes
    const genesisRoot = "0x" + "0".repeat(64); // Replace with actual genesis root in production
    
    const bridge = await bridgeFactory.deploy(verifier.address, hybridWallet.address, genesisRoot);
    await bridge.deployed();
    
    console.log(`✅ QuantumBridge deployed at: ${bridge.address}`);
    deploymentInfo.contracts.QuantumBridge = {
      address: bridge.address,
      txHash: bridge.deployTransaction.hash,
      constructorArgs: [verifier.address, hybridWallet.address, genesisRoot],
      genesisStateRoot: genesisRoot
    };
    
    // Save deployment info
    const deploymentFile = path.join(
      __dirname,
      `../deployments/deployment-zksync-${Date.now()}.json`
    );
    
    // Ensure deployments directory exists
    const deploymentsDir = path.dirname(deploymentFile);
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);
    
    return deploymentInfo;
  } catch (error) {
    console.error("❌ Deployment failed:", error);
    throw error;
  }
}

/**
 * Load contract artifact
 * @param {string} contractName - Name of the contract
 * @returns {Object} Contract artifact with ABI and bytecode
 */
function loadArtifact(contractName) {
  const artifactPath = path.join(
    __dirname,
    `../artifacts/contracts/${contractName}.sol/${contractName}.json`
  );
  
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Artifact for ${contractName} not found at ${artifactPath}`);
  }
  
  return JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
}

/**
 * CLI entry point
 */
async function main() {
  require('dotenv').config();
  
  const privateKey = process.env.PRIVATE_KEY;
  const walletAddress = process.env.FUNDED_WALLET_ADDRESS || '0xA04F0926602D60af4Fc35259AE462209C5CDb625';
  
  if (!privateKey || privateKey === "0x1111111111111111111111111111111111111111111111111111111111111111") {
    console.error("❌ Error: Valid PRIVATE_KEY not found in environment variables");
    process.exit(1);
  }
  
  if (!walletAddress) {
    console.error("❌ Error: FUNDED_WALLET_ADDRESS not found in environment variables");
    process.exit(1);
  }
  
  try {
    await deployContracts(privateKey, walletAddress);
    console.log("\n✨ All contracts deployed successfully!");
  } catch (error) {
    console.error("\n❌ Deployment failed:", error.message);
    process.exit(1);
  }
}

// Run main if called directly
if (require.main === module) {
  main();
}

module.exports = { deployContracts };