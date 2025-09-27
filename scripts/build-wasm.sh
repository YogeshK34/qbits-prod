#!/bin/bash

# Auto-build script for WebAssembly module
# This script attempts to build the WebAssembly module if Emscripten is available

echo "🔍 Checking for WebAssembly build requirements..."

# Check if we're in the right directory
if [ ! -d "wasm" ]; then
    echo "⚠️  WebAssembly source directory not found"
    echo "   Continuing with fallback WebAssembly implementation"
    exit 0
fi

# Check if WebAssembly files already exist
if [ -f "wasm/dilithium.wasm" ] && [ -f "wasm/dilithium.js" ]; then
    echo "✅ WebAssembly files already exist"
    exit 0
fi

# Check if Emscripten is available
if command -v emcc &> /dev/null; then
    echo "✅ Emscripten found - building WebAssembly module..."
    
    cd wasm
    
    # Run the build
    if ./build.sh; then
        echo "✅ WebAssembly build completed successfully"
        echo "   Generated files:"
        [ -f "dilithium.wasm" ] && echo "   📁 dilithium.wasm ($(du -h dilithium.wasm | cut -f1))"
        [ -f "dilithium.js" ] && echo "   📁 dilithium.js ($(du -h dilithium.js | cut -f1))"
    else
        echo "⚠️  WebAssembly build failed - will use fallback implementation"
    fi
    
    cd ..
else
    echo "⚠️  Emscripten not found - using fallback WebAssembly implementation"
    echo ""
    echo "To build the optimized WebAssembly module:"
    echo "1. Install Emscripten SDK:"
    echo "   git clone https://github.com/emscripten-core/emsdk.git"
    echo "   cd emsdk && ./emsdk install latest && ./emsdk activate latest"
    echo "   source ./emsdk_env.sh"
    echo "2. Run: cd wasm && ./build.sh"
    echo ""
fi

echo "Ready to use CRYSTALS-Dilithium implementation!"