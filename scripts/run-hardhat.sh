#!/bin/bash

# Check if the Hardhat node is already running
if nc -z localhost 8545 2>/dev/null; then
  echo "✅ Hardhat node is already running on port 8545"
else
  # Try alternative check if nc is not available
  if ! command -v nc &> /dev/null; then
    if lsof -i:8545 -t &>/dev/null; then
      echo "✅ Hardhat node is already running on port 8545"
      ALREADY_RUNNING=true
    fi
  fi
  
  if [ -z "$ALREADY_RUNNING" ]; then
  echo "Starting Hardhat node..."
  npx hardhat node &
  echo "⏳ Waiting for Hardhat node to start..."
  sleep 5
  echo "✅ Hardhat node should now be running on http://localhost:8545"
  fi
fi

# Print available test accounts
echo "Available test accounts:"
npx hardhat accounts

# Print instructions
echo ""
echo "To fund a wallet, use: npm run fund -- <recipient-address> <amount>"
echo "To check balance, use: npm run check-balance -- <address>"
echo "To test a hybrid transaction, use: npm run test-tx -- <sender-private-key> <receiver-address> <amount>"
echo ""
echo "Press Ctrl+C to stop the Hardhat node when finished."

# Keep the script running
tail -f /dev/null
tail -f /dev/null