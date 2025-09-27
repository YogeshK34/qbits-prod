#!/bin/bash

# Setup script for zkSync Era development environment
# This script installs all required dependencies for zkSync Era integration

echo "🚀 Setting up zkSync Era development environment"
echo "==============================================="

# Check Node.js version
echo -n "🔍 Checking Node.js version... "
node_version=$(node -v | cut -d'v' -f2)
min_version="16.0.0"
max_version="18.99.99"

# Check if node version is at least min_version
if [ "$(printf '%s\n' "$min_version" "$node_version" | sort -V | head -n1)" = "$min_version" ]; then
  # Check if node version is at most max_version
  if [ "$(printf '%s\n' "$max_version" "$node_version" | sort -V | head -n1)" = "$node_version" ]; then
    echo "✅ Node.js v$node_version (OK)"
  else
    echo "⚠️ Node.js v$node_version is too new (v16-v18 recommended)"
    echo "zkSync tooling works best with Node.js v16-v18"
    echo "Please consider using NVM to install Node.js v18:"
    echo "  nvm install 18"
    echo "  nvm use 18"
    
    # Ask user if they want to continue anyway
    read -p "Continue anyway? (y/N): " CONTINUE
    if [ "$CONTINUE" != "y" ] && [ "$CONTINUE" != "Y" ]; then
      exit 1
    fi
    echo "Continuing with Node.js v$node_version (not recommended)"
  fi
else
  echo "❌ Node.js v$node_version is too old"
  echo "Please install Node.js v16+ and try again"
  exit 1
fi

# Detect package manager (pnpm preferred, npm fallback)
if command -v pnpm &> /dev/null; then
  PKG_MANAGER="pnpm"
  echo "📦 Using pnpm as package manager"
else
  PKG_MANAGER="npm"
  echo "📦 Using npm as package manager (pnpm recommended for better performance)"
fi

# Install zkSync Era dependencies
echo -e "\n📥 Installing zkSync Era dependencies..."

if [ "$PKG_MANAGER" = "pnpm" ]; then
  pnpm add -D @matterlabs/hardhat-zksync-solc @matterlabs/hardhat-zksync-deploy @matterlabs/hardhat-zksync-verify zksync-web3 ethers@5.7.2
else
  npm install --save-dev @matterlabs/hardhat-zksync-solc @matterlabs/hardhat-zksync-deploy @matterlabs/hardhat-zksync-verify zksync-web3 ethers@5.7.2
fi

# Check installation success
if [ $? -ne 0 ]; then
  echo "❌ Failed to install dependencies"
  exit 1
else
  echo "✅ Dependencies installed successfully"
fi

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
  echo -e "\n📝 Creating .env file..."
  cat > .env << EOL
# zkSync Era Configuration
PRIVATE_KEY=
GOERLI_RPC_URL=
ZKSYNC_TESTNET_RPC_URL=https://testnet.era.zksync.dev

# Optional: For contract verification
ETHERSCAN_API_KEY=
VERIFY_CONTRACTS=false
EOL
  echo "✅ Created .env file (please fill in your private key and RPC URLs)"
else
  echo "ℹ️ .env file already exists, skipping"
fi

# Check if hardhat.config.js has zkSync configurations
if grep -q "zkSync" hardhat.config.js; then
  echo "✅ hardhat.config.js already contains zkSync configurations"
else
  echo "⚠️ Please ensure hardhat.config.js is properly configured for zkSync"
  echo "   Refer to ZKSYNC_ERA_INTEGRATION_GUIDE.md for configuration details"
fi

# Check for wasm integration
echo -e "\n🔍 Checking WebAssembly integration..."
if [ -f "./lib/hybrid-signature-wasm.js" ]; then
  echo "✅ WASM integration found"
else
  echo "⚠️ Warning: hybrid-signature-wasm.js not found"
  echo "   Make sure your WASM implementation is properly built"
fi

# Print final instructions
echo -e "\n🎉 zkSync Era development environment setup complete!"
echo -e "\nNext steps:"
echo "1. Edit .env file with your private key and RPC URLs"
echo "2. Run deployment: npx hardhat run scripts/deploy-zksync.js --network zkSyncTestnet"
echo "3. Run tests: npx hardhat run scripts/test-zksync-integration.js --network zkSyncTestnet"
echo -e "\nRefer to ZKSYNC_ERA_INTEGRATION_GUIDE.md for detailed instructions"