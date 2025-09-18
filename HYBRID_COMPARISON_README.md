# Hybrid Signature Comparison Component

This component provides an interactive visualization and comparison of different signature schemes, with a focus on hybrid approaches that combine classical and post-quantum cryptography.

## Component Overview

The hybrid signature comparison component demonstrates the key differences between:

1. **ECDSA P-256**: Traditional elliptic curve signature algorithm
2. **CRYSTALS-Dilithium**: Post-quantum lattice-based signature algorithm
3. **Hybrid Standard Mode**: Uses ECDSA with small quantum-resistant proof
4. **Hybrid Quantum Mode**: Full Dilithium implementation for quantum security

## Features

The comparison includes:

- **Side-by-side signature generation**: Create signatures using all methods for comparison
- **Size comparison**: Visual representation of signature sizes
- **Speed comparison**: Performance metrics for each algorithm
- **Security analysis**: Comparing classical and quantum security levels
- **Verification demonstration**: Verify signatures from all schemes
- **Interactive threat model**: Toggle between classical and quantum threat scenarios

## How to Use the Component

The component can be accessed through the "Hybrid Signatures" tab in the main application interface. It allows users to:

1. Enter a custom message to sign
2. Generate signatures using all methods
3. Verify all signatures
4. Explore the different aspects of each signature scheme through the tabs:
   - Comparison (sizes and speeds)
   - Security Analysis
   - Visual Representation

## Understanding the Hybrid Approaches

Our application implements two different hybrid approaches:

### 1. Simple Hybrid (Standard/Quantum Mode)

This is the approach demonstrated in the HybridSignatureComparison component:

- **Standard Mode**:
  - Optimized for environments where quantum computing threats are not immediate
  - Uses mainly ECDSA for the actual signing
  - Includes a small quantum-resistant proof component
  - Results in signatures ~97% smaller than full Dilithium
  - Provides a transition path to full quantum security

- **Quantum Mode**:
  - For environments requiring full quantum resistance
  - Uses complete Dilithium implementation
  - Provides NIST Level 3 quantum security
  - Larger signatures but complete future-proofing
  - No compromise on quantum security

### 2. True FS-FS Hybrid (See FS-FS_HYBRID_SIGNATURE_README.md)

This is the more sophisticated approach described in the other documentation:

- Implements the mathematical FS-FS hybrid approach from academic research
- Uses a shared challenge hash
- Provides Strong Non-Separability (SNS)
- More complex but cryptographically stronger construction

## Key Implementation Files

- `components/hybrid-signature-comparison.tsx`: The visual comparison component
- `lib/crypto-utils.ts`: Contains the simplified hybrid signature implementation
- `lib/hybrid-signature.ts`: Contains the true FS-FS hybrid implementation

## Recommended Use Cases

1. **ECDSA**: Current applications where size and speed are critical
2. **Hybrid Standard**: Applications preparing for quantum transition
3. **Hybrid Quantum/Dilithium**: High-security applications requiring quantum resistance

## Related Resources

- See `HYBRID_SIGNATURE_IMPLEMENTATION.md` for full implementation details
- Explore the `lib/crypto-utils.ts` file for the core cryptographic functions
- Check `FS-FS_HYBRID_SIGNATURE_README.md` for mathematical details of the true hybrid approach