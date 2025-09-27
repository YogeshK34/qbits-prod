'use client';

import React, { useState, useEffect } from 'react';
import { Provider, Wallet } from 'zksync-web3';
import { ethers } from 'ethers';

// Import your contract ABIs
import DilithiumVerifierABI from '../artifacts/contracts/DilithiumVerifier.sol/DilithiumVerifier.json';
import HybridQuantumWalletABI from '../artifacts/contracts/HybridQuantumWallet.sol/HybridQuantumWallet.json';
import QuantumBridgeABI from '../artifacts/contracts/QuantumBridge.sol/QuantumBridge.json';

// Define types
type LogEntry = {
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'error';
};

type DeploymentStatus = {
  verifier: { deployed: boolean; address: string; txHash: string };
  wallet: { deployed: boolean; address: string; txHash: string };
  bridge: { deployed: boolean; address: string; txHash: string };
};

// Mock wallet client for development - replace this with your actual wallet integration
type WalletClient = {
  account: {
    address: string;
  };
};

const useWalletClient = () => {
  // This is a mock implementation
  // Replace with your actual wallet hook/implementation
  return { 
    data: { 
      account: { 
        address: '0xA04F0926602D60af4Fc35259AE462209C5CDb625'
      } 
    } as WalletClient 
  };
};

