# zkSync Era Integration Checklist

## ✅ Environment Configuration
- [x] Node.js v18 configured (using nvm)
- [x] Dependencies installed
- [x] .env file updated with correct RPC URLs
- [x] hardhat.config.js updated for zkSync Era Sepolia

## ⚠️ Account Setup
- [x] Private key configured in .env
- [ ] Sufficient balance for deployment (current balance: 0.000003846025 ETH)
- [ ] Bridge funds from Sepolia L1 to zkSync Era L2

## 🔄 Contract Deployment
- [x] Test contract created
- [ ] zkSync compiler configured
- [ ] Contracts compiled with zkSync compiler
- [ ] Contracts deployed to zkSync Era Sepolia

## 📋 Next Steps
1. **Fund the account**
   - Get Sepolia ETH from a faucet (https://sepoliafaucet.com/)
   - Bridge ETH to zkSync Era using the official bridge (https://portal.zksync.io/bridge?network=era-sepolia)

2. **Install zkSync specific tools**
   ```bash
   # Install zkSync CLI tools
   npm install -g zksync-cli
   ```

3. **Deploy using proper tooling**
   ```bash
   # Initialize a zkSync project (in a new directory)
   mkdir zksync-test && cd zksync-test
   npx zksync-cli create
   
   # Follow the prompts to set up a new project
   # Copy your contracts to the new project
   # Deploy using the zkSync CLI
   ```

4. **Alternative: Use the online deployer**
   - Visit https://goerli.explorer.zksync.io/tools/deploy
   - Connect wallet and deploy contracts directly

## 📚 Resources
- [zkSync Era Documentation](https://era.zksync.io/docs/)
- [zkSync Era Sepolia Bridge](https://portal.zksync.io/bridge?network=era-sepolia)
- [zkSync CLI Documentation](https://era.zksync.io/docs/api/tools/zksync-cli/)
