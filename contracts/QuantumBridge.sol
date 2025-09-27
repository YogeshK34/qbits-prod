// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./HybridQuantumWallet.sol";
import "./DilithiumVerifier.sol";

/**
 * @title QuantumBridge
 * @dev Bridge contract for L1 ↔ zkRollup asset bridging with post-quantum security
 * @notice Handles deposits, withdrawals, and batch proof submissions
 */
contract QuantumBridge {
    
    // Events
    event Deposit(
        address indexed user,
        address indexed l2Address,
        uint256 amount,
        bytes32 indexed depositHash
    );
    
    event WithdrawalInitiated(
        address indexed user,
        uint256 amount,
        bytes32 indexed withdrawalHash,
        bytes32 l2ProofHash
    );
    
    event WithdrawalFinalized(
        address indexed user,
        uint256 amount,
        bytes32 indexed withdrawalHash
    );
    
    event BatchProofSubmitted(
        bytes32 indexed batchHash,
        uint256 transactionCount,
        bytes32 stateRoot,
        address indexed sequencer
    );
    
    event FraudProofSubmitted(
        bytes32 indexed batchHash,
        address indexed challenger,
        bytes32 fraudProofHash
    );

    // Structs
    struct DepositData {
        address user;
        address l2Address;
        uint256 amount;
        uint256 timestamp;
        bool processed;
    }
    
    struct WithdrawalData {
        address user;
        uint256 amount;
        uint256 initiatedAt;
        bytes32 l2ProofHash;
        bool finalized;
    }
    
    struct BatchData {
        bytes32 stateRoot;
        bytes32 prevStateRoot;
        uint256 transactionCount;
        uint256 timestamp;
        address sequencer;
        bool challenged;
        bool finalized;
    }
    
    struct FraudProof {
        bytes32 batchHash;
        address challenger;
        bytes32 fraudProofHash;
        uint256 timestamp;
        bool resolved;
    }

    // State variables
    DilithiumVerifier public immutable dilithiumVerifier;
    HybridQuantumWallet public immutable walletImplementation;
    
    mapping(bytes32 => DepositData) public deposits;
    mapping(bytes32 => WithdrawalData) public withdrawals;
    mapping(bytes32 => BatchData) public batches;
    mapping(bytes32 => FraudProof) public fraudProofs;
    mapping(address => uint256) public balances;
    mapping(address => bool) public authorizedSequencers;
    
    bytes32[] public batchHashes;
    bytes32 public currentStateRoot;
    uint256 public totalDeposits;
    uint256 public totalWithdrawals;
    
    // Constants
    uint256 public constant WITHDRAWAL_DELAY = 7 days;
    uint256 public constant FRAUD_PROOF_WINDOW = 1 days;
    uint256 public constant MAX_BATCH_SIZE = 1000;
    uint256 public constant MIN_BOND = 1 ether;
    
    // Modifiers
    modifier onlySequencer() {
        require(authorizedSequencers[msg.sender], "Not authorized sequencer");
        _;
    }
    
    modifier validBatch(bytes32 batchHash) {
        require(batches[batchHash].timestamp > 0, "Batch does not exist");
        _;
    }

    constructor(
        address _dilithiumVerifier,
        address _walletImplementation,
        bytes32 _genesisStateRoot
    ) {
        dilithiumVerifier = DilithiumVerifier(_dilithiumVerifier);
        walletImplementation = HybridQuantumWallet(_walletImplementation);
        currentStateRoot = _genesisStateRoot;
        
        // Authorize deployer as initial sequencer
        authorizedSequencers[msg.sender] = true;
    }

    /**
     * @dev Deposit ETH to L2 with hybrid key binding
     * @param l2Address The L2 address to credit
     * @param dilithiumKeyHash Hash of the Dilithium public key
     */
    function deposit(
        address l2Address,
        bytes32 dilithiumKeyHash
    ) external payable {
        require(msg.value > 0, "Must deposit positive amount");
        require(l2Address != address(0), "Invalid L2 address");
        require(dilithiumKeyHash != bytes32(0), "Invalid Dilithium key hash");
        
        bytes32 depositHash = keccak256(abi.encode(
            msg.sender,
            l2Address,
            msg.value,
            dilithiumKeyHash,
            block.timestamp,
            totalDeposits
        ));
        
        deposits[depositHash] = DepositData({
            user: msg.sender,
            l2Address: l2Address,
            amount: msg.value,
            timestamp: block.timestamp,
            processed: false
        });
        
        balances[msg.sender] += msg.value;
        totalDeposits += msg.value;
        
        emit Deposit(msg.sender, l2Address, msg.value, depositHash);
    }

    /**
     * @dev Initiate withdrawal from L2 with zkProof
     * @param amount Amount to withdraw
     * @param l2ProofHash Hash of the L2 zkSNARK proof
     */
    function initiateWithdrawal(
        uint256 amount,
        bytes32 l2ProofHash
    ) external {
        require(amount > 0, "Must withdraw positive amount");
        require(l2ProofHash != bytes32(0), "Invalid L2 proof hash");
        
        bytes32 withdrawalHash = keccak256(abi.encode(
            msg.sender,
            amount,
            l2ProofHash,
            block.timestamp
        ));
        
        withdrawals[withdrawalHash] = WithdrawalData({
            user: msg.sender,
            amount: amount,
            initiatedAt: block.timestamp,
            l2ProofHash: l2ProofHash,
            finalized: false
        });
        
        emit WithdrawalInitiated(msg.sender, amount, withdrawalHash, l2ProofHash);
    }

    /**
     * @dev Finalize withdrawal after delay period
     * @param withdrawalHash Hash of the withdrawal request
     */
    function finalizeWithdrawal(bytes32 withdrawalHash) external {
        WithdrawalData storage withdrawal = withdrawals[withdrawalHash];
        
        require(withdrawal.user == msg.sender, "Not withdrawal owner");
        require(!withdrawal.finalized, "Already finalized");
        require(
            block.timestamp >= withdrawal.initiatedAt + WITHDRAWAL_DELAY,
            "Withdrawal delay not met"
        );
        
        // Verify L2 proof is still valid (not challenged)
        require(_isValidWithdrawalProof(withdrawal.l2ProofHash), "Invalid L2 proof");
        
        withdrawal.finalized = true;
        balances[msg.sender] -= withdrawal.amount;
        totalWithdrawals += withdrawal.amount;
        
        // Transfer ETH
        (bool success, ) = payable(msg.sender).call{value: withdrawal.amount}("");
        require(success, "ETH transfer failed");
        
        emit WithdrawalFinalized(msg.sender, withdrawal.amount, withdrawalHash);
    }

    /**
     * @dev Submit a batch of L2 transactions with aggregated proof
     * @param prevStateRoot Previous state root
     * @param newStateRoot New state root after batch
     * @param transactionCount Number of transactions in batch
     * @param aggregatedProof Aggregated zkSNARK proof for all transactions
     */
    function submitBatch(
        bytes32 prevStateRoot,
        bytes32 newStateRoot,
        uint256 transactionCount,
        bytes32 aggregatedProof
    ) external onlySequencer {
        require(prevStateRoot == currentStateRoot, "Invalid previous state root");
        require(newStateRoot != bytes32(0), "Invalid new state root");
        require(transactionCount > 0 && transactionCount <= MAX_BATCH_SIZE, "Invalid transaction count");
        
        // Verify aggregated proof
        require(
            dilithiumVerifier.verifyAggregatedProof(aggregatedProof, newStateRoot),
            "Invalid aggregated proof"
        );
        
        bytes32 batchHash = keccak256(abi.encode(
            prevStateRoot,
            newStateRoot,
            transactionCount,
            aggregatedProof,
            msg.sender,
            block.timestamp
        ));
        
        batches[batchHash] = BatchData({
            stateRoot: newStateRoot,
            prevStateRoot: prevStateRoot,
            transactionCount: transactionCount,
            timestamp: block.timestamp,
            sequencer: msg.sender,
            challenged: false,
            finalized: false
        });
        
        batchHashes.push(batchHash);
        currentStateRoot = newStateRoot;
        
        emit BatchProofSubmitted(
            batchHash,
            transactionCount,
            newStateRoot,
            msg.sender
        );
    }

    /**
     * @dev Submit fraud proof challenging a batch
     * @param batchHash Hash of the batch to challenge
     * @param fraudProofHash Hash of the fraud proof
     */
    function submitFraudProof(
        bytes32 batchHash,
        bytes32 fraudProofHash
    ) external payable validBatch(batchHash) {
        require(msg.value >= MIN_BOND, "Insufficient bond");
        require(!batches[batchHash].challenged, "Batch already challenged");
        require(
            block.timestamp <= batches[batchHash].timestamp + FRAUD_PROOF_WINDOW,
            "Fraud proof window expired"
        );
        
        batches[batchHash].challenged = true;
        
        fraudProofs[batchHash] = FraudProof({
            batchHash: batchHash,
            challenger: msg.sender,
            fraudProofHash: fraudProofHash,
            timestamp: block.timestamp,
            resolved: false
        });
        
        emit FraudProofSubmitted(batchHash, msg.sender, fraudProofHash);
    }

    /**
     * @dev Resolve fraud proof (simplified - would need dispute resolution)
     * @param batchHash Hash of the challenged batch
     * @param isValid Whether the fraud proof is valid
     */
    function resolveFraudProof(
        bytes32 batchHash,
        bool isValid
    ) external onlySequencer validBatch(batchHash) {
        require(batches[batchHash].challenged, "Batch not challenged");
        require(!fraudProofs[batchHash].resolved, "Fraud proof already resolved");
        
        FraudProof storage proof = fraudProofs[batchHash];
        proof.resolved = true;
        
        if (isValid) {
            // Fraud proof is valid - revert batch and reward challenger
            _revertBatch(batchHash);
            
            // Reward challenger (simplified)
            (bool success, ) = payable(proof.challenger).call{value: MIN_BOND * 2}("");
            require(success, "Reward transfer failed");
        } else {
            // Fraud proof is invalid - slash challenger bond
            // Bond stays in contract (simplified slashing)
        }
    }

    /**
     * @dev Finalize batch after fraud proof window
     * @param batchHash Hash of the batch to finalize
     */
    function finalizeBatch(bytes32 batchHash) external validBatch(batchHash) {
        BatchData storage batch = batches[batchHash];
        
        require(!batch.finalized, "Batch already finalized");
        require(
            !batch.challenged ||
            (batch.challenged && fraudProofs[batchHash].resolved),
            "Batch under dispute"
        );
        require(
            block.timestamp >= batch.timestamp + FRAUD_PROOF_WINDOW,
            "Fraud proof window not expired"
        );
        
        batch.finalized = true;
    }

    /**
     * @dev Add authorized sequencer
     * @param sequencer Address to authorize
     */
    function addSequencer(address sequencer) external onlySequencer {
        require(sequencer != address(0), "Invalid sequencer address");
        authorizedSequencers[sequencer] = true;
    }

    /**
     * @dev Remove authorized sequencer
     * @param sequencer Address to remove
     */
    function removeSequencer(address sequencer) external onlySequencer {
        authorizedSequencers[sequencer] = false;
    }

    // Internal functions

    /**
     * @dev Check if withdrawal proof is valid
     */
    function _isValidWithdrawalProof(bytes32 l2ProofHash) internal view returns (bool) {
        // Check if the L2 proof is verified by the dilithium verifier
        return dilithiumVerifier.isAggregatedProofVerified(l2ProofHash);
    }

    /**
     * @dev Revert a fraudulent batch
     */
    function _revertBatch(bytes32 batchHash) internal {
        BatchData storage batch = batches[batchHash];
        
        // Revert state root
        currentStateRoot = batch.prevStateRoot;
        
        // Mark batch as invalid
        batch.finalized = true; // Prevent further processing
        
        // In a full implementation, this would also:
        // - Revert all state changes from this batch
        // - Refund affected users
        // - Slash sequencer bond
    }

    // View functions
    
    function getDeposit(bytes32 depositHash) external view returns (DepositData memory) {
        return deposits[depositHash];
    }
    
    function getWithdrawal(bytes32 withdrawalHash) external view returns (WithdrawalData memory) {
        return withdrawals[withdrawalHash];
    }
    
    function getBatch(bytes32 batchHash) external view returns (BatchData memory) {
        return batches[batchHash];
    }
    
    function getFraudProof(bytes32 batchHash) external view returns (FraudProof memory) {
        return fraudProofs[batchHash];
    }
    
    function getBatchCount() external view returns (uint256) {
        return batchHashes.length;
    }
    
    function getLatestBatch() external view returns (bytes32) {
        require(batchHashes.length > 0, "No batches submitted");
        return batchHashes[batchHashes.length - 1];
    }
    
    function isSequencer(address account) external view returns (bool) {
        return authorizedSequencers[account];
    }
    
    function getBalance(address account) external view returns (uint256) {
        return balances[account];
    }
}