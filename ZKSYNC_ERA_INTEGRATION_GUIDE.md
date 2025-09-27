# zkSync Era Integration Guide

This guide walks through the setup and integration of our post-quantum hybrid signature wallet with zkSync Era Layer 2 solution.

## ⚠️ Important Compatibility Note

This implementation requires specific Node.js and dependency versions:

- **Node.js**: v16-18 recommended (v18.15.0 optimal)
- **Hardhat**: v2.17.0-v2.19.0 optimal for zkSync plugins
- **Ethers**: v5.7.2 required (not v6.x)

Current testing has identified compatibility issues with Node.js v24.x and Hardhat v3.x. If you encounter errors, consider:

1. Using NVM (Node Version Manager) to switch to Node.js v18
   ```
   nvm install 18
   nvm use 18
   ```

2. Reinstalling dependencies with the correct Node version
   ```
   rm -rf node_modules
   pnpm install
   ```

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Prerequisites

- Node.js (v16+)
- pnpm or npm
- Hardhat
- Access to Ethereum RPC (Goerli Testnet recommended for testing)
- zkSync Era Testnet access

## Installation

1. Install zkSync Era dependencies:

```bash
pnpm add -D @matterlabs/hardhat-zksync-solc @matterlabs/hardhat-zksync-deploy @matterlabs/hardhat-zksync-verify zksync-web3 ethers@5.7.2
```

2. Check your Hardhat configuration:

The `hardhat.config.js` should already be configured with the zkSync Era networks.

## Configuration

1. Create a `.env` file (if not already exists) with:

```
PRIVATE_KEY=your_private_key_here
GOERLI_RPC_URL=https://goerli.infura.io/v3/your_infura_key
ZKSYNC_TESTNET_RPC_URL=https://testnet.era.zksync.dev
```

2. Ensure your account has sufficient ETH on zkSync Era Testnet:

- Get Goerli ETH from a faucet
- Bridge to zkSync Era using the [zkSync bridge](https://portal.zksync.io/bridge/)
- Or use our deployment script with bridge functionality

## Deployment

Deploy the contracts to zkSync Era Testnet:

```bash
npx hardhat run scripts/deploy-zksync.js --network zkSyncTestnet
```

This will:
1. Deploy the DilithiumVerifier contract
2. Deploy the HybridQuantumWallet contract
3. Deploy the QuantumBridge contract
4. Save deployment addresses to `deployments/` directory

## Testing

1. Run the integration tests:

```bash
npx hardhat run scripts/test-zksync-integration.js --network zkSyncTestnet
```

This will:
1. Generate hybrid keys (ECDSA + Dilithium)
2. Test transaction signing and verification
3. Test bridge operations

## Contract Interactions

### HybridQuantumWallet Contract

**Register a new wallet**

```javascript
const dilithiumPk = "0x..."; // Your Dilithium public key
await hybridWallet.registerWallet(ethAddress, dilithiumPk);
```

**Verify a hybrid signature**

```javascript
// txHash: The transaction hash that was signed
// ecdsaSignature: The ECDSA component of the hybrid signature
// proof: zkSNARK proof of Dilithium signature
// publicSignals: Public inputs for the zkSNARK verification

const isValid = await hybridWallet.verifyHybridSignature(
  walletAddress,
  txHash,
  ecdsaSignature,
  proof,
  publicSignals
);
```

### QuantumBridge Contract

**Deposit funds**

```javascript
await quantumBridge.deposit(recipientAddress, { value: depositAmount });
```

**Initiate withdrawal**

```javascript
// Prepare withdrawal data and signature
const withdrawalData = ethers.utils.defaultAbiCoder.encode(
  ["address", "uint256"],
  [recipientAddress, withdrawalAmount]
);
const withdrawalHash = ethers.utils.keccak256(withdrawalData);

// Generate hybrid signature & zkSNARK proof for the withdrawal hash
// ...

await quantumBridge.initiateWithdrawal(
  recipientAddress,
  withdrawalAmount,
  ecdsaSignature,
  zkProof,
  publicSignals
);
```

## Gas Optimization

zkSync Era offers significant gas savings compared to L1 Ethereum. However, to further optimize:

1. Batch transactions where possible using the `executeBatch` method in HybridQuantumWallet
2. Use zkSync Era's native PAYG (pay-as-you-go) fee model to save on gas costs
3. Consider implementing account abstraction for an even better UX

## Security Considerations

1. The hybrid signature approach combines ECDSA with Dilithium using an FS-FS binding
2. zkSNARK proofs are used to efficiently verify Dilithium signatures on-chain
3. Our bridge implementation uses quantum-resistant signatures for all operations
4. Account recovery is enabled through the `emergencyRecover` method but requires multiple signatures

## Troubleshooting

### Common Issues

**"Failed to deploy contract"**
- Check that your account has enough ETH on zkSync Era
- Verify contract bytecode fits within zkSync Era's size limits

**"Proof verification failed"**
- Ensure the zkSNARK circuit matches the on-chain verifier
- Check that all public inputs are correctly formatted

**"Transaction reverted"**
- Check gas limits - zkSync Era has different gas mechanics than Ethereum
- Verify input parameters match expected formats

### Getting Help

If you encounter issues:

1. Check logs with increased verbosity:
```
DEBUG=zksync:* npx hardhat run scripts/deploy-zksync.js --network zkSyncTestnet
```

2. Consult the zkSync Era documentation: https://docs.zksync.io/

3. Join the zkSync Era Discord for community support

## Next Steps

1. **Production Deployment**: Deploy to zkSync Era Mainnet
2. **Performance Optimization**: Further optimize zkSNARK circuit for gas savings
3. **Monitoring**: Implement a monitoring solution for the bridge operations
4. **UI Integration**: Connect the infrastructure to the front-end wallet interface