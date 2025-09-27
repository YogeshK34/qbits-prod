/**
 * Debug utility for hybrid signature and transaction debugging
 * This module adds console logging with timestamps to help track issues
 */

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
function initializeDebugging() {
  enhanceConsole();
  
  console.log('Debug utilities initialized');
  
  // Log environment info
  console.log('Environment info:', {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js',
    platform: typeof navigator !== 'undefined' ? navigator.platform : 
      (typeof process !== 'undefined' ? process.platform : 'unknown'),
    // Only access performance.memory in supported browsers
    memory: typeof performance !== 'undefined' && 
      typeof performance === 'object' && 
      'memory' in performance ? 
      performance.memory : 'Not available'
  });
  
  return {
    monitorObject
  };
}

module.exports = { 
  initializeDebugging,
  monitorObject
};