#!/bin/bash

# Full deployment script for zkSync Era integration
# This script handles:
# 1. Environment setup
# 2. Contract deployment
# 3. Verification (if enabled)
# 4. Integration testing

set -e # Exit on error

echo "🚀 Starting zkSync Era Deployment Process"
echo "========================================"

# Check if we're in the right directory
if [ ! -f "hardhat.config.js" ]; then
  echo "❌ Error: Run this script from the project root"
  exit 1
fi

# 1. Source .env file if it exists
if [ -f ".env" ]; then
  echo "📝 Loading environment variables from .env"
  export $(grep -v '^#' .env | xargs)
fi

# 2. Check required environment variables
echo "🔍 Checking required environment variables..."
MISSING_VARS=false

if [ -z "$PRIVATE_KEY" ]; then
  echo "❌ Missing PRIVATE_KEY in environment variables"
  MISSING_VARS=true
fi

if [ -z "$ZKSYNC_TESTNET_RPC_URL" ]; then
  echo "❌ Missing ZKSYNC_TESTNET_RPC_URL in environment variables"
  MISSING_VARS=true
else
  echo "✅ ZKSYNC_TESTNET_RPC_URL found"
fi

if [ "$MISSING_VARS" = true ]; then
  echo "Please set missing environment variables in .env file or export them directly"
  exit 1
fi

# 3. Check dependencies
echo -e "\n📦 Checking zkSync dependencies..."
if ! npx hardhat help | grep -q "zksync"; then
  echo "❌ zkSync plugins not found, running setup script..."
  ./scripts/setup-zksync.sh
else
  echo "✅ zkSync dependencies found"
fi

# 4. Select network
echo -e "\n🌐 Select deployment network:"
echo "1. zkSync Era Testnet (default)"
echo "2. zkSync Era Mainnet (production)"
read -p "Select option [1]: " NETWORK_OPTION

if [ -z "$NETWORK_OPTION" ] || [ "$NETWORK_OPTION" = "1" ]; then
  NETWORK="zkSyncTestnet"
  echo "Selected: zkSync Era Testnet"
elif [ "$NETWORK_OPTION" = "2" ]; then
  NETWORK="zkSyncMainnet"
  echo "Selected: zkSync Era Mainnet"
  
  # Confirm mainnet deployment
  read -p "⚠️ WARNING: This will deploy to MAINNET using REAL FUNDS. Continue? (y/N): " CONFIRM
  if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
    echo "Deployment canceled"
    exit 0
  fi
else
  echo "Invalid option, using default: zkSync Era Testnet"
  NETWORK="zkSyncTestnet"
fi

# 5. Check balance
echo -e "\n💰 Checking wallet balance..."
BALANCE_CHECK=$(npx hardhat run --network $NETWORK scripts/check-balance.js 2>/dev/null || echo "error")

if [ "$BALANCE_CHECK" = "error" ] || echo "$BALANCE_CHECK" | grep -q "insufficient funds"; then
  echo "❌ Insufficient funds or error checking balance"
  echo "Please make sure your wallet has ETH on $NETWORK"
  exit 1
else
  echo "$BALANCE_CHECK"
  echo "✅ Wallet has sufficient funds"
fi

# 6. Run WASM checks
echo -e "\n🧩 Verifying WASM modules..."
if [ ! -f "./lib/hybrid-signature-wasm.js" ]; then
  echo "❌ hybrid-signature-wasm.js not found"
  echo "Please build WASM modules first"
  exit 1
fi

# Check if WASM functions are available
NODE_CHECK=$(node -e "const { generateHybridKeys } = require('./lib/hybrid-signature-wasm.js'); console.log('WASM_CHECK_OK');" 2>/dev/null || echo "error")

if [ "$NODE_CHECK" != "WASM_CHECK_OK" ]; then
  echo "❌ WASM module check failed"
  echo "Please rebuild WASM modules"
  exit 1
else
  echo "✅ WASM modules verified"
fi

# 7. Deploy contracts
echo -e "\n📄 Deploying contracts to $NETWORK..."
npx hardhat run scripts/deploy-zksync.js --network $NETWORK

if [ $? -ne 0 ]; then
  echo "❌ Deployment failed"
  exit 1
fi

# 8. Verify contracts if enabled
if [ "$VERIFY_CONTRACTS" = "true" ] || [ "$VERIFY_CONTRACTS" = "1" ]; then
  echo -e "\n🔍 Verifying contracts on zkSync Explorer..."
  
  # Get latest deployment file
  LATEST_DEPLOYMENT=$(ls -t deployments/deployment-zksync-$NETWORK-* | head -1)
  
  if [ -z "$LATEST_DEPLOYMENT" ]; then
    echo "❌ No deployment file found"
  else
    echo "📝 Using deployment: $LATEST_DEPLOYMENT"
    
    # Extract contract addresses
    DILITHIUM_VERIFIER=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.DilithiumVerifier.address')
    HYBRID_WALLET=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.HybridQuantumWallet.address')
    QUANTUM_BRIDGE=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.QuantumBridge.address')
    
    echo "Verifying DilithiumVerifier at $DILITHIUM_VERIFIER..."
    npx hardhat verify --network $NETWORK $DILITHIUM_VERIFIER
    
    echo "Verifying HybridQuantumWallet at $HYBRID_WALLET..."
    npx hardhat verify --network $NETWORK $HYBRID_WALLET $DILITHIUM_VERIFIER
    
    echo "Verifying QuantumBridge at $QUANTUM_BRIDGE..."
    GENESIS_ROOT=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.QuantumBridge.genesisStateRoot')
    npx hardhat verify --network $NETWORK $QUANTUM_BRIDGE $DILITHIUM_VERIFIER $HYBRID_WALLET $GENESIS_ROOT
  fi
fi

# 9. Run integration tests
echo -e "\n🧪 Running integration tests..."
read -p "Run integration tests? (Y/n): " RUN_TESTS

if [ -z "$RUN_TESTS" ] || [ "$RUN_TESTS" = "y" ] || [ "$RUN_TESTS" = "Y" ]; then
  npx hardhat run scripts/test-zksync-integration.js --network $NETWORK
  
  if [ $? -ne 0 ]; then
    echo "❌ Integration tests failed"
    exit 1
  fi
else
  echo "Skipping tests"
fi

# 10. Final summary
echo -e "\n✅ zkSync Era Deployment Complete!"
echo "========================================"

# Get latest deployment file for summary
LATEST_DEPLOYMENT=$(ls -t deployments/deployment-zksync-$NETWORK-* | head -1)

if [ -n "$LATEST_DEPLOYMENT" ]; then
  echo "📝 Deployment summary:"
  echo "Network: $NETWORK"
  echo "Deployment file: $LATEST_DEPLOYMENT"
  
  # Extract and display contract addresses
  DILITHIUM_VERIFIER=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.DilithiumVerifier.address')
  HYBRID_WALLET=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.HybridQuantumWallet.address')
  QUANTUM_BRIDGE=$(cat $LATEST_DEPLOYMENT | jq -r '.contracts.QuantumBridge.address')
  
  echo "DilithiumVerifier: $DILITHIUM_VERIFIER"
  echo "HybridQuantumWallet: $HYBRID_WALLET"
  echo "QuantumBridge: $QUANTUM_BRIDGE"
fi

echo -e "\nNext steps:"
echo "1. Integrate with frontend wallet interface"
echo "2. Monitor contract operations"
echo "3. Perform security audits"
echo "4. Refer to ZKSYNC_ERA_INTEGRATION_GUIDE.md for further details"