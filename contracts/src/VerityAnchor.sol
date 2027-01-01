// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

/// @title VerityAnchor
/// @notice Mencatat akar log transparansi VerityChain. Hanya ukuran log dan akar Merkle yang masuk ke rantai:
///         tidak ada nama, klaim, atau kode kredensial.
/// @dev Catatan membuktikan bahwa sidik sudah ada sebelum waktu blok dan tidak berubah. Catatan TIDAK membuktikan
///      bahwa pernyataan penerbit benar. Kontrak sengaja tidak bisa diperbarui dan tidak bisa memegang dana.
contract VerityAnchor {
    struct Anchor {
        bytes32 root;
        uint64 time;
    }

    /// @notice Lonjakan ukuran terbesar dalam satu catatan. Tanpa batas ini, kunci penulis yang bocor bisa mencatat
    ///         ukuran maksimum sekali saja dan membuat kontrak tidak bisa dipakai lagi.
    uint64 public constant MAX_GROWTH = 1_000_000;
    /// @notice SHA-256 alamat log yang dicatat kontrak ini.
    bytes32 public immutable logId;
    /// @notice Pemilik mengganti penulis dan menjeda. Di produksi gunakan dompet multisig.
    address public owner;
    address public pendingOwner;
    /// @notice Satu-satunya alamat yang boleh menambah catatan. Selalu berbeda dari pemilik.
    address public writer;
    bool public paused;
    uint64 public latestSize;
    mapping(uint64 size => Anchor) public anchors;

    event Anchored(uint64 indexed size, bytes32 indexed root, uint64 previousSize);
    event WriterChanged(address indexed previous, address indexed current);
    event PausedChanged(bool paused);
    event OwnershipOffered(address indexed owner, address indexed candidate);
    event OwnershipTransferred(address indexed previous, address indexed current);

    error NotOwner();
    error NotWriter();
    error NotCandidate();
    error Paused();
    error ZeroValue();
    error SizeNotIncreasing(uint64 latest, uint64 given);
    error GrowthTooLarge(uint64 latest, uint64 given);
    error RolesMustDiffer();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(bytes32 logId_, address owner_, address writer_) {
        if (logId_ == 0 || owner_ == address(0) || writer_ == address(0)) revert ZeroValue();
        if (owner_ == writer_) revert RolesMustDiffer();
        logId = logId_;
        owner = owner_;
        writer = writer_;
        emit OwnershipTransferred(address(0), owner_);
        emit WriterChanged(address(0), writer_);
    }

    /// @notice Tambahkan akar baru. Ukuran harus selalu naik, jadi catatan lama tidak pernah bisa ditimpa.
    function anchor(uint64 size, bytes32 root) external {
        if (msg.sender != writer) revert NotWriter();
        if (paused) revert Paused();
        if (root == 0) revert ZeroValue();
        uint64 previous = latestSize;
        if (size <= previous) revert SizeNotIncreasing(previous, size);
        if (size - previous > MAX_GROWTH) revert GrowthTooLarge(previous, size);
        anchors[size] = Anchor(root, uint64(block.timestamp));
        latestSize = size;
        emit Anchored(size, root, previous);
    }

    /// @notice Periksa bahwa `entry` berada di posisi `index` pada log berukuran `size` yang tercatat di sini.
    /// @dev Algoritma RFC 9162 bagian 2.1.3.2 dengan SHA-256. Siapa pun bisa memanggilnya tanpa biaya.
    function verify(bytes32 entry, uint64 index, uint64 size, bytes32[] calldata proof) external view returns (bool) {
        bytes32 root = anchors[size].root;
        if (root == 0 || index >= size) return false;
        uint64 f = index;
        uint64 s = size - 1;
        bytes32 r = sha256(abi.encodePacked(bytes1(0x00), entry));
        for (uint256 i = 0; i < proof.length; ++i) {
            if (s == 0) return false;
            if (f & 1 == 1 || f == s) {
                r = sha256(abi.encodePacked(bytes1(0x01), proof[i], r));
                while (f != 0 && f & 1 == 0) {
                    f >>= 1;
                    s >>= 1;
                }
            } else {
                r = sha256(abi.encodePacked(bytes1(0x01), r, proof[i]));
            }
            f >>= 1;
            s >>= 1;
        }
        return s == 0 && r == root;
    }

    /// @notice Ganti penulis, misalnya saat kuncinya bocor. Catatan lama tidak terpengaruh.
    function setWriter(address next) external onlyOwner {
        if (next == address(0)) revert ZeroValue();
        if (next == owner) revert RolesMustDiffer();
        emit WriterChanged(writer, next);
        writer = next;
    }

    function setPaused(bool value) external onlyOwner {
        paused = value;
        emit PausedChanged(value);
    }

    /// @notice Pindah kepemilikan dalam dua langkah supaya salah ketik alamat tidak mengunci kontrak.
    function offerOwnership(address candidate) external onlyOwner {
        pendingOwner = candidate;
        emit OwnershipOffered(owner, candidate);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotCandidate();
        if (msg.sender == writer) revert RolesMustDiffer();
        emit OwnershipTransferred(owner, msg.sender);
        owner = msg.sender;
        pendingOwner = address(0);
    }
}
