const { Provider } = require("zksync-web3");
require("dotenv").config();

async function main() {
  console.log("🔍 Checking zkSync Era network info...");
  
  try {
    // Connect to zkSync Sepolia
    const provider = new Provider("https://sepolia.era.zksync.dev");
    
    // Get network info
    const network = await provider.getNetwork();
    console.log(`Connected to network: ${network.name} (Chain ID: ${network.chainId})`);
    
    // Get latest block
    const blockNumber = await provider.getBlockNumber();
    console.log(`Latest block number: ${blockNumber}`);
    
    // Get gas price
    const gasPrice = await provider.getGasPrice();
    console.log(`Current gas price: ${gasPrice.toString()} wei`);
    
    console.log("✅ zkSync Era network is accessible!");
    return network;
  } catch (error) {
    console.error(`❌ Error connecting to zkSync Era: ${error.message}`);
    throw error;
  }
}

// Execute if run directly
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
