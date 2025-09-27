const { ethers } = require("hardhat");
const hardhat = require("hardhat");
require("dotenv").config();

async function main() {
  // Get the first signer by default
  const [defaultAccount] = await ethers.getSigners();
  
  // Define the address to check
  let addressToCheck = defaultAccount.address;
  
  // Try to get address from command line arguments
  try {
    if (process.argv.length > 2) {
      // Check if any argument looks like an Ethereum address
      for (let i = 2; i < process.argv.length; i++) {
        const arg = process.argv[i];
        if (arg.startsWith('0x') && arg.length === 42) {
          addressToCheck = arg;
          break;
        }
      }
    }
  } catch (error) {
    console.log(`Error parsing arguments: ${error.message}`);
  }
  
  // Check if we're using zkSync network
  const isZkSync = hardhat.network.name.includes('zkSync');
  
  if (isZkSync) {
    try {
      // For zkSync networks, use zksync-web3
      const { Wallet, Provider, utils } = require("zksync-web3");
      
      // Connect to zkSync network
      const provider = new Provider(hardhat.network.config.url);
      const wallet = new Wallet(defaultAccount.privateKey, provider);
      
      // Get zkSync balance
      const zkBalance = await wallet.getBalance();
      const zkEtherBalance = utils.formatEther(zkBalance);
      
      console.log(`\nzkSync Network: ${hardhat.network.name}`);
      console.log(`Checking balance for address: ${addressToCheck}`);
      console.log(`zkSync Balance: ${zkEtherBalance} ETH`);
      
      // Check if balance is sufficient for deployments
      if (zkBalance.lt(ethers.utils.parseEther("0.01"))) {
        console.warn("⚠️ Warning: Low balance on zkSync. You might need more funds for operations.");
      } else {
        console.log("✅ Balance is sufficient for operations");
      }
      
      // Return the balance info
      return {
        address: addressToCheck,
        balance: zkBalance,
        balanceInEther: zkEtherBalance,
        network: hardhat.network.name
      };
      
    } catch (error) {
      console.error(`❌ Error checking zkSync balance: ${error.message}`);
      
      // Fallback to standard balance check
      console.log("Falling back to standard balance check...");
    }
  }
  
  // Standard Ethereum balance check
  const balance = await ethers.provider.getBalance(addressToCheck);
  const etherBalance = ethers.utils.formatEther(balance);
  
  console.log(`\nNetwork: ${hardhat.network.name}`);
  console.log(`Checking balance for address: ${addressToCheck}`);
  console.log(`ETH Balance: ${etherBalance} ETH`);
  
  // Return the balance for potential use in other scripts
  return {
    address: addressToCheck,
    balance: balance,
    balanceInEther: etherBalance,
    network: hardhat.network.name
  };
}
