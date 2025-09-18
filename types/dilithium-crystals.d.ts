declare module 'dilithium-crystals' {
  export const publicKeyBytes: any;
  export const privateKeyBytes: any;
  export const bytes: any;
  export function keyPair(): { publicKey: Uint8Array; privateKey: Uint8Array };
  export function sign(privateKey: Uint8Array, message: Uint8Array): Uint8Array;
  export function signDetached(privateKey: Uint8Array, message: Uint8Array): Uint8Array;
  export function open(publicKey: Uint8Array, signedMessage: Uint8Array): Uint8Array;
  export function verifyDetached(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean;
  export const dilithium: any;
  
  // Add other functions used in the official implementation
  export function init(): Promise<void>;
  export function keyGen(): { publicKey: Uint8Array; privateKey: Uint8Array };
  export function verify(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean;
}