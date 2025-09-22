/**
 * Script to start a Hardhat node and output the available test accounts
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Starting Hardhat local network...');

// Start Hardhat node in a separate process
const hardhatProcess = spawn('npx', ['hardhat', 'node'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true
});

const outputFile = path.join(__dirname, 'hardhat-accounts.json');

// Process the output to extract account information
let output = '';
hardhatProcess.stdout.on('data', (data) => {
  const chunk = data.toString();
  output += chunk;
  
  // Look for account information in the output
  if (chunk.includes('Account #') && chunk.includes('Private Key')) {
    console.log(chunk);
  }
  
  // Check if we have all 20 accounts
  const accounts = [];
  const lines = output.split('\n');
  
  for (const line of lines) {
    if (line.includes('Account #') && line.includes('Private Key')) {
      const address = line.match(/0x[a-fA-F0-9]{40}/)[0];
      const privateKey = line.match(/0x[a-fA-F0-9]{64}/)[0];
      accounts.push({ address, privateKey });
    }
  }
  
  // Once we have all accounts, save them to a file
  if (accounts.length >= 20) {
    fs.writeFileSync(outputFile, JSON.stringify(accounts, null, 2));
    console.log(`\nAccounts saved to ${outputFile}`);
    console.log('\nHardhat node is running. Press Ctrl+C to stop.');
  }
});

hardhatProcess.stderr.on('data', (data) => {
  console.error(`Hardhat error: ${data}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('Stopping Hardhat node...');
  process.kill(-hardhatProcess.pid);
  process.exit();
});

hardhatProcess.on('close', (code) => {
  console.log(`Hardhat node exited with code ${code}`);
  process.exit(code);
});