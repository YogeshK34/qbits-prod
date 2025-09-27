# Integration Guide: zkSync Era with UI Support

This guide provides detailed instructions for integrating zkSync Era into your UI, including wallet setup, contract deployment, and interaction with your quantum-resistant contracts.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Bridging Funds to zkSync Era](#bridging-funds-to-zksync-era)
3. [Integration Components](#integration-components)
4. [Deploying Contracts](#deploying-contracts)
5. [UI Components](#ui-components)
6. [Error Handling](#error-handling)
7. [Testing](#testing)

## Prerequisites

- Node.js (v16+)
- Your funded wallet (address: `0xA04F0926602D60af4Fc35259AE462209C5CDb625`)
- Next.js application (already in place)
- Required packages: `zksync-web3`, `ethers@5.7.2`

## Bridging Funds to zkSync Era

Before you can deploy contracts, you need to bridge funds from Ethereum to zkSync Era:

1. **Get ETH on Sepolia testnet**:
   - Visit a Sepolia faucet like https://sepoliafaucet.com/
   - Request ETH for your address: `0xA04F0926602D60af4Fc35259AE462209C5CDb625`

2. **Bridge to zkSync Era Sepolia**:
   - Go to https://portal.zksync.io/bridge?network=era-sepolia
   - Connect your wallet (MetaMask or other)
   - Select the amount of ETH to bridge (0.1 ETH recommended)
   - Complete the bridge transaction

3. **Verify funds arrived**:
   ```bash
   node scripts/check-zksync-balance.js
   ```

## Integration Components

We've created two main components for your zkSync Era integration:

### 1. Node.js Deployment Script

We've created a Node.js script for contract deployment that can be used either directly from the command line or as part of your API:

```bash
# Location: scripts/deploy-zksync-contracts.js

# How to use it:
export PRIVATE_KEY=your_private_key_here
export FUNDED_WALLET_ADDRESS=0xe5cE9c158e746Cb417B86CfC5A016565D5F54Ba1
node scripts/deploy-zksync-contracts.js
```

The script handles:
- Connecting to zkSync Era Sepolia
- Balance verification
- Sequential deployment of all required contracts:
  - DilithiumVerifier
  - HybridQuantumWallet
  - QuantumBridge
- Saving deployment information to a JSON file

### 2. React UI Component for Deployment

We've also created a React component that can be integrated into your UI:

```tsx
// Location: components/zksync-deployer.tsx

// How to use it in your pages:
import ZkSyncDeployer from '../components/zksync-deployer';

export default function DeploymentPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Deploy Quantum-Resistant Contracts</h1>
      <ZkSyncDeployer />
    </div>
  );
}
```

This component provides:
- Balance checking on zkSync Era
- Interactive deployment flow
- Real-time deployment status
- Links to blockchain explorers for deployed contracts
- Error handling for common deployment issues

## Deploying Contracts

You have two options to deploy your contracts to zkSync Era:

### Option 1: Using the Node.js Script

For backend or administrative deployments:

```bash
# Set up environment variables
export PRIVATE_KEY=your_private_key_here
export FUNDED_WALLET_ADDRESS=0xA04F0926602D60af4Fc35259AE462209C5CDb625

# Run the deployment script
node scripts/deploy-zksync-contracts.js
```

This will deploy all contracts sequentially and save deployment information to the `deployments` folder.

### Option 2: Using the UI Component

For user-facing deployments:

1. Add the `ZkSyncDeployer` component to your page:

```tsx
// In your page.tsx or similar file
import ZkSyncDeployer from '../components/zksync-deployer';

export default function DeploymentPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Deploy Quantum-Resistant Contracts</h1>
      <ZkSyncDeployer />
    </div>
  );
}
```

2. Users will need to:
   - Have sufficient ETH on zkSync Era (at least 0.01 ETH)
   - Enter their private key (only for demo/testing purposes, in production use a secure signing method)
   - Click "Deploy Contracts to zkSync Era"

## UI Components

### Creating a Bridge Component

To help users bridge ETH from Ethereum to zkSync Era, you can create a simple bridge component:

```tsx
// components/zksync-bridge.tsx
'use client';

import React, { useState } from 'react';
import { ethers } from 'ethers';
import { Provider } from 'zksync-web3';

export function ZkSyncBridge() {
  const [amount, setAmount] = useState('0.01');
  const [bridging, setBridging] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const bridgeToZkSync = async () => {
    try {
      setBridging(true);
      setError('');
      
      // Request account access from browser wallet
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      const signer = provider.getSigner();
      
      // Create zkSync provider
      const zkProvider = new Provider('https://sepolia.era.zksync.dev');
      
      // Prepare deposit transaction
      const depositHandle = await zkProvider.getDepositTx({
        token: ethers.constants.AddressZero, // ETH
        amount: ethers.utils.parseEther(amount),
        to: await signer.getAddress(),
      });
      
      // Send deposit transaction
      const tx = await signer.sendTransaction({
        to: depositHandle.to,
        value: depositHandle.value,
        data: depositHandle.data,
        gasLimit: 300000
      });
      
      setTxHash(tx.hash);
      await tx.wait();
      
    } catch (error) {
      console.error('Bridge error:', error);
      setError(error.message || 'Failed to bridge funds');
    } finally {
      setBridging(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg shadow-sm">
      <h3 className="text-lg font-bold mb-3">Bridge ETH to zkSync Era</h3>
      <div className="flex flex-col sm:flex-row gap-2 mb-2">
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border rounded px-3 py-2"
          placeholder="Amount in ETH"
        />
        <button
          onClick={bridgeToZkSync}
          disabled={bridging}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {bridging ? 'Bridging...' : 'Bridge to zkSync'}
        </button>
      </div>
      
      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}
      
      {txHash && (
        <div className="text-sm mt-2">
          <p>Transaction submitted!</p>
          <a 
            href={`https://sepolia.etherscan.io/tx/${txHash}`} 
            target="_blank"
            rel="noreferrer" 
            className="text-blue-600 hover:underline"
          >
            View on Etherscan
          </a>
          <p className="mt-1 text-gray-600">
            Note: It takes ~10 minutes for funds to arrive on zkSync Era
          </p>
        </div>
      )}
    </div>
  );
}
```

### Interacting with Deployed Contracts

After deploying your contracts, you can create a component to interact with them:

```tsx
// components/quantum-contract-interaction.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Provider, Contract } from 'zksync-web3';
import { ethers } from 'ethers';

// Import your contract ABI
import HybridWalletABI from '../artifacts/contracts/HybridQuantumWallet.sol/HybridQuantumWallet.json';

type ContractAddresses = {
  verifier: string;
  wallet: string;
  bridge: string;
};

export function QuantumContractInteraction() {
  const [addresses, setAddresses] = useState<ContractAddresses | null>(null);
  const [loading, setLoading] = useState(false);
  const [owner, setOwner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load contract addresses from localStorage
  useEffect(() => {
    const savedDeployment = localStorage.getItem('zkSyncDeployment');
    if (savedDeployment) {
      try {
        const deployment = JSON.parse(savedDeployment);
        setAddresses({
          verifier: deployment.contracts.DilithiumVerifier.address,
          wallet: deployment.contracts.HybridQuantumWallet.address,
          bridge: deployment.contracts.QuantumBridge.address,
        });
      } catch (err) {
        console.error('Failed to parse deployment data:', err);
      }
    }
  }, []);

  // Example function to query the wallet owner
  const getWalletOwner = async () => {
    if (!addresses?.wallet) {
      setError('No contract address found');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const provider = new Provider('https://sepolia.era.zksync.dev');
      const contract = new Contract(addresses.wallet, HybridWalletABI.abi, provider);
      
      const owner = await contract.owner();
      setOwner(owner);
    } catch (err) {
      console.error('Error querying contract:', err);
      setError(err instanceof Error ? err.message : 'Failed to query contract');
    } finally {
      setLoading(false);
    }
  };

  // Render component
  if (!addresses) {
    return (
      <div className="p-4 border rounded-lg shadow-sm">
        <p>No deployed contracts found. Please deploy contracts first.</p>
      </div>
    );
  }

  return (
    <div className="p-4 border rounded-lg shadow-sm">
      <h3 className="text-lg font-bold mb-3">Quantum Contracts</h3>
      
      <div className="mb-4">
        <p className="text-sm font-medium">Contract Addresses:</p>
        <p className="text-xs text-gray-600 truncate">Verifier: {addresses.verifier}</p>
        <p className="text-xs text-gray-600 truncate">Wallet: {addresses.wallet}</p>
        <p className="text-xs text-gray-600 truncate">Bridge: {addresses.bridge}</p>
      </div>
      
      <div className="mb-4">
        <button 
          onClick={getWalletOwner} 
          disabled={loading}
          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Loading...' : 'Get Wallet Owner'}
        </button>
        
        {owner && (
          <p className="mt-2 text-sm">
            Owner: <span className="font-mono">{owner}</span>
          </p>
        )}
        
        {error && (
          <p className="mt-2 text-sm text-red-600">{error}</p>
        )}
      </div>
    </div>
  );
}
```

## Error Handling

When integrating zkSync Era into your UI, it's important to handle these common errors:

### 1. Network Connection Issues

```typescript
try {
  // zkSync API call
} catch (err) {
  if (err.message?.includes('network') || 
      err.message?.includes('connection') ||
      err.message?.includes('request failed')) {
    // Show user-friendly network error
    showError("Network connection error. Please check your internet connection and try again.");
  } else {
    // Handle other errors
    showError(`Operation failed: ${err.message}`);
  }
}
```

### 2. Insufficient Balance

```typescript
// Check balance before operations
const checkBalance = async (address) => {
  try {
    const provider = new Provider('https://sepolia.era.zksync.dev');
    const balance = await provider.getBalance(address);
    
    if (balance.lt(ethers.utils.parseEther('0.01'))) {
      showError("Insufficient balance. You need at least 0.01 ETH on zkSync Era.");
      showBridgeOption(); // Show option to bridge funds
      return false;
    }
    return true;
  } catch (err) {
    console.error("Balance check failed:", err);
    showError("Failed to check balance. Please try again.");
    return false;
  }
};
```

### 3. Transaction Errors

```typescript
try {
  const tx = await contract.someMethod();
  
  // Show pending state
  showPending("Transaction submitted. Waiting for confirmation...");
  
  // Wait for confirmation
  const receipt = await tx.wait();
  
  if (receipt.status === 1) {
    showSuccess("Transaction confirmed!");
  } else {
    showError("Transaction failed. Please check the explorer for details.");
  }
} catch (err) {
  if (err.message?.includes('user rejected')) {
    showError("Transaction rejected by user.");
  } else if (err.message?.includes('insufficient funds')) {
    showError("Insufficient funds for this transaction.");
  } else {
    showError(`Transaction failed: ${err.message}`);
  }
}
```

## Testing

To test your zkSync Era integration:

### 1. Test Script for Balance Checking

```bash
# Test the balance checking
node scripts/check-zksync-balance.js
```

### 2. Test Deployment Script

```bash
# Test deployment with small amounts
export PRIVATE_KEY=your_test_key_here
export FUNDED_WALLET_ADDRESS=0xA04F0926602D60af4Fc35259AE462209C5CDb625
node scripts/deploy-zksync-contracts.js
```

### 3. Verify on Explorer

After deployment, verify your contracts on the zkSync Era explorer:

- Visit https://sepolia.explorer.zksync.io/
- Search for the deployed contract addresses
- Check contract interactions and verify they work correctly
      Verifier: {contractAddresses.dilithiumVerifier}
    </p>
    <p className="text-sm truncate">
      Bridge: {contractAddresses.quantumBridge}
    </p>
  </div>
)}
```

## Remember

- **Never expose private keys in your frontend code**
- **Use secure key management solutions in production**
- **Add proper error handling and loading states in your UI**
- **Implement appropriate access control for deployment APIs**

By following this guide, you'll be able to integrate your zkSync Era wallet with your UI and deploy your quantum wallet infrastructure once the wallet is funded with enough ETH.