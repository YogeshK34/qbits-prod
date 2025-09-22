/**
 * @type import('hardhat/config').HardhatUserConfig
 */
 
require('@nomiclabs/hardhat-ethers');
require('./tasks/accounts');
require('./tasks/check-balance');

module.exports = {
  solidity: "0.8.24",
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
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  },
};