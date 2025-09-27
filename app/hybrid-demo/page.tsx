'use client';

import HybridSignatureDemo from '@/components/hybrid-signature-demo';
import { Button } from "@/components/ui/button";

export default function HybridDemoPage() {
  return (
    <main className="container mx-auto py-8 px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Quantum-Resistant Wallet Demo</h1>
        <p className="text-gray-600">
          Experience the future of blockchain security with ECDSA + Dilithium hybrid signatures on zkSync Era
        </p>
      </div>
      
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-2/3">
            <HybridSignatureDemo />
          </div>
          
          <div className="lg:w-1/3">
            <div className="border rounded-lg p-4 shadow-sm bg-white">
              <h2 className="text-lg font-bold mb-3">How It Works</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-sm">1. Key Generation</h3>
                  <p className="text-xs text-gray-600">
                    Creates both ECDSA (standard) and Dilithium (quantum-resistant) 
                    key pairs for dual-security.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-medium text-sm">2. Hybrid Signing</h3>
                  <p className="text-xs text-gray-600">
                    Transactions are signed using both signature schemes, ensuring 
                    security against both classical and quantum attacks.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-medium text-sm">3. zkSnark Verification</h3>
                  <p className="text-xs text-gray-600">
                    Signatures are verified using zero-knowledge proofs, preserving 
                    privacy while ensuring cryptographic validity.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-medium text-sm">4. zkRollup Submission</h3>
                  <p className="text-xs text-gray-600">
                    Verified transactions are submitted to zkSync Era's Layer 2 
                    for efficient processing and lower gas fees.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-medium text-sm">5. Batch Processing</h3>
                  <p className="text-xs text-gray-600">
                    Multiple transactions are batched together for efficiency, 
                    then verified by the verifier contract.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-medium text-sm">6. EVM Compatibility</h3>
                  <p className="text-xs text-gray-600">
                    The system maintains compatibility with Ethereum's EVM while 
                    adding post-quantum security guarantees.
                  </p>
                </div>
              </div>
              
              <div className="mt-6">
                <h3 className="font-medium text-sm mb-2">System Architecture</h3>
                <div className="bg-gray-50 p-3 rounded text-xs">
                  <p>• User Interface ↔ Hybrid Key Manager</p>
                  <p>• Dilithium + ECDSA Signatures</p>
                  <p>• zkSnark Proof Generation</p>
                  <p>• zkSync Era Layer 2</p>
                  <p>• Verifier Contract</p>
                  <p>• Layer 1 Settlement</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}