// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/// @title FestivalPay - payments at stalls with an instant, locked revenue split
/// @notice The organizer registers vendors and their share, then calls lock().
///         After lock() nobody (not even the organizer) can change the shares,
///         and only then are payments accepted.
contract FestivalPay is Ownable, EIP712 {
    using SafeERC20 for IERC20;

    struct Vendor {
        address wallet;
        uint16 shareBps; // vendor share in basis points, 9000 = 90 %
        bool exists;
    }

    IERC20 public immutable token;
    address public immutable organizer;
    bool public locked;

    mapping(uint256 => Vendor) public vendors;
    mapping(bytes32 => bool) public orderPaid;

    bytes32 private constant VOUCHER_TYPEHASH =
        keccak256("Voucher(address payer,uint256 vendorId,uint256 amount,bytes32 orderId,uint256 deadline)");

    event VendorRegistered(uint256 indexed vendorId, address wallet, uint16 shareBps);
    event Locked();
    event Payment(
        address indexed payer,
        uint256 indexed vendorId,
        uint256 amount,
        uint256 vendorPart,
        uint256 organizerPart,
        bytes32 indexed orderId
    );

    error SharesLocked();
    error NotLocked();
    error AlreadyLocked();
    error BadVendor();
    error UnknownVendor();
    error ZeroAmount();
    error OrderAlreadyPaid();
    error VoucherExpired();
    error BadSignature();

    constructor(IERC20 token_, address organizer_) Ownable(msg.sender) EIP712("FairFest", "1") {
        token = token_;
        organizer = organizer_;
    }

    // ---------- Organizer setup (before the festival) ----------

    function registerVendor(uint256 vendorId, address wallet, uint16 shareBps) external onlyOwner {
        if (locked) revert SharesLocked();
        if (wallet == address(0) || shareBps > 10_000) revert BadVendor();
        vendors[vendorId] = Vendor(wallet, shareBps, true);
        emit VendorRegistered(vendorId, wallet, shareBps);
    }

    /// @notice One-way switch. After this, registerVendor always reverts.
    function lock() external onlyOwner {
        if (locked) revert AlreadyLocked();
        locked = true;
        emit Locked();
    }

    // ---------- Payments ----------

    /// @notice Online payment: the visitor calls this directly (gas sponsored).
    ///         The visitor must have approved this contract to spend FairKM.
    function pay(uint256 vendorId, uint256 amount, bytes32 orderId) external {
        _pay(msg.sender, vendorId, amount, orderId);
    }

    /// @notice Offline payment: the visitor signs an EIP-712 voucher, the vendor terminal
    ///         stores it, and the server submits it when the network is back.
    ///         Works for normal wallets and smart wallets (ERC-1271).
    function payWithSig(
        address payer,
        uint256 vendorId,
        uint256 amount,
        bytes32 orderId,
        uint256 deadline,
        bytes calldata signature
    ) external {
        if (block.timestamp > deadline) revert VoucherExpired();
        bytes32 digest = _hashTypedDataV4(
            keccak256(abi.encode(VOUCHER_TYPEHASH, payer, vendorId, amount, orderId, deadline))
        );
        if (!SignatureChecker.isValidSignatureNow(payer, digest, signature)) revert BadSignature();
        _pay(payer, vendorId, amount, orderId);
    }

    function _pay(address payer, uint256 vendorId, uint256 amount, bytes32 orderId) internal {
        if (!locked) revert NotLocked();
        Vendor memory v = vendors[vendorId];
        if (!v.exists) revert UnknownVendor();
        if (amount == 0) revert ZeroAmount();
        if (orderPaid[orderId]) revert OrderAlreadyPaid();
        orderPaid[orderId] = true;

        uint256 vendorPart = (amount * v.shareBps) / 10_000;
        uint256 organizerPart = amount - vendorPart;

        if (vendorPart > 0) token.safeTransferFrom(payer, v.wallet, vendorPart);
        if (organizerPart > 0) token.safeTransferFrom(payer, organizer, organizerPart);

        emit Payment(payer, vendorId, amount, vendorPart, organizerPart, orderId);
    }

    /// @notice Helper for the frontend: the domain separator used for vouchers.
    function domainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }
}
