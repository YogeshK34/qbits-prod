'use client';

import React, { useState } from 'react';
import { Provider, Contract } from 'zksync-web3';
import { ethers } from 'ethers';

// Import your contract ABIs
import DilithiumVerifierABI from '../artifacts/contracts/DilithiumVerifier.sol/DilithiumVerifier.json';
import HybridQuantumWalletABI from '../artifacts/contracts/HybridQuantumWallet.sol/HybridQuantumWallet.json';
import QuantumBridgeABI from '../artifacts/contracts/QuantumBridge.sol/QuantumBridge.json';

export function DeployedContractsViewer() {
  // Contract addresses from the successful deployment
  const addresses = {
    verifier: '0xeB411285342bB6f84D86C8ef820Faf8eDf22f2b1',
    wallet: '0x6B1daEb31D7E1Eb02f9984de21B9515735188bF2',
    bridge: '0x5b32eb2e84d636C77C7Bb116A2e068E8383758a0'
  };
  
  const [walletOwner, setWalletOwner] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Function to query the wallet owner
  const getWalletOwner = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const provider = new Provider('https://sepolia.era.zksync.dev');
      const contract = new Contract(
        addresses.wallet, 
        HybridQuantumWalletABI.abi, 
        provider
      );
      
      const owner = await contract.owner();
      setWalletOwner(owner);
    } catch (err) {
      console.error('Error fetching wallet owner:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg shadow-sm">
      <h2 className="text-xl font-bold mb-4">Deployed Quantum Contracts</h2>
      
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Contract Addresses</h3>
        <div className="space-y-2">
          <div>
            <p className="font-medium">DilithiumVerifier:</p>
            <p className="text-sm font-mono truncate">{addresses.verifier}</p>
            <a 
              href={`https://sepolia.explorer.zksync.io/address/${addresses.verifier}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline"
            >
              View on Explorer
            </a>
          </div>
          
          <div>
            <p className="font-medium">HybridQuantumWallet:</p>
            <p className="text-sm font-mono truncate">{addresses.wallet}</p>
            <a 
              href={`https://sepolia.explorer.zksync.io/address/${addresses.wallet}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline"
            >
              View on Explorer
            </a>
          </div>
          
          <div>
            <p className="font-medium">QuantumBridge:</p>
            <p className="text-sm font-mono truncate">{addresses.bridge}</p>
            <a 
              href={`https://sepolia.explorer.zksync.io/address/${addresses.bridge}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline"
            >
              View on Explorer
            </a>
          </div>
        </div>
      </div>
      
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">Contract Interaction</h3>
        <div className="flex flex-col space-y-4">
          <div>
            <button
              onClick={getWalletOwner}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Loading...' : 'Get Wallet Owner'}
            </button>
            
            {walletOwner && (
              <div className="mt-2">
                <p className="text-sm">Wallet Owner:</p>
                <p className="text-sm font-mono">{walletOwner}</p>
              </div>
            )}
            
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
          </div>
        </div>
      </div>
      
      <div className="text-xs text-gray-500">
        <p>These contracts were deployed to zkSync Era Sepolia testnet.</p>
        <p>Deployment timestamp: {new Date().toLocaleString()}</p>
      </div>
    </div>
  );
}

export default DeployedContractsViewer;