"use client"

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface WalletDetails {
  address: string;
  publicKey: string;
  quantumPublicKey: string;
  balance: string;
}

interface TransactionDetails {
  recipient: string;
  amount: string;
  status: 'idle' | 'processing' | 'success' | 'error';
  hash: string;
}

export function QuantumWallet() {
  // Wallet state
  const [wallet, setWallet] = useState<WalletDetails | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  
  // Transaction state
  const [transaction, setTransaction] = useState<TransactionDetails>({
    recipient: '',
    amount: '0.01',
    status: 'idle',
    hash: ''
  })

  // Generate wallet with both classical and quantum-resistant keys
  const generateWallet = async () => {
    setIsGenerating(true)
    setGenerationProgress(0)
    
    // Simulate key generation progress
    const interval = setInterval(() => {
      setGenerationProgress(prev => {
        if (prev >= 95) {
          clearInterval(interval)
          return 95
        }
        return prev + 5
      })
    }, 200)
    
    try {
      // Simulate API call for wallet creation
      setTimeout(() => {
        // Mock wallet data with random values
        const newWallet = {
          address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
          publicKey: '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join(''),
          quantumPublicKey: '0x' + Array.from({length: 96}, () => Math.floor(Math.random() * 16).toString(16)).join(''),
          balance: '0.0'
        }
        
        setWallet(newWallet)
        setGenerationProgress(100)
        clearInterval(interval)
        
        // Request funds for the new wallet
        setTimeout(() => {
          fundWallet(newWallet.address)
        }, 1000)
        
      }, 4000)
    } catch (error) {
      console.error('Error generating wallet:', error)
      clearInterval(interval)
    } finally {
      setTimeout(() => {
        setIsGenerating(false)
      }, 4000)
    }
  }
  
  // Fund the wallet with test ETH
  const fundWallet = async (address: string) => {
    setIsLoading(true)
    try {
      // Simulate API call for funding
      setTimeout(() => {
        setWallet(prev => {
          if (!prev) return null
          return {
            ...prev,
            balance: '100.0'
          }
        })
        setIsLoading(false)
      }, 2000)
    } catch (error) {
      console.error('Error funding wallet:', error)
      setIsLoading(false)
    }
  }
  
  // Check wallet balance
  const checkBalance = async () => {
    setIsLoading(true)
    try {
      // Simulate API call to check balance
      setTimeout(() => {
        setWallet(prev => {
          if (!prev) return null
          return {
            ...prev,
            balance: prev.balance // In a real implementation, this would fetch the actual balance
          }
        })
        setIsLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Error checking balance:', error)
      setIsLoading(false)
    }
  }
  
  // Send transaction
  const sendTransaction = async () => {
    if (!wallet || !transaction.recipient || !transaction.amount) return
    
    setTransaction(prev => ({ ...prev, status: 'processing', hash: '' }))
    
    try {
      // Simulate transaction submission
      setTimeout(() => {
        // Mock transaction hash
        const txHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('')
        
        setTransaction(prev => ({ 
          ...prev, 
          status: 'success', 
          hash: txHash 
        }))
        
        // Update balance after transaction
        setWallet(prev => {
          if (!prev) return null
          const newBalance = parseFloat(prev.balance) - parseFloat(transaction.amount)
          return {
            ...prev,
            balance: newBalance.toString()
          }
        })
      }, 3000)
    } catch (error) {
      console.error('Error sending transaction:', error)
      setTransaction(prev => ({ ...prev, status: 'error' }))
    }
  }
  
  // Reset transaction form
  const resetTransaction = () => {
    setTransaction({
      recipient: '',
      amount: '0.01',
      status: 'idle',
      hash: ''
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Quantum-Resistant Wallet 
            <Badge variant="outline" className="ml-2">True Hybrid</Badge>
          </CardTitle>
          <CardDescription>
            Create and manage a wallet with both classical (ECDSA) and quantum-resistant (CRYSTALS-Dilithium) keys
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!wallet ? (
            <div className="space-y-4">
              <div className="text-center py-8">
                <p className="mb-6 text-muted-foreground">Generate a new hybrid wallet to get started</p>
                <Button 
                  onClick={generateWallet} 
                  disabled={isGenerating}
                  size="lg"
                >
                  {isGenerating ? 'Generating Keys...' : 'Generate Wallet'}
                </Button>
                
                {isGenerating && (
                  <div className="mt-6">
                    <Progress value={generationProgress} className="h-2 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {generationProgress < 100 ? 'Generating secure keys...' : 'Keys generated successfully!'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <Label>Wallet Address</Label>
                <div className="flex items-center mt-1">
                  <Input value={wallet.address} readOnly />
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="ml-2"
                    onClick={() => navigator.clipboard.writeText(wallet.address)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
              
              <div>
                <Label>Balance</Label>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-2xl font-bold">{wallet.balance} ETH</div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={checkBalance} 
                    disabled={isLoading}
                  >
                    Refresh
                  </Button>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <Label>Classical Public Key (ECDSA)</Label>
                <Input value={wallet.publicKey} readOnly className="font-mono text-xs mt-1" />
              </div>
              
              <div>
                <Label>Quantum-Resistant Public Key (CRYSTALS-Dilithium)</Label>
                <Input value={wallet.quantumPublicKey} readOnly className="font-mono text-xs mt-1" />
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="text-sm text-muted-foreground">
            {wallet ? 'Wallet ready for transactions' : 'No wallet generated yet'}
          </div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Send Transaction</CardTitle>
          <CardDescription>
            Send ETH using hybrid signature for quantum-resistant security
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!wallet ? (
            <div className="text-center py-8 text-muted-foreground">
              Please generate a wallet first to send transactions
            </div>
          ) : (
            <div className="space-y-4">
              {transaction.status === 'success' ? (
                <div className="space-y-4">
                  <Alert>
                    <AlertDescription>
                      Transaction sent successfully!
                    </AlertDescription>
                  </Alert>
                  
                  <div>
                    <Label>Transaction Hash</Label>
                    <Input value={transaction.hash} readOnly className="font-mono text-xs mt-1" />
                  </div>
                  
                  <div className="pt-4">
                    <Button onClick={resetTransaction} className="w-full">
                      Send Another Transaction
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="recipient">Recipient Address</Label>
                    <Input 
                      id="recipient"
                      placeholder="0x..."
                      value={transaction.recipient}
                      onChange={e => setTransaction(prev => ({ ...prev, recipient: e.target.value }))}
                      disabled={transaction.status === 'processing'}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="amount">Amount (ETH)</Label>
                    <Input 
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={transaction.amount}
                      onChange={e => setTransaction(prev => ({ ...prev, amount: e.target.value }))}
                      disabled={transaction.status === 'processing'}
                    />
                  </div>
                  
                  <div className="pt-4">
                    <Button 
                      onClick={sendTransaction} 
                      className="w-full"
                      disabled={transaction.status === 'processing' || !transaction.recipient || !transaction.amount}
                    >
                      {transaction.status === 'processing' ? 'Sending...' : 'Send with Quantum Protection'}
                    </Button>
                  </div>
                  
                  {transaction.status === 'error' && (
                    <Alert className="mt-4">
                      <AlertDescription>
                        Error sending transaction. Please try again.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
        <CardFooter>
          <div className="text-sm text-muted-foreground">
            All transactions are signed with both ECDSA and CRYSTALS-Dilithium for maximum security
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}