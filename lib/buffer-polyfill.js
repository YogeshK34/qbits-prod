// Buffer polyfill for browser environments

// Check if Buffer is already defined
if (typeof window !== 'undefined' && typeof window.Buffer === 'undefined') {
  try {
    // Try to import the buffer module
    const bufferModule = require('buffer/');
    window.Buffer = bufferModule.Buffer;
  } catch (e) {
    console.warn('Failed to load Buffer polyfill:', e);
    
    // Enhanced polyfill for Buffer with more methods needed for crypto operations
    window.Buffer = {
      from: (data, encoding) => {
        if (typeof data === 'string') {
          if (encoding === 'hex') {
            // Handle hex encoding
            const hex = data.startsWith('0x') ? data.slice(2) : data;
            const len = hex.length;
            const bytes = new Uint8Array(Math.floor(len / 2));
            for (let i = 0; i < bytes.length; i++) {
              const hexByte = hex.substring(i * 2, i * 2 + 2);
              bytes[i] = parseInt(hexByte, 16);
            }
            return bytes;
          } else {
            // Default to UTF-8
            const uint8Array = new TextEncoder().encode(data);
            return uint8Array;
          }
        }
        // Return the original data if it's already an array
        return data instanceof Uint8Array ? data : new Uint8Array(data);
      },
      alloc: (size, fill = 0) => {
        const buffer = new Uint8Array(size);
        if (fill !== 0) {
          buffer.fill(fill);
        }
        return buffer;
      },
      concat: (arrays) => {
        // Calculate total length
        let totalLength = 0;
        for (const arr of arrays) {
          totalLength += arr.length;
        }
        
        // Create new array and copy data
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const arr of arrays) {
          result.set(arr, offset);
          offset += arr.length;
        }
        
        return result;
      },
      // Add prototype methods to Uint8Array instances
      prototype: {
        toString: function(encoding = 'utf8') {
          if (encoding === 'hex') {
            return Array.from(this)
              .map(b => b.toString(16).padStart(2, '0'))
              .join('');
          } else {
            return new TextDecoder().decode(this);
          }
        },
        slice: function(start, end) {
          return this.subarray(start, end);
        }
      }
    };
    
    // Add the prototype methods to the Uint8Array prototype
    Object.defineProperty(Uint8Array.prototype, 'toString', {
      value: window.Buffer.prototype.toString,
      enumerable: false
    });
    
    // Add isBuffer method to help compatibility
    window.Buffer.isBuffer = obj => obj instanceof Uint8Array;
  }
}

// Export for ESM compatibility
export const Buffer = typeof window !== 'undefined' ? window.Buffer : global.Buffer;