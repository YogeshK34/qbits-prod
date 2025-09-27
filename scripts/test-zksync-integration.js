const { Wallet, utils, Contract } = require("zksync-web3");
const { Deployer } = require("@matterlabs/hardhat-zksync-deploy");
const ethers = require("ethers");
const hardhat = require("hardhat");
const fs = require('fs');
const path = require('path');
const assert = require('assert').strict;
const { generateHybridKeys, generateHybridSignature, generateZkProof } = require('../lib/hybrid-signature-wasm');

/**
 * Test the zkSync Era implementation of the post-quantum wallet infrastructure
 * This test script:
 * 1. Deploys all contracts if not deployed
 * 2. Tests key generation
 * 3. Tests transaction signing and verification
 * 4. Tests bridge operations 
 */
async function main() {
  console.log("🧪 Running zkSync Era Integration Tests");
  console.log("=====================================");
  
  // Initialize the zkSync provider
  const zkSyncProvider = new ethers.providers.JsonRpcProvider(hardhat.network.config.url);
  
  // Get wallet and deployer
  const privateKey = hardhat.network.config.accounts?.privateKey || 
    ethers.Wallet.fromMnemonic(hardhat.network.config.accounts.mnemonic).privateKey;
    
  const zkWallet = new Wallet(privateKey, zkSyncProvider);
  const deployer = new Deployer(hardhat, zkWallet);
  
  console.log(`\n📍 Testing with account: ${zkWallet.address}`);
  console.log(`💰 Account balance: ${utils.formatEther(await zkWallet.getBalance())} ETH`);
  
  // ========================
  // 1. CONTRACT DEPLOYMENT OR LOADING
  // ========================
  
  console.log("\n🔄 Looking for existing deployment or deploying contracts...");
  
  // Try to find the most recent deployment file for the current network
  const deploymentsDir = path.join(__dirname, '../deployments');
  let contractAddresses;
  
  try {
    const deploymentFiles = fs.readdirSync(deploymentsDir)
      .filter(file => file.includes(`zksync-${hardhat.network.name}`))
      .sort()
      .reverse(); // Get most recent first
      
    if (deploymentFiles.length > 0) {
      const deploymentData = JSON.parse(
        fs.readFileSync(path.join(deploymentsDir, deploymentFiles[0]))
      );
      contractAddresses = {
        dilithiumVerifier: deploymentData.contracts.DilithiumVerifier.address,
        hybridWallet: deploymentData.contracts.HybridQuantumWallet.address,
        quantumBridge: deploymentData.contracts.QuantumBridge.address
      };
      console.log(`✅ Found existing deployment: ${deploymentFiles[0]}`);
    } else {
      throw new Error("No deployment found");
    }
  } catch (error) {
    console.log(`ℹ️ No existing deployment found, deploying new contracts...`);
    
    // Deploy contracts using the deployment script
    const deploy = require('./deploy-zksync');
    const deployment = await deploy();
    
    contractAddresses = {
      dilithiumVerifier: deployment.dilithiumVerifier.address,
      hybridWallet: deployment.hybridWallet.address,
      quantumBridge: deployment.quantumBridge.address
    };
  }
  
  // Connect to deployed contracts
  console.log("\n🔌 Connecting to deployed contracts...");
  
  // Get contract artifacts
  const DilithiumVerifier = await hardhat.artifacts.readArtifact("DilithiumVerifier");
  const HybridQuantumWallet = await hardhat.artifacts.readArtifact("HybridQuantumWallet");
  const QuantumBridge = await hardhat.artifacts.readArtifact("QuantumBridge");
  
  const dilithiumVerifier = new Contract(
    contractAddresses.dilithiumVerifier,
    DilithiumVerifier.abi,
    zkWallet
  );
  
  const hybridWallet = new Contract(
    contractAddresses.hybridWallet,
    HybridQuantumWallet.abi,
    zkWallet
  );
  
  const quantumBridge = new Contract(
    contractAddresses.quantumBridge,
    QuantumBridge.abi,
    zkWallet
  );
  
  console.log(`✅ Connected to DilithiumVerifier at ${dilithiumVerifier.address}`);
  console.log(`✅ Connected to HybridQuantumWallet at ${hybridWallet.address}`);
  console.log(`✅ Connected to QuantumBridge at ${quantumBridge.address}`);
  
  // ========================
  // 2. TEST KEY GENERATION
  // ========================
  
  console.log("\n🔑 Testing key generation...");
  
  try {
    console.log("Generating new hybrid key pair...");
    const { ethAddress, ethPrivateKey, dilithiumPk, dilithiumSk } = await generateHybridKeys();
    
    console.log(`✅ Generated hybrid keys successfully:`);
    console.log(`📍 ETH Address: ${ethAddress}`);
    console.log(`🔐 Dilithium PK: ${dilithiumPk.slice(0, 20)}... (${dilithiumPk.length} bytes)`);
    
    // Register the wallet if not already
    const isRegistered = await hybridWallet.isRegistered(ethAddress);
    
    if (!isRegistered) {
      console.log(`\n📝 Registering new wallet address: ${ethAddress}...`);
      
      const tx = await hybridWallet.registerWallet(
        ethAddress,
        dilithiumPk,
        { gasLimit: 500000 }
      );
      
      await tx.wait();
      console.log(`✅ Wallet registered successfully, tx: ${tx.hash}`);
    } else {
      console.log(`ℹ️ Wallet already registered: ${ethAddress}`);
    }
    
    // Verify registration
    const storedPk = await hybridWallet.getDilithiumPublicKey(ethAddress);
    assert.strictEqual(storedPk, dilithiumPk, "Stored public key doesn't match");
    
    console.log("✅ Key registration test passed!");
    
    // Save generated keys for the next tests
    const testWallet = {
      ethAddress,
      ethPrivateKey,
      dilithiumPk,
      dilithiumSk
    };
    
    // ========================
    // 3. TEST TRANSACTION SIGNING AND VERIFICATION
    // ========================
    
    console.log("\n🔏 Testing transaction signing and verification...");
    
    // Create a test transaction
    const testTx = {
      to: ethers.Wallet.createRandom().address,
      value: ethers.utils.parseEther("0.001"),
      data: "0x", 
      nonce: 1
    };
    
    const txHash = ethers.utils.keccak256(
      ethers.utils.defaultAbiCoder.encode(
        ["address", "uint256", "bytes", "uint256"],
        [testTx.to, testTx.value, testTx.data, testTx.nonce]
      )
    );
    
    console.log(`📝 Created test transaction with hash: ${txHash}`);
    
    // Generate hybrid signature
    console.log("🔏 Generating hybrid signature...");
    const hybridSignature = await generateHybridSignature(
      txHash,
      ethPrivateKey,
      dilithiumSk
    );
    
    console.log(`✅ Generated hybrid signature: ${hybridSignature.slice(0, 20)}... (${hybridSignature.length} bytes)`);
    
    // Generate zkSNARK proof for Dilithium signature
    console.log("🔎 Generating zkSNARK proof...");
    const { proof, publicSignals } = await generateZkProof(
      dilithiumPk,
      txHash,
      hybridSignature.dilithiumSignature
    );
    
    console.log(`✅ Generated zkSNARK proof`);
    
    // Verify signature on-chain
    console.log("\n🧪 Testing on-chain signature verification...");
    
    // First verify the zkSNARK proof
    console.log("🔍 Verifying zkSNARK proof...");
    const proofVerification = await dilithiumVerifier.verifyProof(
      proof,
      publicSignals,
      { gasLimit: 500000 }
    );
    
    console.log(`✅ Proof verification result: ${proofVerification}`);
    assert.strictEqual(proofVerification, true, "Proof verification failed");
    
    // Then verify the full hybrid signature through the wallet contract
    console.log("🔍 Verifying hybrid signature...");
    const signatureVerification = await hybridWallet.verifyHybridSignature(
      ethAddress,
      txHash,
      hybridSignature.ecdsaSignature,
      proof,
      publicSignals,
      { gasLimit: 500000 }
    );
    
    console.log(`✅ Hybrid signature verification result: ${signatureVerification}`);
    assert.strictEqual(signatureVerification, true, "Hybrid signature verification failed");
    
    console.log("✅ Transaction signing and verification test passed!");
    
    // ========================
    // 4. TEST BRIDGE OPERATIONS
    // ========================
    
    console.log("\n🌉 Testing bridge operations...");
    
    // Test deposit operation
    console.log("💸 Testing deposit operation...");
    const depositAmount = ethers.utils.parseEther("0.001");
    
    const depositTx = await quantumBridge.deposit(
      testWallet.ethAddress,
      {
        value: depositAmount,
        gasLimit: 500000
      }
    );
    
    await depositTx.wait();
    console.log(`✅ Deposit transaction completed: ${depositTx.hash}`);
    
    // Check balance in bridge contract
    const bridgeBalance = await quantumBridge.balances(testWallet.ethAddress);
    console.log(`💰 Bridge balance for address ${testWallet.ethAddress}: ${ethers.utils.formatEther(bridgeBalance)} ETH`);
    assert(bridgeBalance.gte(depositAmount), "Bridge balance does not match deposit amount");
    
    // Test withdrawal initialization
    console.log("\n💸 Testing withdrawal initiation...");
    
    // Create withdrawal request
    const withdrawalAmount = ethers.utils.parseEther("0.0005");
    const withdrawalData = ethers.utils.defaultAbiCoder.encode(
      ["address", "uint256"],
      [testWallet.ethAddress, withdrawalAmount]
    );
    
    const withdrawalHash = ethers.utils.keccak256(withdrawalData);
    console.log(`📝 Created withdrawal request with hash: ${withdrawalHash}`);
    
    // Generate hybrid signature for withdrawal
    console.log("🔏 Generating hybrid signature for withdrawal...");
    const withdrawalSignature = await generateHybridSignature(
      withdrawalHash,
      testWallet.ethPrivateKey,
      testWallet.dilithiumSk
    );
    
    // Generate zkSNARK proof for Dilithium signature
    console.log("🔎 Generating zkSNARK proof for withdrawal...");
    const withdrawalZkProof = await generateZkProof(
      testWallet.dilithiumPk,
      withdrawalHash,
      withdrawalSignature.dilithiumSignature
    );
    
    // Initiate withdrawal
    const withdrawTx = await quantumBridge.initiateWithdrawal(
      testWallet.ethAddress,
      withdrawalAmount,
      withdrawalSignature.ecdsaSignature,
      withdrawalZkProof.proof,
      withdrawalZkProof.publicSignals,
      { gasLimit: 500000 }
    );
    
    await withdrawTx.wait();
    console.log(`✅ Withdrawal initiated: ${withdrawTx.hash}`);
    
    // Verify withdrawal status
    const pendingWithdrawal = await quantumBridge.pendingWithdrawals(withdrawalHash);
    console.log(`✅ Pending withdrawal amount: ${ethers.utils.formatEther(pendingWithdrawal.amount)} ETH`);
    assert.strictEqual(pendingWithdrawal.recipient, testWallet.ethAddress, "Withdrawal recipient mismatch");
    assert(pendingWithdrawal.amount.eq(withdrawalAmount), "Withdrawal amount mismatch");
    
    console.log("✅ Bridge operations test passed!");
    
    // ========================
    // 5. TEST RESULTS
    // ========================
    
    console.log("\n🎯 All zkSync Era Integration Tests Passed! ✅");
    console.log("=====================================");
    console.log(`DilithiumVerifier:    ${dilithiumVerifier.address}`);
    console.log(`HybridQuantumWallet:  ${hybridWallet.address}`);
    console.log(`QuantumBridge:        ${quantumBridge.address}`);
    console.log(`Test Wallet Address:  ${testWallet.ethAddress}`);
    
    return {
      success: true,
      contractAddresses,
      testWallet
    };
    
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    console.error(error.stack);
    return {
      success: false,
      error: error.message
    };
  }
}

// Execute if run directly
if (require.main === module) {
  main()
    .then((results) => {
      if (results.success) {
        process.exit(0);
      } else {
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error("\n💥 Test execution failed:", error);
      process.exit(1);
    });
}

module.exports = main;