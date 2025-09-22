const { task, types } = require("hardhat/config");

task("check-balance", "Checks the balance of an address")
  .addPositionalParam("address", "The address to check", undefined, types.string, true) // Optional address parameter
  .setAction(async ({ address }, { ethers }) => {
    // If no address is provided, use the first signer's address
    if (!address) {
      const [defaultAccount] = await ethers.getSigners();
      address = defaultAccount.address;
    }
    
    // Get the balance
    const balance = await ethers.provider.getBalance(address);

    console.log("Account address:", address);
    console.log("Account balance:", ethers.utils.formatEther(balance), "ETH");
  });

module.exports = {};