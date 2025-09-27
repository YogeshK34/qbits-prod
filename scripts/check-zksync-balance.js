const { Wallet, Provider, utils } = require("zksync-web3");
const ethers = require("ethers");
require("dotenv").config();

async function main() {
  console.log("🔍 Checking zkSync Era balance...");
  
  // Get private key from environment
  const privateKey = process.env.PRIVATE_KEY;
  
  if (!privateKey) {
    console.error("❌ Error: PRIVATE_KEY not found in environment variables");
    process.exit(1);
  }
  
  // Try multiple RPC endpoints in case of issues
  const zkSyncRpcUrls = [
    "https://testnet.era.zksync.dev",
    "https://zksync-era-testnet.blockpi.network/v1/rpc/public",
    "https://sepolia.era.zksync.dev"
  ];
  
  let zkSyncProvider = null;
  let connected = false;
  
  // Try each RPC URL until one works
  for (const url of zkSyncRpcUrls) {
    try {
      console.log(`Attempting to connect to ${url}...`);
      zkSyncProvider = new Provider(url);
      await zkSyncProvider.getBlockNumber();
      connected = true;
      console.log(`✅ Connected successfully to ${url}`);
      break;
    } catch (error) {
      console.log(`❌ Failed to connect to ${url}: ${error.message}`);
    }
  }
  
  if (!connected) {
    console.error("❌ Failed to connect to any zkSync RPC endpoint. Please check your internet connection.");
    process.exit(1);
  }
  
  const wallet = new Wallet(privateKey, zkSyncProvider);
  
  // Get wallet balance on zkSync
  console.log(`Fetching balance for address ${wallet.address}...`);
  const zkBalance = await wallet.getBalance();
  
  console.log(`Wallet address: ${wallet.address}`);
  console.log(`Balance on zkSync: ${ethers.utils.formatEther(zkBalance)} ETH`);
  
  // Check if balance is sufficient for deployments
  if (zkBalance.lt(ethers.utils.parseEther("0.01"))) {
    console.warn("⚠️ Warning: Low balance on zkSync. You might need more funds for operations.");
  } else {
    console.log("✅ Balance is sufficient for deployment");
  }
}

// Execute if run directly
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
