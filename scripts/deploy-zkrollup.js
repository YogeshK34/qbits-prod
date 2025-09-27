const { ethers } = require("hardhat");

/**
 * Deploy the complete zkRollup infrastructure
 * 1. DilithiumVerifier - zkSNARK proof verification
 * 2. HybridQuantumWallet - Main wallet contract  
 * 3. QuantumBridge - L1 ↔ L2 bridge
 */
async function main() {
  console.log("🚀 Starting zkRollup Infrastructure Deployment");
  console.log("===============================================");
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log(`\n📍 Deploying with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.utils.formatEther(await deployer.getBalance())} ETH`);

  // 1. Deploy DilithiumVerifier
  console.log("\n🔐 Deploying DilithiumVerifier...");
  const DilithiumVerifier = await ethers.getContractFactory("DilithiumVerifier");
  const dilithiumVerifier = await DilithiumVerifier.deploy();
  await dilithiumVerifier.deployed();
  
  console.log(`✅ DilithiumVerifier deployed at: ${dilithiumVerifier.address}`);
  console.log(`🔗 Transaction hash: ${dilithiumVerifier.deployTransaction.hash}`);

  // 2. Deploy HybridQuantumWallet
  console.log("\n🔒 Deploying HybridQuantumWallet...");
  const HybridQuantumWallet = await ethers.getContractFactory("HybridQuantumWallet");
  const hybridWallet = await HybridQuantumWallet.deploy(dilithiumVerifier.address);
  await hybridWallet.deployed();
  
  console.log(`✅ HybridQuantumWallet deployed at: ${hybridWallet.address}`);
  console.log(`🔗 Transaction hash: ${hybridWallet.deployTransaction.hash}`);

  // 3. Deploy QuantumBridge
  console.log("\n🌉 Deploying QuantumBridge...");
  
  // Genesis state root for the bridge
  const genesisStateRoot = ethers.utils.keccak256(
    ethers.utils.toUtf8Bytes("quantum-bridge-genesis")
  );
  
  const QuantumBridge = await ethers.getContractFactory("QuantumBridge");
  const quantumBridge = await QuantumBridge.deploy(
    dilithiumVerifier.address,
    hybridWallet.address,
    genesisStateRoot
  );
  await quantumBridge.deployed();
  
  console.log(`✅ QuantumBridge deployed at: ${quantumBridge.address}`);
  console.log(`🔗 Transaction hash: ${quantumBridge.deployTransaction.hash}`);
  console.log(`🌱 Genesis State Root: ${genesisStateRoot}`);

  // 4. Verify deployments
  console.log("\n🔍 Verifying deployments...");
  
  try {
    // Test DilithiumVerifier
    const stats = await dilithiumVerifier.getStats();
    console.log(`📊 DilithiumVerifier stats: ${stats.individual} individual, ${stats.aggregated} aggregated proofs`);
    
    // Test HybridQuantumWallet
    const minSecurity = await hybridWallet.MIN_DILITHIUM_SECURITY();
    console.log(`🔐 HybridQuantumWallet min security level: ${minSecurity}`);
    
    // Test QuantumBridge
    const currentRoot = await quantumBridge.currentStateRoot();
    console.log(`🌉 QuantumBridge current state root: ${currentRoot}`);
    
    console.log("\n✅ All contracts deployed and verified successfully!");
    
  } catch (error) {
    console.error("\n❌ Verification failed:", error.message);
    throw error;
  }

  // 5. Output deployment summary
  console.log("\n📄 DEPLOYMENT SUMMARY");
  console.log("====================");
  console.log(`DilithiumVerifier:    ${dilithiumVerifier.address}`);
  console.log(`HybridQuantumWallet:  ${hybridWallet.address}`);
  console.log(`QuantumBridge:        ${quantumBridge.address}`);
  console.log(`Genesis State Root:   ${genesisStateRoot}`);
  console.log(`Deployer:             ${deployer.address}`);
  console.log(`Network:              ${hre.network.name}`);
  console.log(`Chain ID:             ${(await ethers.provider.getNetwork()).chainId}`);

  // 6. Save deployment addresses
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      DilithiumVerifier: {
        address: dilithiumVerifier.address,
        txHash: dilithiumVerifier.deployTransaction.hash
      },
      HybridQuantumWallet: {
        address: hybridWallet.address,
        txHash: hybridWallet.deployTransaction.hash
      },
      QuantumBridge: {
        address: quantumBridge.address,
        txHash: quantumBridge.deployTransaction.hash,
        genesisStateRoot: genesisStateRoot
      }
    }
  };

  // Write to file
  const fs = require('fs');
  const path = require('path');
  
  const deploymentFile = path.join(
    __dirname, 
    `../deployments/deployment-${hre.network.name}-${Date.now()}.json`
  );
  
  // Ensure deployments directory exists
  const deploymentsDir = path.dirname(deploymentFile);
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }
  
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);

  console.log("\n🎉 zkRollup infrastructure deployment complete!");
  console.log("🔗 Ready for integration testing and zkEVM deployment");
  
  return {
    dilithiumVerifier,
    hybridWallet,
    quantumBridge,
    deploymentInfo
  };
}

// Handle deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n💥 Deployment failed:", error);
    process.exit(1);
  });