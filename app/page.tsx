"use client"
import { Badge } from "@/components/ui/badge"
import { QuantumWallet } from "@/components/quantum-wallet"

export default function DilithiumWalletDemo() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 text-balance">Quantum-Resistant Ethereum Wallet</h1>
          <p className="text-xl text-muted-foreground text-balance">
            True Hybrid ECDSA + CRYSTALS-Dilithium Wallet for Post-Quantum Security
          </p>
          <div className="flex justify-center gap-2 mt-4">
            <Badge variant="secondary">Post-Quantum</Badge>
            <Badge variant="secondary">True Hybrid Signatures</Badge>
            <Badge variant="secondary">CRYSTALS-Dilithium</Badge>
            <Badge variant="secondary">Ethereum Compatible</Badge>
          </div>
        </div>

        <div className="mt-10">
          <QuantumWallet />
        </div>
      </div>
    </div>
  )
}
