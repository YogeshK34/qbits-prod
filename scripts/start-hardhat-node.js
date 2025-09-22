/**
 * Script to start a Hardhat node
 */

const { spawn } = require('child_process');
const { ethers } = require('hardhat');

// Start the Hardhat node
console.log('Starting Hardhat node...');

// Check if the node is already running
try {
  const provider = new ethers.providers.JsonRpcProvider('http://localhost:8545');
  
  provider.getBlockNumber()
    .then(blockNumber => {
      console.log(`✅ Hardhat node is already running (current block: ${blockNumber})`);
      printAccounts();
    })
    .catch(() => {
      startNode();
    });
} catch (error) {
  startNode();
}

function startNode() {
  const nodeProcess = spawn('npx', ['hardhat', 'node'], {
    stdio: 'inherit'
  });
  
  // Handle process events
  nodeProcess.on('error', (err) => {
    console.error('Failed to start Hardhat node:', err);
    process.exit(1);
  });
  
  nodeProcess.on('close', (code) => {
    console.log(`Hardhat node exited with code ${code}`);
    process.exit(code);
  });
  
  // Print the accounts after a delay to let the node start
  setTimeout(printAccounts, 5000);
}

async function printAccounts() {
  try {
    // Run the hardhat accounts task to display accounts
    const accountsProcess = spawn('npx', ['hardhat', 'accounts'], {
      stdio: 'inherit'
    });
    
    // Print instructions
    console.log('\nTo fund a wallet:');
    console.log('  npm run fund -- <recipient-address> <amount>');
    console.log('\nTo check balance:');
    console.log('  npm run check-balance -- <address>');
    console.log('\nTo test a hybrid transaction:');
    console.log('  npm run test-tx -- <sender-private-key> <receiver-address> <amount>');
    console.log('\nPress Ctrl+C to stop the Hardhat node when finished.');
  } catch (error) {
    console.error('Error printing accounts:', error);
  }
}