export function ZkSyncDeployer() {
  const { data: walletClient } = useWalletClient();
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [deploymentStatus, setDeploymentStatus] = useState<DeploymentStatus>({
    verifier: { deployed: true, address: '0xeB411285342bB6f84D86C8ef820Faf8eDf22f2b1', txHash: '' },
    wallet: { deployed: true, address: '0x6B1daEb31D7E1Eb02f9984de21B9515735188bF2', txHash: '' },
    bridge: { deployed: true, address: '0x5b32eb2e84d636C77C7Bb116A2e068E8383758a0', txHash: '' },
  });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [zkBalance, setZkBalance] = useState<string | null>(null);

  // Add a log message with timestamp
  const addLog = (message: string, type: 'info' | 'success' | 'error' = 'info') => {
    setLogs((prev) => [
      ...prev,
      { message, timestamp: new Date().toLocaleTimeString(), type }
    ]);
  };

  // Check balance on zkSync Era
  useEffect(() => {
    const checkZkSyncBalance = async () => {
      if (!walletClient?.account?.address) return;
      
      try {
        const zkProvider = new Provider('https://sepolia.era.zksync.dev');
        const balance = await zkProvider.getBalance(walletClient.account.address);
        setZkBalance(ethers.utils.formatEther(balance));
      } catch (err) {
        console.error('Error checking zkSync balance:', err);
      }
    };

    checkZkSyncBalance();
    const interval = setInterval(checkZkSyncBalance, 15000); // Check every 15 seconds
    return () => clearInterval(interval);
  }, [walletClient?.account?.address]);

  // Deploy contracts
  const deployContracts = async () => {
    if (!walletClient) {
      setError('Wallet not connected');
      return;
    }

    setLoading(true);
    setError(null);
    addLog('Starting zkSync Era contract deployment...');

    try {
      // Setup zkSync provider
      const zkProvider = new Provider('https://sepolia.era.zksync.dev');
      
      // Request private key (only for demo/testing purposes!)
      // In production, use a proper wallet adapter or secure signing method
      const privateKey = prompt(
        "⚠️ For DEMO PURPOSES ONLY: Enter your private key to deploy to zkSync Era.\n" +
        "WARNING: Never enter your private key in a production app!"
      );
      
      if (!privateKey) {
        setError('Private key is required for deployment');
        setLoading(false);
        return;
      }
      
      // Create a zkSync wallet
      const zkWallet = new Wallet(privateKey, zkProvider);
      
      // Verify the wallet address matches the connected account
      if (zkWallet.address.toLowerCase() !== walletClient.account.address.toLowerCase()) {
        setError('Private key does not match connected wallet address');
        setLoading(false);
        return;
      }
      
      // Check balance
      const balance = await zkProvider.getBalance(zkWallet.address);
      addLog(`Wallet balance on zkSync: ${ethers.utils.formatEther(balance)} ETH`);
      
      if (ethers.BigNumber.from(balance).lt(ethers.utils.parseEther('0.01'))) {
        setError('Insufficient balance on zkSync Era. Need at least 0.01 ETH.');
        addLog('Insufficient balance for deployment. Need at least 0.01 ETH', 'error');
        setLoading(false);
        return;
      }

      // 1. Deploy DilithiumVerifier
      addLog('Deploying DilithiumVerifier contract...');
      const verifierFactory = new ethers.ContractFactory(
        DilithiumVerifierABI.abi,
        DilithiumVerifierABI.bytecode,
        zkWallet
      );
      
      const verifier = await verifierFactory.deploy();
      await verifier.deployed();
      
      addLog(`DilithiumVerifier deployed at: ${verifier.address}`, 'success');
      setDeploymentStatus(prev => ({
        ...prev,
        verifier: { 
          deployed: true, 
          address: verifier.address, 
          txHash: verifier.deployTransaction.hash 
        }
      }));

      // 2. Deploy HybridQuantumWallet
      addLog('Deploying HybridQuantumWallet contract...');
      const walletFactory = new ethers.ContractFactory(
        HybridQuantumWalletABI.abi,
        HybridQuantumWalletABI.bytecode,
        zkWallet
      );
      
      const hybridWallet = await walletFactory.deploy(verifier.address);
      await hybridWallet.deployed();
      
      addLog(`HybridQuantumWallet deployed at: ${hybridWallet.address}`, 'success');
      setDeploymentStatus(prev => ({
        ...prev,
        wallet: { 
          deployed: true, 
          address: hybridWallet.address, 
          txHash: hybridWallet.deployTransaction.hash 
        }
      }));

      // 3. Deploy QuantumBridge
      addLog('Deploying QuantumBridge contract...');
      const bridgeFactory = new ethers.ContractFactory(
        QuantumBridgeABI.abi,
        QuantumBridgeABI.bytecode,
        zkWallet
      );
      
      // For the bridge, we need a genesis state root - generate a simple one for demo purposes
      const genesisRoot = "0x" + "0".repeat(64); // Replace with actual genesis root in production
      
      const bridge = await bridgeFactory.deploy(
        verifier.address, 
        hybridWallet.address, 
        genesisRoot
      );
      await bridge.deployed();
      
      addLog(`QuantumBridge deployed at: ${bridge.address}`, 'success');
      setDeploymentStatus(prev => ({
        ...prev,
        bridge: { 
          deployed: true, 
          address: bridge.address, 
          txHash: bridge.deployTransaction.hash 
        }
      }));

      // Save deployment info (optional - you might want to save this to a database or localStorage)
      const deploymentInfo = {
        network: 'zkSyncEraSepolia',
        deployedBy: zkWallet.address,
        timestamp: new Date().toISOString(),
        contracts: {
          DilithiumVerifier: {
            address: verifier.address,
            txHash: verifier.deployTransaction.hash
          },
          HybridQuantumWallet: {
            address: hybridWallet.address,
            txHash: hybridWallet.deployTransaction.hash,
            constructorArgs: [verifier.address]
          },
          QuantumBridge: {
            address: bridge.address,
            txHash: bridge.deployTransaction.hash,
            constructorArgs: [verifier.address, hybridWallet.address, genesisRoot],
            genesisStateRoot: genesisRoot
          }
        }
      };
      
      // Store deployment info in localStorage
      localStorage.setItem('zkSyncDeployment', JSON.stringify(deploymentInfo));
      
      addLog('All contracts deployed successfully!', 'success');

    } catch (err: unknown) {
      console.error('Deployment error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      addLog(`Deployment failed: ${errorMessage}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg shadow-sm">
      <h2 className="text-xl font-bold mb-4">Deploy to zkSync Era</h2>
      
      {/* Balance information */}
      <div className="mb-4 p-2 bg-gray-50 rounded">
        <p className="text-sm">
          zkSync Era Balance: 
          <span className={`font-mono ml-2 ${parseFloat(zkBalance || "0") < 0.01 ? 'text-red-500' : 'text-green-500'}`}>
            {zkBalance ? `${zkBalance} ETH` : 'Checking...'}
          </span>
          {parseFloat(zkBalance || "0") < 0.01 && (
            <span className="block text-xs text-red-500 mt-1">
              Insufficient balance. Bridge at least 0.01 ETH to zkSync Era.
            </span>
          )}
        </p>
      </div>

      {/* Deployment button */}
      <button
        onClick={deployContracts}
        disabled={loading || parseFloat(zkBalance || "0") < 0.01}
        className={`w-full py-2 rounded font-medium ${
          loading 
            ? 'bg-gray-300 cursor-not-allowed' 
            : parseFloat(zkBalance || "0") < 0.01
              ? 'bg-gray-300 cursor-not-allowed' 
              : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {loading ? 'Deploying...' : 'Deploy Contracts to zkSync Era'}
      </button>

      {/* Error message */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Deployment status */}
      {(deploymentStatus.verifier.deployed || 
        deploymentStatus.wallet.deployed || 
        deploymentStatus.bridge.deployed) && (
        <div className="mt-4 border rounded p-3">
          <h3 className="font-bold mb-2">Deployment Status</h3>
          
          {deploymentStatus.verifier.deployed && (
            <div className="mb-2">
              <p className="font-medium">DilithiumVerifier:</p>
              <p className="text-xs truncate">Address: {deploymentStatus.verifier.address}</p>
              <a 
                href={`https://sepolia.explorer.zksync.io/tx/${deploymentStatus.verifier.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline"
              >
                View on Explorer
              </a>
            </div>
          )}
          
          {deploymentStatus.wallet.deployed && (
            <div className="mb-2">
              <p className="font-medium">HybridQuantumWallet:</p>
              <p className="text-xs truncate">Address: {deploymentStatus.wallet.address}</p>
              <a 
                href={`https://sepolia.explorer.zksync.io/tx/${deploymentStatus.wallet.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline"
              >
                View on Explorer
              </a>
            </div>
          )}
          
          {deploymentStatus.bridge.deployed && (
            <div>
              <p className="font-medium">QuantumBridge:</p>
              <p className="text-xs truncate">Address: {deploymentStatus.bridge.address}</p>
              <a 
                href={`https://sepolia.explorer.zksync.io/tx/${deploymentStatus.bridge.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline"
              >
                View on Explorer
              </a>
            </div>
          )}
        </div>
      )}

      {/* Deployment logs */}
      <div className="mt-4">
        <h3 className="font-bold mb-2">Deployment Logs</h3>
        <div className="max-h-60 overflow-auto bg-gray-50 p-2 rounded font-mono text-xs">
          {logs.length === 0 ? (
            <p className="text-gray-500">No logs yet</p>
          ) : (
            logs.map((log, i) => (
              <div 
                key={i} 
                className={`mb-1 ${
                  log.type === 'error' ? 'text-red-600' : 
                  log.type === 'success' ? 'text-green-600' : 
                  'text-gray-800'
                }`}
              >
                <span className="text-gray-500">[{log.timestamp}]</span> {log.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default ZkSyncDeployer;