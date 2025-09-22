const hre = require("hardhat")

async function main() {
  // Look for Ethereum address in arguments
  const args = process.argv.slice(2)
  let walletAddress = null;
  let amount = "100.0" // Default to 100 ETH
  
  // Look for an Ethereum address pattern in the arguments
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('0x') && arg.length === 42) {
      walletAddress = arg;
      // Check if next argument is a number for the amount
      if (args[i+1] && !isNaN(parseFloat(args[i+1]))) {
        amount = args[i+1];
      }
      break;
    }
  }

  if (!walletAddress) {
    console.log("Usage: npx hardhat run scripts/fund-wallet.js --network localhost <wallet_address> [amount]")
    console.log(
      "Example: npx hardhat run scripts/fund-wallet.js --network localhost 0x2a919c9cd6f4128a854259ecdfccba7c651d0034 5.0",
    )
    return
  }

  if (!hre.ethers.isAddress(walletAddress)) {
    console.error("❌ Invalid Ethereum address:", walletAddress)
    return
  }

  const [deployer] = await hre.ethers.getSigners()

  console.log("Funding wallet:", walletAddress)
  console.log("Amount:", amount, "ETH")
  console.log("From account:", deployer.address)

  // Check deployer balance
  const deployerBalance = await hre.ethers.provider.getBalance(deployer.address)
  console.log("Deployer balance:", hre.ethers.formatEther(deployerBalance), "ETH")

  // Check wallet balance before
  const balanceBefore = await hre.ethers.provider.getBalance(walletAddress)
  console.log("Wallet balance before:", hre.ethers.formatEther(balanceBefore), "ETH")

  // Send transaction
  const tx = await deployer.sendTransaction({
    to: walletAddress,
    value: hre.ethers.parseEther(amount),
  })

  console.log("Transaction hash:", tx.hash)
  await tx.wait()

  // Check wallet balance after
  const balanceAfter = await hre.ethers.provider.getBalance(walletAddress)
  console.log("Wallet balance after:", hre.ethers.formatEther(balanceAfter), "ETH")

  console.log("✅ Funding complete!")
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
