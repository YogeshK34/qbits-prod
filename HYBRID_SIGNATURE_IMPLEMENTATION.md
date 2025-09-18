# True Hybrid Signature Implementation (FS-FS)

This project implements a true hybrid signature scheme combining ECDSA and Dilithium, following the FS-FS approach described in "A Note on Hybrid Signature Schemes" by Nina Bindel and Britta Hale.

## Key Features

This implementation provides two approaches:

1. **Standard Concatenation Approach**: Simple concatenation of ECDSA and Dilithium signatures
2. **True Hybrid FS-FS Approach**: Implementation of Algorithms 10 & 11 from the paper

The true hybrid approach satisfies all three properties:

- **Proof Composability**: Security reduces to the security of the underlying algorithms
- **Strong Non-Separability (SNS)**: Cannot separate the hybrid signature into valid individual signatures
- **Simultaneous Verification**: Both components must verify successfully

## Files

- `lib/hybrid-signature.ts`: Core implementation of both signature approaches
- `lib/hybrid-signature-test.ts`: Test implementation with examples
- `scripts/test-hybrid-signatures.js`: CLI script to run tests

## Installation

Make sure you have all dependencies installed:

```bash
npm install
```

## Testing

Run the hybrid signature tests:

```bash
npm run test-hybrid
```

## Implementation Details

### Key Generation

Both approaches use the same key generation function:

```typescript
const keyPair = generateHybridKeyPair();
```

This generates both ECDSA and Dilithium key pairs.

### Standard Approach

The standard approach simply generates separate signatures for each algorithm and combines them:

```typescript
const message = new TextEncoder().encode('Your message here');
const standardSignature = signStandard(message, keyPair.privateKey);
const verified = verifyStandard(message, standardSignature, keyPair.publicKey);
```

### True Hybrid Approach

The true hybrid approach follows Algorithms 10 & 11 from the paper:

```typescript
const message = new TextEncoder().encode('Your message here');
const trueHybridSignature = signTrueHybrid(message, keyPair.privateKey);
const verified = verifyTrueHybrid(message, trueHybridSignature, keyPair.publicKey);
```

## Algorithm 10 Implementation (Signing)

1. **Generate random values**: One for ECDSA, one for Dilithium
2. **Generate commitments**: Using the random values and private keys
3. **Calculate shared challenge hash**: From both commitments and message hash
4. **Calculate responses**: Using challenge hash, random values, and private keys
5. **Return hybrid signature**: The challenge hash and both responses

## Algorithm 11 Implementation (Verification)

1. **Recover commitments**: From challenge hash, responses, and public keys
2. **Verify individual components**: Check if both ECDSA and Dilithium components are valid
3. **Implement Simultaneous Verification**: Check if recomputed challenge hash matches the one in the signature
4. **Return verification result**: Only true if all checks pass

## Security Notes

This implementation:

1. Uses secp256k1 for ECDSA (same as Ethereum)
2. Includes a mock implementation of Dilithium (replace with a real library in production)
3. Uses SHA-256 for message and challenge hashing
4. Implements Strong Non-Separability by design (verification fails if either component is invalid)

## Production Considerations

For production use:

1. Replace the mock Dilithium implementation with an official library (PQClean, OQS, etc.)
2. Ensure the ECDSA implementation is properly secured against timing attacks
3. Use hardware-based random number generation if available
4. Add additional security measures like key protection

## Size Comparison

The true hybrid approach reduces signature size compared to naive concatenation by:

- One challenge hash length (32 bytes for SHA-256)
- Size savings depends on the specific algorithms and parameters used

## References

- "A Note on Hybrid Signature Schemes" by Nina Bindel and Britta Hale
- CRYSTALS-Dilithium: [https://pq-crystals.org/dilithium/](https://pq-crystals.org/dilithium/)
- Open Quantum Safe (OQS): [https://openquantumsafe.org/](https://openquantumsafe.org/)