"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"

import {
  signMessage,
  verifySignature,
  signHybridMessage,
  verifyHybridSignature,
} from "@/lib/crypto-utils"

export function HybridSignatureComparison() {
  const [message, setMessage] = useState("Test message for signature comparison")
  const [signatures, setSignatures] = useState<{[key: string]: any}>({})
  const [verifications, setVerifications] = useState<{[key: string]: boolean | null}>({})
  const [loading, setLoading] = useState(false)
  const [currentTab, setCurrentTab] = useState("comparison")
  const [comparisonMode, setComparisonMode] = useState<"standard" | "quantum-safe">("standard")

  const algorithms = {
    ecdsa: { name: "ECDSA P-256", color: "outline", securityLevel: "Classical" },
    "hybrid-standard": { name: "Hybrid (Standard Mode)", color: "secondary", securityLevel: "Quantum-Ready" },
    "hybrid-quantum": { name: "Hybrid (Quantum Mode)", color: "default", securityLevel: "Quantum-Safe" },
    dilithium3: { name: "CRYSTALS-Dilithium3", color: "default", securityLevel: "Quantum-Safe" },
  }

  const generateAllSignatures = async () => {
    setLoading(true)
    setSignatures({})
    setVerifications({})
    
    try {
      // Get ECDSA signature
      const ecdsaResult = await signMessage(message, "ecdsa")
      
      // Get Dilithium3 signature
      const dilithiumResult = await signMessage(message, "dilithium3")
      
      // Get Hybrid signatures in both modes
      const hybridStandardResult = await signHybridMessage(message, "standard")
      const hybridQuantumResult = await signHybridMessage(message, "quantum-safe")
      
      setSignatures({
        ecdsa: ecdsaResult,
        dilithium3: dilithiumResult,
        "hybrid-standard": hybridStandardResult,
        "hybrid-quantum": hybridQuantumResult,
      })
    } catch (error) {
      console.error("Error generating signatures:", error)
    } finally {
      setLoading(false)
    }
  }
  
  const verifyAllSignatures = async () => {
    if (Object.keys(signatures).length === 0) return
    
    setLoading(true)
    const newVerifications: {[key: string]: boolean | null} = {}
    
    try {
      // Verify ECDSA
      if (signatures.ecdsa) {
        newVerifications.ecdsa = await verifySignature(
          message, 
          signatures.ecdsa.signature, 
          signatures.ecdsa.publicKey, 
          "ecdsa"
        )
      }
      
      // Verify Dilithium3
      if (signatures.dilithium3) {
        newVerifications.dilithium3 = await verifySignature(
          message, 
          signatures.dilithium3.signature, 
          signatures.dilithium3.publicKey, 
          "dilithium3"
        )
      }
      
      // Verify Hybrid Standard
      if (signatures["hybrid-standard"]) {
        newVerifications["hybrid-standard"] = await verifyHybridSignature(
          message, 
          signatures["hybrid-standard"].signature, 
          signatures["hybrid-standard"].publicKey, 
          "standard"
        )
      }
      
      // Verify Hybrid Quantum
      if (signatures["hybrid-quantum"]) {
        newVerifications["hybrid-quantum"] = await verifyHybridSignature(
          message, 
          signatures["hybrid-quantum"].signature, 
          signatures["hybrid-quantum"].publicKey, 
          "quantum-safe"
        )
      }
      
      setVerifications(newVerifications)
    } catch (error) {
      console.error("Error verifying signatures:", error)
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    // Reset verifications when message changes
    setVerifications({})
  }, [message])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Hybrid Signature Comparison</CardTitle>
          <CardDescription>
            Compare traditional, hybrid, and quantum-safe signature schemes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="text-sm font-medium mb-2 block">Message</label>
                <textarea
                  className="w-full min-h-[80px] p-2 border rounded-md"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter message to sign..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium mb-2 block">Actions</label>
                <div className="space-y-2">
                  <Button 
                    onClick={generateAllSignatures} 
                    disabled={loading || !message.trim()} 
                    className="w-full"
                  >
                    Generate All Signatures
                  </Button>
                  <Button 
                    onClick={verifyAllSignatures} 
                    disabled={loading || Object.keys(signatures).length === 0} 
                    variant="outline" 
                    className="w-full"
                  >
                    Verify All Signatures
                  </Button>
                </div>
              </div>
            </div>

            {loading && (
              <div className="w-full">
                <Progress value={50} className="w-full" />
                <p className="text-sm text-center mt-2 text-muted-foreground">Processing signatures...</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {Object.keys(signatures).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Signature Analysis</CardTitle>
            <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="comparison">Comparison</TabsTrigger>
                <TabsTrigger value="security">Security Analysis</TabsTrigger>
                <TabsTrigger value="visualization">Visualization</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <TabsContent value="comparison" className="space-y-6 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border rounded-lg p-4 space-y-3">
                  <h3 className="font-medium text-lg">Size Comparison</h3>
                  <div className="space-y-4">
                    {Object.entries(signatures).map(([algo, data]) => (
                      <div key={`size-${algo}`} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="flex items-center gap-2">
                            {algorithms[algo as keyof typeof algorithms]?.name}
                            <Badge variant={algorithms[algo as keyof typeof algorithms]?.color as any}>
                              {algorithms[algo as keyof typeof algorithms]?.securityLevel}
                            </Badge>
                          </span>
                          <span className="font-mono">{data.signatureSize} bytes</span>
                        </div>
                        <Progress 
                          value={data.signatureSize / signatures.dilithium3.signatureSize * 100} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border rounded-lg p-4 space-y-3">
                  <h3 className="font-medium text-lg">Speed Comparison</h3>
                  <div className="space-y-4">
                    {Object.entries(signatures).map(([algo, data]) => (
                      <div key={`speed-${algo}`} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{algorithms[algo as keyof typeof algorithms]?.name}</span>
                          <span className="font-mono">{data.signingTime.toFixed(2)} ms</span>
                        </div>
                        <Progress 
                          value={100 - (data.signingTime / 50 * 100)} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-lg mb-3">Verification Results</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(signatures).map(([algo, _]) => (
                    <div key={`verify-${algo}`} className="p-3 bg-background rounded-md border">
                      <div className="text-sm font-medium mb-2">
                        {algorithms[algo as keyof typeof algorithms]?.name}
                      </div>
                      <div className="flex items-center">
                        {verifications[algo] === undefined || verifications[algo] === null ? (
                          <Badge variant="outline" className="w-full justify-center">Unverified</Badge>
                        ) : verifications[algo] ? (
                          <Badge variant="default" className="w-full justify-center">Valid</Badge>
                        ) : (
                          <Badge variant="destructive" className="w-full justify-center">Invalid</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="security" className="pt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium text-lg mb-3">Classical Security</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span>ECDSA P-256</span>
                        <Badge variant="secondary">Very Strong</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Hybrid (Standard Mode)</span>
                        <Badge variant="secondary">Very Strong</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Hybrid (Quantum Mode)</span>
                        <Badge variant="secondary">Very Strong</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>CRYSTALS-Dilithium3</span>
                        <Badge variant="secondary">Very Strong</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium text-lg mb-3">Quantum Security</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span>ECDSA P-256</span>
                        <Badge variant="destructive">Vulnerable</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Hybrid (Standard Mode)</span>
                        <Badge variant="secondary">Partially Protected</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Hybrid (Quantum Mode)</span>
                        <Badge variant="default">Quantum-Safe</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>CRYSTALS-Dilithium3</span>
                        <Badge variant="default">Quantum-Safe</Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <Alert className="mt-4">
                  <AlertDescription>
                    <strong>Hybrid Mode Explanation:</strong> The hybrid signature scheme provides a migration path
                    from classical to post-quantum cryptography. In standard mode, it primarily relies on classical 
                    cryptography (ECDSA) with a small quantum-resistant component, offering much smaller signatures.
                    In quantum mode, it switches to full Dilithium implementation for complete quantum security.
                  </AlertDescription>
                </Alert>
              </div>
            </TabsContent>

            <TabsContent value="visualization" className="pt-2">
              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="flex items-center space-x-2 bg-secondary/20 p-2 rounded-md">
                    <span className="text-sm font-medium">Threat Model:</span>
                    <button
                      onClick={() => setComparisonMode("standard")}
                      className={`px-3 py-1 text-sm rounded-md transition-colors ${
                        comparisonMode === "standard" 
                          ? "bg-secondary text-secondary-foreground" 
                          : "hover:bg-secondary/50"
                      }`}
                    >
                      Classical
                    </button>
                    <button
                      onClick={() => setComparisonMode("quantum-safe")}
                      className={`px-3 py-1 text-sm rounded-md transition-colors ${
                        comparisonMode === "quantum-safe" 
                          ? "bg-secondary text-secondary-foreground" 
                          : "hover:bg-secondary/50"
                      }`}
                    >
                      Quantum
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border rounded-lg p-4 space-y-4">
                    <h3 className="font-medium text-lg">Size vs Security Balance</h3>
                    <div className="aspect-square bg-background relative border rounded-lg p-2">
                      <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center">
                        <div className="text-center text-muted-foreground">
                          {comparisonMode === "standard" ? (
                            <p>In a classical threat model, hybrid signatures offer the best balance between size and security</p>
                          ) : (
                            <p>When quantum threats are considered, full Dilithium provides necessary security with size tradeoff</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Visualization shows relative positioning of signature schemes based on size and security requirements.
                      {comparisonMode === "standard" ? (
                        <span className="block mt-2 text-secondary-foreground">
                          Hybrid signatures in standard mode use ~97% less space than full Dilithium with classical security.
                        </span>
                      ) : (
                        <span className="block mt-2 text-primary-foreground">
                          Full Dilithium or hybrid quantum mode provide complete protection against quantum threats.
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border rounded-lg p-4 space-y-4">
                    <h3 className="font-medium text-lg">Recommended Usage</h3>
                    <div className="space-y-3">
                      <div className="p-3 border rounded-md">
                        <h4 className="font-medium">ECDSA P-256</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          Suitable for applications with low to medium security requirements 
                          where quantum threats are not an immediate concern.
                        </p>
                      </div>
                      <div className="p-3 border rounded-md bg-secondary/10">
                        <h4 className="font-medium">Hybrid (Standard Mode)</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          Ideal for transitioning applications - maintains small signature size 
                          while adding partial quantum resistance. Ready to upgrade security when needed.
                        </p>
                      </div>
                      <div className="p-3 border rounded-md">
                        <h4 className="font-medium">Hybrid (Quantum Mode)</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          For applications requiring full quantum security but with the option
                          to downgrade to standard mode when lower overhead is needed.
                        </p>
                      </div>
                      <div className="p-3 border rounded-md">
                        <h4 className="font-medium">CRYSTALS-Dilithium3</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          For high-security systems requiring permanent quantum resistance
                          and where signature size is not a primary concern.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </CardContent>
        </Card>
      )}
    </div>
  )
}