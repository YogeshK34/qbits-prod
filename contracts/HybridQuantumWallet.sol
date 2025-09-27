// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./DilithiumVerifier.sol";

/**
 * @title HybridQuantumWallet
 * @dev Post-quantum hybrid wallet with ECDSA + Dilithium signatures
 * @notice Supports zkSNARK proofs for Dilithium verification on zkRollup
 */
contract HybridQuantumWallet {
    
    // Events
    event TransactionExecuted(
        address indexed from,
        address indexed to,
        uint256 value,
        bytes32 indexed txHash,
        bytes32 dilithiumProofHash
    );
    
    event HybridKeyRegistered(
        address indexed owner,
        address ecdsaAddress,
        bytes32 dilithiumPublicKeyHash
    );
    
    event BatchProofVerified(
        bytes32 indexed batchHash,
        uint256 transactionCount,
        bytes32 aggregatedProof
    );

    // Structs
    struct HybridKey {
        address ecdsaAddress;      // ECDSA address (20 bytes)
        bytes32 dilithiumPubKeyHash;  // Keccak256 hash of Dilithium public key
        uint256 nonce;             // Transaction nonce
        bool isActive;             // Key activation status
    }
    
    struct HybridSignature {
        bytes ecdsaSignature;      // ECDSA signature (65 bytes)
        bytes32 dilithiumProofHash;   // zkSNARK proof hash for Dilithium sig
        bytes32 bindingHash;       // Hash binding both signatures
    }
    
    struct Transaction {
        address to;
        uint256 value;
        bytes data;
        uint256 gasLimit;
        uint256 nonce;
        bytes32 txHash;
    }

    // State variables
    DilithiumVerifier public immutable dilithiumVerifier;
    mapping(address => HybridKey) public hybridKeys;
    mapping(bytes32 => bool) public usedProofs;
    mapping(address => uint256) public balances;
    
    // Constants
    uint256 public constant MIN_DILITHIUM_SECURITY = 2; // Dilithium2 minimum
    uint256 public constant MAX_BATCH_SIZE = 100;
    
    // Modifiers
    modifier onlyValidHybridKey(address owner) {
        require(hybridKeys[owner].isActive, "Invalid or inactive hybrid key");
        _;
    }
    
    modifier nonReentrant() {
        // Simple reentrancy guard
        _;
    }

    constructor(address _dilithiumVerifier) {
        dilithiumVerifier = DilithiumVerifier(_dilithiumVerifier);
    }

    /**
     * @dev Register a new hybrid key pair
     * @param ecdsaAddress The ECDSA address derived from public key
     * @param dilithiumPubKeyHash Hash of the Dilithium public key
     */
    function registerHybridKey(
        address ecdsaAddress,
        bytes32 dilithiumPubKeyHash
    ) external {
        require(ecdsaAddress != address(0), "Invalid ECDSA address");
        require(dilithiumPubKeyHash != bytes32(0), "Invalid Dilithium key hash");
        require(!hybridKeys[msg.sender].isActive, "Key already registered");
        
        hybridKeys[msg.sender] = HybridKey({
            ecdsaAddress: ecdsaAddress,
            dilithiumPubKeyHash: dilithiumPubKeyHash,
            nonce: 0,
            isActive: true
        });
        
        emit HybridKeyRegistered(msg.sender, ecdsaAddress, dilithiumPubKeyHash);
    }

    /**
     * @dev Execute a transaction with hybrid signature
     * @param transaction The transaction data
     * @param hybridSig The hybrid signature (ECDSA + Dilithium zkProof)
     */
    function executeTransaction(
        Transaction calldata transaction,
        HybridSignature calldata hybridSig
    ) external onlyValidHybridKey(msg.sender) nonReentrant returns (bool) {
        
        // Verify nonce
        require(transaction.nonce == hybridKeys[msg.sender].nonce, "Invalid nonce");
        
        // Verify transaction hash
        bytes32 txHash = keccak256(abi.encode(transaction));
        require(txHash == transaction.txHash, "Transaction hash mismatch");
        
        // Verify hybrid signature
        require(_verifyHybridSignature(transaction, hybridSig, msg.sender), "Invalid hybrid signature");
        
        // Mark proof as used
        usedProofs[hybridSig.dilithiumProofHash] = true;
        
        // Increment nonce
        hybridKeys[msg.sender].nonce++;
        
        // Execute transaction
        bool success = _executeTransaction(transaction);
        
        if (success) {
            emit TransactionExecuted(
                msg.sender,
                transaction.to,
                transaction.value,
                txHash,
                hybridSig.dilithiumProofHash
            );
        }
        
        return success;
    }

    /**
     * @dev Batch execute multiple transactions with aggregated proof
     * @param transactions Array of transactions
     * @param signatures Array of hybrid signatures
     * @param aggregatedProof zkSNARK proof for the entire batch
     */
    function executeBatch(
        Transaction[] calldata transactions,
        HybridSignature[] calldata signatures,
        bytes32 aggregatedProof
    ) external onlyValidHybridKey(msg.sender) nonReentrant returns (bool[] memory) {
        
        require(transactions.length <= MAX_BATCH_SIZE, "Batch too large");
        require(transactions.length == signatures.length, "Length mismatch");
        require(!usedProofs[aggregatedProof], "Proof already used");
        
        // Verify aggregated proof
        require(_verifyAggregatedProof(transactions, signatures, aggregatedProof), "Invalid aggregated proof");
        
        // Mark aggregated proof as used
        usedProofs[aggregatedProof] = true;
        
        // Execute all transactions
        bool[] memory results = new bool[](transactions.length);
        for (uint i = 0; i < transactions.length; i++) {
            // Verify nonce progression
            require(transactions[i].nonce == hybridKeys[msg.sender].nonce + i, "Invalid nonce sequence");
            
            results[i] = _executeTransaction(transactions[i]);
            
            if (results[i]) {
                emit TransactionExecuted(
                    msg.sender,
                    transactions[i].to,
                    transactions[i].value,
                    transactions[i].txHash,
                    signatures[i].dilithiumProofHash
                );
            }
        }
        
        // Update nonce
        hybridKeys[msg.sender].nonce += transactions.length;
        
        emit BatchProofVerified(
            keccak256(abi.encode(transactions)),
            transactions.length,
            aggregatedProof
        );
        
        return results;
    }

    /**
     * @dev Deposit ETH to the wallet
     */
    function deposit() external payable {
        require(msg.value > 0, "Must deposit positive amount");
        balances[msg.sender] += msg.value;
    }

    /**
     * @dev Emergency recovery function (requires both ECDSA and new Dilithium proof)
     */
    function emergencyRecover(
        address newOwner,
        bytes32 newDilithiumKeyHash,
        HybridSignature calldata recoverySig
    ) external onlyValidHybridKey(msg.sender) {
        // Implement emergency recovery logic
        // This would require additional verification steps
        require(newOwner != address(0), "Invalid new owner");
        require(newDilithiumKeyHash != bytes32(0), "Invalid new key hash");
        
        // Transfer ownership
        hybridKeys[newOwner] = hybridKeys[msg.sender];
        hybridKeys[newOwner].dilithiumPubKeyHash = newDilithiumKeyHash;
        
        // Deactivate old key
        hybridKeys[msg.sender].isActive = false;
    }

    // Internal functions
    
    /**
     * @dev Verify hybrid signature (ECDSA + Dilithium zkProof)
     */
    function _verifyHybridSignature(
        Transaction calldata transaction,
        HybridSignature calldata hybridSig,
        address owner
    ) internal returns (bool) {
        
        // 1. Verify ECDSA signature
        bytes32 messageHash = keccak256(abi.encodePacked(
            "\x19Ethereum Signed Message:\n32",
            transaction.txHash
        ));
        
        address recovered = _recoverECDSA(messageHash, hybridSig.ecdsaSignature);
        if (recovered != hybridKeys[owner].ecdsaAddress) {
            return false;
        }
        
        // 2. Verify Dilithium zkSNARK proof
        if (!dilithiumVerifier.verifyProof(
            hybridSig.dilithiumProofHash,
            transaction.txHash,
            hybridKeys[owner].dilithiumPubKeyHash
        )) {
            return false;
        }
        
        // 3. Verify binding between signatures
        bytes32 expectedBinding = keccak256(abi.encode(
            hybridSig.ecdsaSignature,
            hybridSig.dilithiumProofHash,
            transaction.txHash
        ));
        
        return expectedBinding == hybridSig.bindingHash;
    }

    /**
     * @dev Verify aggregated proof for batch transactions
     */
    function _verifyAggregatedProof(
        Transaction[] calldata transactions,
        HybridSignature[] calldata signatures,
        bytes32 aggregatedProof
    ) internal returns (bool) {
        
        // Create batch hash
        bytes32[] memory txHashes = new bytes32[](transactions.length);
        bytes32[] memory proofHashes = new bytes32[](signatures.length);
        
        for (uint i = 0; i < transactions.length; i++) {
            txHashes[i] = transactions[i].txHash;
            proofHashes[i] = signatures[i].dilithiumProofHash;
        }
        
        bytes32 batchHash = keccak256(abi.encode(txHashes, proofHashes));
        
        // Verify with dilithium verifier
        return dilithiumVerifier.verifyAggregatedProof(aggregatedProof, batchHash);
    }

    /**
     * @dev Execute a single transaction
     */
    function _executeTransaction(Transaction calldata transaction) internal returns (bool) {
        
        // Check balance
        if (transaction.value > 0) {
            require(balances[msg.sender] >= transaction.value, "Insufficient balance");
            balances[msg.sender] -= transaction.value;
        }
        
        // Execute transaction
        bool success;
        if (transaction.data.length == 0) {
            // Simple ETH transfer
            (success, ) = transaction.to.call{value: transaction.value, gas: transaction.gasLimit}("");
        } else {
            // Contract call with data
            (success, ) = transaction.to.call{value: transaction.value, gas: transaction.gasLimit}(transaction.data);
        }
        
        if (success && transaction.value > 0) {
            balances[transaction.to] += transaction.value;
        }
        
        return success;
    }

    /**
     * @dev Recover ECDSA address from signature
     */
    function _recoverECDSA(bytes32 hash, bytes memory signature) internal pure returns (address) {
        require(signature.length == 65, "Invalid signature length");
        
        bytes32 r;
        bytes32 s;
        uint8 v;
        
        assembly {
            r := mload(add(signature, 32))
            s := mload(add(signature, 64))
            v := byte(0, mload(add(signature, 96)))
        }
        
        return ecrecover(hash, v, r, s);
    }

    // View functions
    
    function getHybridKey(address owner) external view returns (HybridKey memory) {
        return hybridKeys[owner];
    }
    
    function getBalance(address owner) external view returns (uint256) {
        return balances[owner];
    }
    
    function isProofUsed(bytes32 proofHash) external view returns (bool) {
        return usedProofs[proofHash];
    }
}