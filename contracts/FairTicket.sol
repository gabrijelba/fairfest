// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title FairTicket - tickets that cannot be copied, reused or resold above a price cap
/// @notice Normal transfers are disabled. A ticket changes owner only through
///         listForResale + buyResale, and only at or below the organizer's max price.
contract FairTicket is ERC721, AccessControl {
    using SafeERC20 for IERC20;

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant GATE_ROLE = keccak256("GATE_ROLE");

    struct TicketType {
        string name;
        uint256 maxResalePrice; // in FairKM cents, 2500 = 25,00 KM
        bool exists;
    }

    IERC20 public immutable token;
    uint256 public nextId = 1;

    mapping(uint256 => TicketType) public ticketTypes;
    mapping(uint256 => uint256) public typeOf;
    mapping(uint256 => bool) public checkedIn;
    mapping(uint256 => uint256) public listedPrice; // 0 = not listed

    bool private _resaleInProgress;

    event TicketTypeSet(uint256 indexed typeId, string name, uint256 maxResalePrice);
    event TicketMinted(uint256 indexed tokenId, address indexed to, uint256 indexed typeId);
    event CheckedIn(uint256 indexed tokenId, address indexed holder);
    event Listed(uint256 indexed tokenId, uint256 price);
    event Unlisted(uint256 indexed tokenId);
    event Resold(uint256 indexed tokenId, address indexed from, address indexed to, uint256 price);

    error UnknownType();
    error UnknownTicket();
    error AlreadyCheckedIn();
    error NotOwner();
    error PriceAboveCap();
    error NotListed();
    error TransfersDisabled();

    constructor(IERC20 token_, address admin) ERC721("FairFest Ticket", "FFT") {
        token = token_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
        _grantRole(GATE_ROLE, admin);
    }

    // ---------- Organizer ----------

    function setTicketType(uint256 typeId, string calldata name, uint256 maxResalePrice)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        ticketTypes[typeId] = TicketType(name, maxResalePrice, true);
        emit TicketTypeSet(typeId, name, maxResalePrice);
    }

    /// @notice Called by the server after the (faked) card payment.
    function mint(address to, uint256 typeId) external onlyRole(MINTER_ROLE) returns (uint256 tokenId) {
        if (!ticketTypes[typeId].exists) revert UnknownType();
        tokenId = nextId++;
        typeOf[tokenId] = typeId;
        _mint(to, tokenId); // _mint (not _safeMint) so smart wallets never revert on receive
        emit TicketMinted(tokenId, to, typeId);
    }

    // ---------- Gate ----------

    /// @notice Called by the gate (server) after verifying the rotating QR signature.
    function checkIn(uint256 tokenId) external onlyRole(GATE_ROLE) {
        address holder = _ownerOf(tokenId);
        if (holder == address(0)) revert UnknownTicket();
        if (checkedIn[tokenId]) revert AlreadyCheckedIn();
        checkedIn[tokenId] = true;
        listedPrice[tokenId] = 0;
        emit CheckedIn(tokenId, holder);
    }

    // ---------- Fair resale ----------

    function listForResale(uint256 tokenId, uint256 price) external {
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
        if (checkedIn[tokenId]) revert AlreadyCheckedIn();
        if (price == 0 || price > ticketTypes[typeOf[tokenId]].maxResalePrice) revert PriceAboveCap();
        listedPrice[tokenId] = price;
        emit Listed(tokenId, price);
    }

    function cancelResale(uint256 tokenId) external {
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
        listedPrice[tokenId] = 0;
        emit Unlisted(tokenId);
    }

    /// @notice Buyer must have approved this contract to spend FairKM.
    function buyResale(uint256 tokenId) external {
        uint256 price = listedPrice[tokenId];
        if (price == 0) revert NotListed();
        if (checkedIn[tokenId]) revert AlreadyCheckedIn();
        address seller = ownerOf(tokenId);
        listedPrice[tokenId] = 0;

        token.safeTransferFrom(msg.sender, seller, price);

        _resaleInProgress = true;
        _transfer(seller, msg.sender, tokenId);
        _resaleInProgress = false;

        emit Resold(tokenId, seller, msg.sender, price);
    }

    // ---------- Block all other transfers ----------

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && !_resaleInProgress) revert TransfersDisabled();
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
