# zkSync Era Integration Help Guide

## Current Status

We've successfully configured the environment for zkSync Era integration and connected to the zkSync Era Sepolia testnet. We've confirmed your wallet address `0x19E7E376E7C213B7E7e7e46cc70A5dD086DAff2A` has a small amount of ETH (0.000003846025 ETH).

## Critical Issue: Insufficient Funds

The main blocker right now is insufficient funds on zkSync Era. You need at least 0.01 ETH to deploy contracts.

## Step-by-Step Integration Guide

### Step 1: Fund Your Account

1. **Get Sepolia ETH**:
   - Visit https://sepoliafaucet.com/ or https://sepolia-faucet.pk910.de/
   - Request ETH for your address: `0x19E7E376E7C213B7E7e7e46cc70A5dD086DAff2A`

2. **Bridge ETH to zkSync Era**:
   - Visit https://portal.zksync.io/bridge?network=era-sepolia
   - Connect your wallet
   - Bridge at least 0.05 ETH to zkSync Era Sepolia

3. **Verify Balance**:
   ```bash
   node scripts/check-zksync-balance.js
   ```

### Step 2: Deploy Using the zkSync CLI (Recommended Approach)

1. **Install zkSync CLI**:
   ```bash
   npm install -g zksync-cli
   ```

2. **Create a New zkSync Project**:
   ```bash
   mkdir ~/zksync-quantum-wallet
   cd ~/zksync-quantum-wallet
   npx zksync-cli create
   ```

   Select:
   - Hardhat + TypeScript
   - Include deployment scripts
   - Include greeting contract example

3. **Copy Your Quantum Wallet Contracts**:
   ```bash
   cp -r ~/Documents/qubit-wallet-tests/crystal-dilithium-check/contracts/* ~/zksync-quantum-wallet/contracts/
   cp -r ~/Documents/qubit-wallet-tests/crystal-dilithium-check/lib/* ~/zksync-quantum-wallet/lib/
   ```

4. **Update Deployment Scripts**:
   Edit `~/zksync-quantum-wallet/deploy/deploy.ts` to deploy your quantum wallet contracts

5. **Deploy**:
   ```bash
   cd ~/zksync-quantum-wallet
   npx hardhat deploy-zksync
   ```

### Step 3: Alternative Deployment Using Online Tools

If you encounter issues with the CLI, you can use the online deployer:

1. **Visit**: https://sepolia.explorer.zksync.io/tools/deploy
2. **Connect Your Wallet**
3. **Upload Contract Source**
4. **Deploy Directly**

### Step 4: Verify Integration

1. **Interact With Your Contract**:
   ```bash
   # After deployment, test basic interactions
   node scripts/test-zksync-integration.js
   ```

2. **Check Contract Explorer**:
   - Visit https://sepolia.explorer.zksync.io/ 
   - Search for your deployed contract address

## Commands Reference

Here are key commands you'll need:

```bash
# Switch to Node.js v18
nvm use 18

# Check zkSync balance
node scripts/check-zksync-balance.js

# Check zkSync network status
node scripts/check-zksync-network.js

# Deploy HelloZkSync (after funding)
node scripts/deploy-simple.js

# Deploy full quantum wallet (after funding)
npx hardhat run scripts/deploy-zksync.js --network zkSyncTestnet
```

## Need Help?

If you encounter issues with deployment:

1. **zkSync Discord**: Join https://discord.gg/px2aR5Aph7
2. **zkSync Documentation**: https://era.zksync.io/docs/
3. **Create a Fresh Project**: Sometimes starting with a clean zkSync-specific project is easier

## Moving Forward

Once you've successfully deployed your first contract to zkSync Era Sepolia, you can proceed with deploying the full quantum-resistant wallet infrastructure following the same pattern.
