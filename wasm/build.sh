#!/bin/bash

# Build script for CRYSTALS-Dilithium WebAssembly module
# This script compiles the C implementation to WebAssembly

set -e  # Exit on any error

echo "🚀 Building CRYSTALS-Dilithium WebAssembly Module"
echo "================================================="

# Check if we're in the right directory
if [ ! -f "Makefile" ]; then
    echo "❌ Error: Please run this script from the wasm/ directory"
    exit 1
fi

# Check if Emscripten is available
if ! command -v emcc &> /dev/null; then
    echo "❌ Error: Emscripten (emcc) not found in PATH"
    echo ""
    echo "To install Emscripten SDK:"
    echo "1. git clone https://github.com/emscripten-core/emsdk.git"
    echo "2. cd emsdk"
    echo "3. ./emsdk install latest"
    echo "4. ./emsdk activate latest"
    echo "5. source ./emsdk_env.sh"
    echo ""
    echo "Then try running this script again."
    exit 1
fi

echo "✅ Emscripten found: $(emcc --version | head -n1)"

# Clean previous build
echo "🧹 Cleaning previous build..."
make clean

# Build the WebAssembly module
echo "🔨 Compiling C code to WebAssembly..."
make all

# Check if build was successful
if [ -f "../dilithium.wasm" ] && [ -f "../dilithium.js" ]; then
    echo "✅ Build successful!"
    echo ""
    echo "Generated files:"
    echo "  📁 ../dilithium.wasm ($(du -h ../dilithium.wasm | cut -f1))"
    echo "  📁 ../dilithium.js ($(du -h ../dilithium.js | cut -f1))"
    echo ""
    echo "🎉 WebAssembly module is ready for use!"
else
    echo "❌ Build failed - output files not found"
    exit 1
fi