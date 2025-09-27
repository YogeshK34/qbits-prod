const { Wallet, utils } = require("zksync-web3");
const { Deployer } = require("@matterlabs/hardhat-zksync-deploy");
const ethers = require("ethers");
const hardhat = require("hardhat");

/**
 * Deploy the zkSync Era infrastructure for post-quantum wallet
 * 1. DilithiumVerifier - zkSNARK proof verification
 * 2. HybridQuantumWallet - Main wallet contract  
 * 3. QuantumBridge - L1 ↔ L2 bridge
 */
async function main() {
  console.log("🚀 Starting zkSync Era Infrastructure Deployment");
  console.log("===============================================");
  
  // Initialize the deployer
  const zkSyncProvider = new ethers.providers.JsonRpcProvider(hardhat.network.config.url);
  
  // Get wallet and deployer
  const privateKey = hardhat.network.config.accounts?.privateKey || 
    ethers.Wallet.fromMnemonic(hardhat.network.config.accounts.mnemonic).privateKey;
  
  const zkWallet = new Wallet(privateKey, zkSyncProvider);
  const deployer = new Deployer(hardhat, zkWallet);
  
  console.log(`\n📍 Deploying with account: ${zkWallet.address}`);
  console.log(`💰 Account balance: ${utils.formatEther(await zkWallet.getBalance())} ETH`);

  // 1. Deploy DilithiumVerifier
  console.log("\n🔐 Deploying DilithiumVerifier...");
  const dilithiumVerifier = await deployer.deploy("DilithiumVerifier");
  await dilithiumVerifier.deployed();
  
  console.log(`✅ DilithiumVerifier deployed at: ${dilithiumVerifier.address}`);
  console.log(`🔗 Transaction hash: ${dilithiumVerifier.deployTransaction.hash}`);

  // 2. Deploy HybridQuantumWallet
  console.log("\n🔒 Deploying HybridQuantumWallet...");
  const hybridWallet = await deployer.deploy("HybridQuantumWallet", [dilithiumVerifier.address]);
  await hybridWallet.deployed();
  
  console.log(`✅ HybridQuantumWallet deployed at: ${hybridWallet.address}`);
  console.log(`🔗 Transaction hash: ${hybridWallet.deployTransaction.hash}`);

  // 3. Deploy QuantumBridge
  console.log("\n🌉 Deploying QuantumBridge...");
  
  // Genesis state root for the bridge
  const genesisStateRoot = ethers.utils.keccak256(
    ethers.utils.toUtf8Bytes("quantum-bridge-genesis-zksync")
  );
  
  const quantumBridge = await deployer.deploy(
    "QuantumBridge", 
    [dilithiumVerifier.address, hybridWallet.address, genesisStateRoot]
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

  // 5. Optional: Verify contracts on zkSync Explorer
  if (process.env.VERIFY_CONTRACTS) {
    console.log("\n🔎 Verifying contracts on zkSync Explorer...");
    
    try {
      // Verify DilithiumVerifier
      await hardhat.run("verify:verify", {
        address: dilithiumVerifier.address,
        constructorArguments: [],
      });
      
      // Verify HybridQuantumWallet
      await hardhat.run("verify:verify", {
        address: hybridWallet.address,
        constructorArguments: [dilithiumVerifier.address],
      });
      
      // Verify QuantumBridge
      await hardhat.run("verify:verify", {
        address: quantumBridge.address,
        constructorArguments: [dilithiumVerifier.address, hybridWallet.address, genesisStateRoot],
      });
      
      console.log("✅ Contracts verified on explorer");
    } catch (error) {
      console.warn("⚠️ Contract verification failed:", error.message);
      console.warn("You can verify contracts manually after deployment");
    }
  }

  // 6. Output deployment summary
  console.log("\n📄 DEPLOYMENT SUMMARY");
  console.log("====================");
  console.log(`DilithiumVerifier:    ${dilithiumVerifier.address}`);
  console.log(`HybridQuantumWallet:  ${hybridWallet.address}`);
  console.log(`QuantumBridge:        ${quantumBridge.address}`);
  console.log(`Genesis State Root:   ${genesisStateRoot}`);
  console.log(`Deployer:             ${zkWallet.address}`);
  console.log(`Network:              ${hardhat.network.name} (zkSync Era)`);
  console.log(`Chain ID:             ${hardhat.network.config.chainId}`);

  // 7. Save deployment addresses
  const deploymentInfo = {
    network: hardhat.network.name,
    chainId: hardhat.network.config.chainId,
    deployer: zkWallet.address,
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
    `../deployments/deployment-zksync-${hardhat.network.name}-${Date.now()}.json`
  );
  
  // Ensure deployments directory exists
  const deploymentsDir = path.dirname(deploymentFile);
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }
  
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);

  console.log("\n🎉 zkSync Era infrastructure deployment complete!");
  console.log("🔗 Ready for integration testing");
  
  return {
    dilithiumVerifier,
    hybridWallet,
    quantumBridge,
    deploymentInfo
  };
}

// Handle deployment
module.exports = main;

// Execute directly if script is run directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("\n💥 Deployment failed:", error);
      process.exit(1);
    });
}