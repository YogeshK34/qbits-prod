/**
 * Debug utility for hybrid signature and transaction debugging
 * This module adds console logging with timestamps to help track issues
 */

// Add Performance memory interface for browsers that support it
interface MemoryInfo {
  totalJSHeapSize?: number;
  usedJSHeapSize?: number;
  jsHeapSizeLimit?: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: MemoryInfo;
}

// Store original console methods
const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
  info: console.info
};

// Add timestamp and tag to console logs
function enhanceConsole() {
  const getTime = () => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;
  };

  // Override console methods
  console.log = function(...args) {
    originalConsole.log(`[${getTime()}] [LOG]`, ...args);
  };

  console.warn = function(...args) {
    originalConsole.warn(`[${getTime()}] [WARN]`, ...args);
  };

  console.error = function(...args) {
    originalConsole.error(`[${getTime()}] [ERROR]`, ...args);
  };

  console.info = function(...args) {
    originalConsole.info(`[${getTime()}] [INFO]`, ...args);
  };
  
  console.log('Console logger enhanced with timestamps');
}

// Add debug tracking for Promise handling
function trackPromises() {
  const originalThen = Promise.prototype.then;
  
  // Override Promise.prototype.then
  Promise.prototype.then = function(onFulfilled, onRejected) {
    const wrappedFulfilled = onFulfilled && typeof onFulfilled === 'function'
      ? function(value) {
          try {
            console.log(`Promise fulfilled with value type: ${typeof value}`);
            return onFulfilled(value);
          } catch (error) {
            console.error('Error in promise resolution handler:', error);
            throw error;
          }
        }
      : onFulfilled;
      
    const wrappedRejected = onRejected && typeof onRejected === 'function'
      ? function(reason) {
          console.error('Promise rejected with reason:', reason);
          return onRejected(reason);
        }
      : onRejected;
      
    return originalThen.call(this, wrappedFulfilled, wrappedRejected);
  };
  
  console.log('Promise tracking enabled');
}

// Monitor objects for property access
function monitorObject(obj, name) {
  if (!obj || typeof obj !== 'object') return obj;
  
  return new Proxy(obj, {
    get(target, prop) {
      const value = target[prop];
      console.log(`Accessed ${name}.${String(prop)}: ${typeof value}`);
      return value;
    },
    set(target, prop, value) {
      console.log(`Setting ${name}.${String(prop)} to ${typeof value}`);
      target[prop] = value;
      return true;
    }
  });
}

// Initialize debugging
export function initializeDebugging() {
  enhanceConsole();
  // trackPromises(); // Uncomment if needed, can be noisy
  
  console.log('Debug utilities initialized');
  
  // Log environment info
  console.log('Environment info:', {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js',
    platform: typeof navigator !== 'undefined' ? navigator.platform : process.platform,
    memory: typeof performance !== 'undefined' && performance.memory ? 
      performance.memory : 'Not available'
  });
  
  return {
    monitorObject
  };
}

export default { initializeDebugging };