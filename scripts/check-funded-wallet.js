const { Provider } = require("zksync-web3");
const ethers = require("ethers");
require("dotenv").config();

async function main() {
  console.log("🔍 Checking zkSync Era balance for funded wallet...");
  
  // Get funded wallet address from environment
  const fundedWalletAddress = process.env.FUNDED_WALLET_ADDRESS;
  
  if (!fundedWalletAddress) {
    console.error("❌ Error: FUNDED_WALLET_ADDRESS not found in environment variables");
    process.exit(1);
  }
  
  // Try multiple RPC endpoints in case of issues
  const zkSyncRpcUrls = [
    "https://sepolia.era.zksync.dev",
    "https://zksync-era-testnet.blockpi.network/v1/rpc/public",
    "https://testnet.era.zksync.dev"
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
  
  // Get wallet balance on zkSync
  console.log(`Fetching balance for address ${fundedWalletAddress}...`);
  const zkBalance = await zkSyncProvider.getBalance(fundedWalletAddress);
  
  console.log(`Wallet address: ${fundedWalletAddress}`);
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