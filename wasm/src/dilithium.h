/**
 * CRYSTALS-Dilithium WebAssembly Interface
 * Production-grade implementation based on NIST PQC standardized version
 */

#ifndef DILITHIUM_H
#define DILITHIUM_H

#include <stdint.h>
#include <stddef.h>

// NIST standardized parameter sets
#define DILITHIUM_MODE2 2
#define DILITHIUM_MODE3 3
#define DILITHIUM_MODE5 5

// Dilithium Mode 2 (NIST Level II - 128-bit security)
#define CRYPTO_PUBLICKEYBYTES_2 1312
#define CRYPTO_SECRETKEYBYTES_2 2528
#define CRYPTO_BYTES_2 2420
#define CRYPTO_SEEDBYTES 32

// Dilithium Mode 3 (NIST Level III - 192-bit security)
#define CRYPTO_PUBLICKEYBYTES_3 1952
#define CRYPTO_SECRETKEYBYTES_3 4000
#define CRYPTO_BYTES_3 3293

// Dilithium Mode 5 (NIST Level V - 256-bit security)  
#define CRYPTO_PUBLICKEYBYTES_5 2592
#define CRYPTO_SECRETKEYBYTES_5 4864
#define CRYPTO_BYTES_5 4595

// Maximum sizes across all modes
#define CRYPTO_PUBLICKEYBYTES_MAX CRYPTO_PUBLICKEYBYTES_5
#define CRYPTO_SECRETKEYBYTES_MAX CRYPTO_SECRETKEYBYTES_5
#define CRYPTO_BYTES_MAX CRYPTO_BYTES_5

// Algorithm parameters
#define N 256
#define Q 8380417
#define D 13
#define ROOT_OF_UNITY 1753

// Error codes
#define DILITHIUM_OK 0
#define DILITHIUM_ERROR -1
#define DILITHIUM_INVALID_MODE -2
#define DILITHIUM_INVALID_SIGNATURE -3
#define DILITHIUM_BUFFER_TOO_SMALL -4

// WebAssembly exports - these functions will be callable from JavaScript
__attribute__((export_name("dilithium_keypair")))
int dilithium_keypair(int mode, uint8_t *pk, uint8_t *sk);

__attribute__((export_name("dilithium_sign")))
int dilithium_sign(int mode, uint8_t *sig, size_t *siglen, 
                   const uint8_t *msg, size_t msglen, const uint8_t *sk);

__attribute__((export_name("dilithium_verify")))
int dilithium_verify(int mode, const uint8_t *sig, size_t siglen,
                     const uint8_t *msg, size_t msglen, const uint8_t *pk);

__attribute__((export_name("dilithium_get_publickey_bytes")))
int dilithium_get_publickey_bytes(int mode);

__attribute__((export_name("dilithium_get_secretkey_bytes")))
int dilithium_get_secretkey_bytes(int mode);

__attribute__((export_name("dilithium_get_signature_bytes")))
int dilithium_get_signature_bytes(int mode);

// Memory management
__attribute__((export_name("dilithium_malloc")))
void* dilithium_malloc(size_t size);

__attribute__((export_name("dilithium_free")))
void dilithium_free(void* ptr);

// Utility functions
int get_param_sizes(int mode, int *pk_bytes, int *sk_bytes, int *sig_bytes);
void randombytes(uint8_t *out, size_t outlen);

#endif // DILITHIUM_H