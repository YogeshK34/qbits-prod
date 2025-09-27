/**
 * @type import('hardhat/config').HardhatUserConfig
 */
 
require('@nomiclabs/hardhat-ethers');
require('./tasks/accounts');
require('./tasks/check-balance');

// Optional: Only require zkSync plugins if installed
let zkSyncPlugins = {};
try {
  // Load zkSync plugins if available
  require("@matterlabs/hardhat-zksync-deploy");
  require("@matterlabs/hardhat-zksync-solc");
  require("@matterlabs/hardhat-zksync-verify");
  
  zkSyncPlugins = {
    zksolc: {
      version: "1.3.17",
      compilerSource: "binary",
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        }
      }
    }
  };
} catch (e) {
  console.log("zkSync plugins not loaded, skipping zkSync configuration");
}

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 1337, // Standard for local testing
      mining: {
        auto: true,
        interval: 1000 // Mine a block every second for testing
      },
      accounts: {
        mnemonic: "test test test test test test test test test test test junk", // Standard testing mnemonic
        count: 20,
        accountsBalance: "10000000000000000000000" // 10,000 ETH
      }
    },
    // zkSync Era Testnet (Sepolia)
    zkSyncTestnet: {
      url: process.env.ZKSYNC_TESTNET_RPC_URL || "https://sepolia.era.zksync.dev",
      ethNetwork: process.env.GOERLI_RPC_URL || "https://ethereum-sepolia.publicnode.com", // Base L1 network
      zksync: true,
      chainId: 300, // zkSync Era Sepolia testnet
      accounts: process.env.TESTNET_PRIVATE_KEY ? [process.env.TESTNET_PRIVATE_KEY] : 
               process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    // zkSync Era Mainnet
    zkSyncEra: {
      url: process.env.ZKSYNC_MAINNET_RPC_URL || "https://mainnet.era.zksync.io",
      ethNetwork: "mainnet",
      zksync: true,
      chainId: 324,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    // Deprecated - keeping for reference only
    polygonZkEVMTestnet: {
      url: "https://rpc.public.zkevm-test.net",
      chainId: 1442,
      accounts: {
        mnemonic: "test test test test test test test test test test test junk"
      },
      gasPrice: 1000000000 // 1 gwei
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  },
};