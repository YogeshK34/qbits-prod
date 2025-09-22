const { ethers } = require("hardhat")

async function main() {
  // Get the first signer by default
  const [defaultAccount] = await ethers.getSigners()
  
  // Define the address to check
  let addressToCheck = defaultAccount.address
  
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
    console.log("Using default address")
  }
  
  // Get the balance for the specified address
  const balance = await ethers.provider.getBalance(addressToCheck)

  console.log("Account address:", addressToCheck)
  console.log("Account balance:", ethers.utils.formatEther(balance), "ETH")
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
