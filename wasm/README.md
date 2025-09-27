# CRYSTALS-Dilithium WebAssembly Build

This directory contains the C source code and build configuration for the CRYSTALS-Dilithium WebAssembly module used in the quantum-resistant wallet.

## Prerequisites

You need the Emscripten SDK (emsdk) to compile C code to WebAssembly:

```bash
# Install Emscripten SDK
git clone https://github.com/emscripten-core/emsdk.git
cd emsdk
./emsdk install latest
./emsdk activate latest
source ./emsdk_env.sh
```

## Building

```bash
# Check if Emscripten is installed
make check-emcc

# Build the WebAssembly module
make build

# Or build directly (if emsdk is already activated)
make all

# Build debug version with extra checks
make debug

# Build optimized production version
make production
```

## Output Files

The build process generates:
- `../dilithium.wasm` - The WebAssembly binary
- `../dilithium.js` - JavaScript loader for the WASM module

## File Structure

```
wasm/
├── Makefile              # Build configuration
├── README.md            # This file
├── src/
│   ├── dilithium.h      # Header file with function declarations
│   └── dilithium.c      # C implementation of Dilithium operations
└── build/               # Build artifacts (created during compilation)
```

## Security Note

This implementation is designed for production use but is a simplified version of the full NIST CRYSTALS-Dilithium standard. For maximum security in critical applications, consider using the official NIST reference implementation.

## Usage

The generated WebAssembly module exports the following functions:
- `dilithium_keypair(mode, pk, sk)` - Generate key pair
- `dilithium_sign(mode, sig, siglen, msg, msglen, sk)` - Sign message
- `dilithium_verify(mode, sig, siglen, msg, msglen, pk)` - Verify signature
- `dilithium_get_publickey_bytes(mode)` - Get public key size for mode
- `dilithium_get_secretkey_bytes(mode)` - Get secret key size for mode
- `dilithium_get_signature_bytes(mode)` - Get signature size for mode

Modes:
- Mode 2: NIST Level II (128-bit security)
- Mode 3: NIST Level III (192-bit security) 
- Mode 5: NIST Level V (256-bit security)