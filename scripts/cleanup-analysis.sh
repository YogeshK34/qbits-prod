#!/bin/bash

# Production Readiness Cleanup Script
# This script helps identify and clean up deprecated/mock implementations

echo "🧹 Production Readiness Cleanup Analysis"
echo "========================================"
echo ""

# Define file arrays
declare -a PRODUCTION_READY=(
    "lib/dilithium-wasm.js"
    "lib/true-hybrid-bridge.js" 
    "lib/zk-snark-dilithium.js"
    "lib/crypto-utils.ts"
    "lib/ethereum-utils.ts"
    "lib/utils.ts"
)

declare -a DEPRECATED_FILES=(
    "lib/hybrid-signature-browser.js"
    "lib/hybrid-signature-wasm-final.js"
    "lib/hybrid-signature-wasm.js"
    "lib/hybrid-signature-wasm.ts"
    "lib/hybrid-signature.ts"
    "lib/hybrid-signature-test.ts"
)

declare -a OUTDATED_SCRIPTS=(
    "scripts/test-hybrid-wasm.js"
    "scripts/test-hybrid-wasm-fixed.js"
    "scripts/run-hybrid-wasm-demo.js"
    "scripts/dilithium-api-test.js"
    "scripts/direct-hybrid-test.js"
    "scripts/run-hybrid-test.js"
)

# Function to check if file exists and get info
check_file() {
    local file=$1
    if [ -f "$file" ]; then
        local size=$(du -h "$file" | cut -f1)
        local lines=$(wc -l < "$file" 2>/dev/null || echo "0")
        echo "  ✓ $file ($size, $lines lines)"
        return 0
    else
        echo "  ✗ $file (missing)"
        return 1
    fi
}

# Check production ready files
echo "✅ PRODUCTION READY FILES:"
echo "=========================="
prod_count=0
for file in "${PRODUCTION_READY[@]}"; do
    if check_file "$file"; then
        ((prod_count++))
    fi
done
echo "Total: $prod_count/${#PRODUCTION_READY[@]} production files found"
echo ""

# Check deprecated files  
echo "❌ DEPRECATED FILES (should be removed):"
echo "======================================="
deprecated_count=0
deprecated_size=0
for file in "${DEPRECATED_FILES[@]}"; do
    if [ -f "$file" ]; then
        check_file "$file"
        ((deprecated_count++))
        size_kb=$(du -k "$file" | cut -f1)
        deprecated_size=$((deprecated_size + size_kb))
    fi
done
echo "Total: $deprecated_count deprecated files found (${deprecated_size}KB total)"
echo ""

# Check outdated scripts
echo "⚠️  OUTDATED SCRIPTS (need review/update):"
echo "=========================================="
outdated_count=0
for file in "${OUTDATED_SCRIPTS[@]}"; do
    if [ -f "$file" ]; then
        check_file "$file"
        ((outdated_count++))
    fi
done
echo "Total: $outdated_count outdated scripts found"
echo ""

# Check for mock implementations in files
echo "🔍 SCANNING FOR MOCK IMPLEMENTATIONS:"
echo "===================================="
echo "Searching for mock/simulation keywords in lib/ files..."

mock_files=()
if command -v grep >/dev/null 2>&1; then
    while IFS= read -r -d '' file; do
        if grep -l -i "mock\|simulate\|fake\|placeholder" "$file" >/dev/null 2>&1; then
            mock_files+=("$file")
        fi
    done < <(find lib/ -name "*.js" -o -name "*.ts" -print0 2>/dev/null)
    
    if [ ${#mock_files[@]} -gt 0 ]; then
        echo "Files potentially containing mock implementations:"
        for file in "${mock_files[@]}"; do
            echo "  ⚠️  $file"
            # Show lines containing mock keywords
            grep -n -i "mock\|simulate\|fake\|placeholder" "$file" | head -3
            echo ""
        done
    else
        echo "✅ No obvious mock implementations found in lib/ files"
    fi
fi

# Summary and recommendations
echo ""
echo "📊 SUMMARY:"
echo "==========="
total_files=$((prod_count + deprecated_count + outdated_count))
production_percentage=$((prod_count * 100 / (prod_count + deprecated_count)))

echo "Production Ready: $prod_count files"
echo "Needs Cleanup: $((deprecated_count + outdated_count)) files"
echo "Production Readiness: ${production_percentage}%"
echo ""

echo "🎯 RECOMMENDATIONS:"
echo "==================="
if [ $deprecated_count -gt 0 ]; then
    echo "1. REMOVE DEPRECATED FILES:"
    echo "   These files contain old/mock implementations:"
    for file in "${DEPRECATED_FILES[@]}"; do
        if [ -f "$file" ]; then
            echo "   rm $file"
        fi
    done
    echo ""
fi

if [ $outdated_count -gt 0 ]; then
    echo "2. UPDATE OUTDATED SCRIPTS:"
    echo "   These scripts may need updates to work with new implementation:"
    for file in "${OUTDATED_SCRIPTS[@]}"; do
        if [ -f "$file" ]; then
            echo "   Review and update: $file"
        fi
    done
    echo ""
fi

echo "3. VERIFY INTEGRATION:"
echo "   Run comprehensive tests after cleanup:"
echo "   node scripts/test-integrated-hybrid-wasm.js"
echo "   node scripts/test-security-fix.js"
echo ""

# Offer to create backup and cleanup
echo "🔧 CLEANUP OPTIONS:"
echo "==================="
echo "Run with arguments to perform actions:"
echo "  $0 --backup    Create backup of deprecated files"
echo "  $0 --remove    Remove deprecated files (use with caution)"
echo "  $0 --list      List all files with their status (current behavior)"

# Handle command line arguments
case "${1:-}" in
    --backup)
        echo ""
        echo "Creating backup of deprecated files..."
        mkdir -p deprecated_backup
        for file in "${DEPRECATED_FILES[@]}"; do
            if [ -f "$file" ]; then
                cp "$file" "deprecated_backup/$(basename "$file")"
                echo "Backed up: $file"
            fi
        done
        echo "✅ Backup created in deprecated_backup/"
        ;;
    --remove)
        echo ""
        echo "⚠️  REMOVING DEPRECATED FILES..."
        for file in "${DEPRECATED_FILES[@]}"; do
            if [ -f "$file" ]; then
                rm "$file"
                echo "Removed: $file"
            fi
        done
        echo "✅ Deprecated files removed"
        ;;
    --list|"")
        # Default behavior - just show analysis
        ;;
    *)
        echo "Unknown option: $1"
        exit 1
        ;;
esac

echo ""
echo "🎉 Analysis complete! Your project is ${production_percentage}% production ready."