/**
 * Type definitions for dilithium-wasm module
 */

export interface DilithiumKeypair {
  publicKey: Uint8Array;
  privateKey: Uint8Array;
}

declare const dilithiumWasm: {
  initialize: () => Promise<void>;
  keyGen: (securityLevel?: string) => Promise<DilithiumKeypair>;
  sign: (privateKey: Uint8Array, message: Uint8Array) => Promise<Uint8Array>;
  verify: (publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array) => Promise<boolean>;
  getSecurityLevelInfo: (level: string) => {
    name: string;
    securityLevel: number;
    publicKeySize: number;
    privateKeySize: number;
    signatureSize: number;
    description: string;
  };
};

export default dilithiumWasm;