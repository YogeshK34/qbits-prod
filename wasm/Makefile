# Makefile for building CRYSTALS-Dilithium WebAssembly module
# Requires Emscripten SDK (emsdk) to be installed and activated

CC = emcc
CFLAGS = -O3 -s WASM=1 -s EXPORTED_RUNTIME_METHODS='["cwrap","ccall"]' \
         -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=16MB \
         -s MAXIMUM_MEMORY=64MB -s STACK_SIZE=1MB \
         -s MODULARIZE=1 -s EXPORT_NAME='DilithiumModule' \
         -s ENVIRONMENT=web,node -s SINGLE_FILE=0 \
         --no-entry -Wno-unused-command-line-argument

SRCDIR = src
BUILDDIR = build
DISTDIR = ../

SOURCES = $(SRCDIR)/dilithium.c
HEADERS = $(SRCDIR)/dilithium.h

# Default target
all: $(DISTDIR)/dilithium.wasm $(DISTDIR)/dilithium.js

# Create build directory
$(BUILDDIR):
	mkdir -p $(BUILDDIR)

# Build WebAssembly module
$(DISTDIR)/dilithium.wasm $(DISTDIR)/dilithium.js: $(SOURCES) $(HEADERS) | $(BUILDDIR)
	$(CC) $(CFLAGS) $(SOURCES) -o $(BUILDDIR)/dilithium.js
	cp $(BUILDDIR)/dilithium.wasm $(DISTDIR)/
	cp $(BUILDDIR)/dilithium.js $(DISTDIR)/

# Development build with debugging symbols
debug: CFLAGS += -g -s ASSERTIONS=1 -s SAFE_HEAP=1
debug: $(DISTDIR)/dilithium.wasm $(DISTDIR)/dilithium.js

# Optimized production build
production: CFLAGS += -s AGGRESSIVE_VARIABLE_ELIMINATION=1 -s ELIMINATE_DUPLICATE_FUNCTIONS=1
production: $(DISTDIR)/dilithium.wasm $(DISTDIR)/dilithium.js

# Clean build artifacts
clean:
	rm -rf $(BUILDDIR)
	rm -f $(DISTDIR)/dilithium.wasm
	rm -f $(DISTDIR)/dilithium.js

# Install Emscripten (run this first if you don't have emsdk)
install-emsdk:
	@echo "To install Emscripten SDK:"
	@echo "1. git clone https://github.com/emscripten-core/emsdk.git"
	@echo "2. cd emsdk"
	@echo "3. ./emsdk install latest"
	@echo "4. ./emsdk activate latest"
	@echo "5. source ./emsdk_env.sh"

# Test if emcc is available
check-emcc:
	@which emcc || (echo "Emscripten not found. Run 'make install-emsdk' for installation instructions." && exit 1)

# Build with Emscripten check
build: check-emcc all

.PHONY: all debug production clean install-emsdk check-emcc build