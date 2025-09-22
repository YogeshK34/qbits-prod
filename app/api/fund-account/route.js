import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';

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
    
    // Execute the fund-wallet script
    const command = `cd ${process.cwd()} && npx hardhat run scripts/fund-wallet.js --network localhost "${to}" "${amount}"`;
    
    const { stdout, stderr } = await execPromise(command);
    
    if (stderr) {
      console.error('Error funding account:', stderr);
      return NextResponse.json(
        { error: stderr },
        { status: 500 }
      );
    }
    
    console.log('Funding result:', stdout);
    
    return NextResponse.json({
      success: true,
      message: `Successfully funded ${to} with ${amount} ETH`,
      details: stdout
    });
    
  } catch (error) {
    console.error('Error handling funding request:', error);
    return NextResponse.json(
      { error: error.message || 'Unknown error occurred' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';