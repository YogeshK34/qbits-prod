import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';

const execPromise = util.promisify(exec);

export async function POST(request) {
  try {
    const body = await request.json();
    const { from, to, amount } = body;
    
    if (!to || !amount) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }
    
    // Execute the transaction script
    const command = `cd ${process.cwd()} && npx hardhat run scripts/send-transaction.js --network localhost "${to}" "${amount}"`;
    
    const { stdout, stderr } = await execPromise(command);
    // No need for file cleanup anymore
    
    if (stderr && !stderr.includes('Warning')) {
      console.error('Error sending transaction:', stderr);
      return NextResponse.json(
        { error: stderr },
        { status: 500 }
      );
    }
    
    // Extract transaction hash from stdout
    const txHashMatch = stdout.match(/Transaction hash: (0x[a-f0-9]+)/i);
    const txHash = txHashMatch ? txHashMatch[1] : null;
    
    console.log('Transaction result:', stdout);
    
    return NextResponse.json({
      success: true,
      message: `Successfully sent ${amount} ETH to ${to}`,
      txHash,
      details: stdout
    });
    
  } catch (error) {
    console.error('Error handling transaction request:', error);
    return NextResponse.json(
      { error: error.message || 'Unknown error occurred' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';