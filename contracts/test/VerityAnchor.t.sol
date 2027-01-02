// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {VerityAnchor} from "../src/VerityAnchor.sol";

interface Vm {
    function prank(address) external;
    function expectRevert(bytes calldata) external;
    function warp(uint256) external;
    function assume(bool) external pure;
}

/// Pohon acuan rekursif (definisi RFC 6962), sengaja ditulis berbeda dari algoritma di kontrak.
library Ref {
    function leaf(bytes32 d) internal pure returns (bytes32) { return sha256(abi.encodePacked(bytes1(0x00), d)); }
    function cut(uint256 n) internal pure returns (uint256 k) { k = 1; while (k * 2 < n) k *= 2; }
    function root(bytes32[] memory l, uint256 a, uint256 b) internal pure returns (bytes32) {
        if (b - a == 1) return leaf(l[a]);
        uint256 k = cut(b - a);
        return sha256(abi.encodePacked(bytes1(0x01), root(l, a, a + k), root(l, a + k, b)));
    }
    function proof(bytes32[] memory l, uint256 i) internal pure returns (bytes32[] memory out) {
        bytes32[] memory t = new bytes32[](64);
        uint256 n; uint256 a; uint256 b = l.length;
        while (b - a > 1) {
            uint256 k = cut(b - a);
            if (i < a + k) { t[n++] = root(l, a + k, b); b = a + k; } else { t[n++] = root(l, a, a + k); a = a + k; }
        }
        out = new bytes32[](n);
        for (uint256 j; j < n; ++j) out[j] = t[n - 1 - j];
    }
}

contract VerityAnchorTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant OWNER = address(0xA11CE);
    address constant WRITER = address(0xB0B);
    VerityAnchor a;

    function setUp() public { a = new VerityAnchor(bytes32(uint256(1)), OWNER, WRITER); }
    function put(uint64 size, bytes32 root) internal { vm.prank(WRITER); a.anchor(size, root); }
    function leaves(uint256 n, bytes32 seed) internal pure returns (bytes32[] memory l) { l = new bytes32[](n); for (uint256 i; i < n; ++i) l[i] = keccak256(abi.encode(seed, i)); }

    function test_CatatanTersimpan() public {
        vm.warp(1_800_000_000);
        put(5, bytes32(uint256(9)));
        (bytes32 r, uint64 t) = a.anchors(5);
        require(r == bytes32(uint256(9)) && t == 1_800_000_000 && a.latestSize() == 5);
    }
    function test_LonjakanUkuranDibatasi() public {
        uint64 max = a.MAX_GROWTH();
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.GrowthTooLarge.selector, uint64(0), type(uint64).max));
        put(type(uint64).max, bytes32(uint256(1)));
        put(max, bytes32(uint256(1)));
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.GrowthTooLarge.selector, max, 2 * max + 1));
        put(2 * max + 1, bytes32(uint256(1)));
        put(2 * max, bytes32(uint256(1)));
    }
    function test_PemilikDanPenulisSelaluBerbeda() public {
        bytes memory e = abi.encodeWithSelector(VerityAnchor.RolesMustDiffer.selector);
        vm.expectRevert(e); new VerityAnchor(bytes32(uint256(1)), OWNER, OWNER);
        vm.expectRevert(e); vm.prank(OWNER); a.setWriter(OWNER);
        vm.prank(OWNER); a.offerOwnership(WRITER);
        vm.expectRevert(e); vm.prank(WRITER); a.acceptOwnership();
        require(a.owner() == OWNER && a.writer() == WRITER);
    }
    function test_PenulisDicabutLangsungTidakBisaMencatat() public {
        address next = address(0xCAFE);
        put(1, bytes32(uint256(1)));
        vm.prank(OWNER); a.setWriter(next);
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotWriter.selector));
        put(2, bytes32(uint256(2)));
        vm.prank(next); a.anchor(2, bytes32(uint256(2)));
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotOwner.selector)); vm.prank(next); a.setWriter(WRITER);
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotOwner.selector)); vm.prank(next); a.setPaused(true);
    }
    function testFuzz_HanyaPenulis(address x) public {
        vm.assume(x != WRITER);
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotWriter.selector));
        vm.prank(x); a.anchor(1, bytes32(uint256(1)));
    }
    function testFuzz_UkuranHarusNaik(uint64 first, uint64 second) public {
        first = first % a.MAX_GROWTH() + 1;
        second = second % (first + 1);
        put(first, bytes32(uint256(1)));
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.SizeNotIncreasing.selector, first, second));
        put(second, bytes32(uint256(2)));
    }
    function test_AkarKosongDitolak() public { vm.expectRevert(abi.encodeWithSelector(VerityAnchor.ZeroValue.selector)); put(1, 0); }
    function test_Jeda() public {
        vm.prank(OWNER); a.setPaused(true);
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.Paused.selector)); put(1, bytes32(uint256(1)));
        vm.prank(OWNER); a.setPaused(false); put(1, bytes32(uint256(1)));
    }
    function testFuzz_HanyaPemilik(address x) public {
        vm.assume(x != OWNER);
        bytes memory e = abi.encodeWithSelector(VerityAnchor.NotOwner.selector);
        vm.expectRevert(e); vm.prank(x); a.setWriter(x);
        vm.expectRevert(e); vm.prank(x); a.setPaused(true);
        vm.expectRevert(e); vm.prank(x); a.offerOwnership(x);
    }
    function test_GantiPenulis() public {
        put(1, bytes32(uint256(1)));
        vm.prank(OWNER); a.setWriter(address(0xC));
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotWriter.selector)); put(2, bytes32(uint256(2)));
        vm.prank(address(0xC)); a.anchor(2, bytes32(uint256(2)));
        (bytes32 r,) = a.anchors(1); require(r == bytes32(uint256(1)));
    }
    function test_PindahPemilikDuaLangkah() public {
        vm.prank(OWNER); a.offerOwnership(address(0xD)); require(a.owner() == OWNER);
        vm.expectRevert(abi.encodeWithSelector(VerityAnchor.NotCandidate.selector)); vm.prank(address(0xE)); a.acceptOwnership();
        vm.prank(address(0xD)); a.acceptOwnership(); require(a.owner() == address(0xD) && a.pendingOwner() == address(0));
    }
    function test_MenolakDana() public { (bool ok,) = address(a).call{value: 1}(""); require(!ok); }

    /// Semua posisi untuk ukuran 1 sampai 17, dibandingkan dengan pohon acuan.
    /// Biaya dijaga supaya perubahan kontrak tidak diam-diam membuat pencatatan jauh lebih mahal.
    function test_BiayaGas() public {
        put(1, bytes32(uint256(1)));
        uint256 g = gasleft(); put(2, bytes32(uint256(2))); uint256 dicatat = g - gasleft();
        require(dicatat < 70_000, "anchor terlalu mahal");
        bytes32[] memory l = new bytes32[](64);
        for (uint256 i; i < 64; ++i) l[i] = keccak256(abi.encode(i));
        put(64, Ref.root(l, 0, 64));
        bytes32[] memory p = Ref.proof(l, 37);
        g = gasleft(); require(a.verify(l[37], 37, 64, p)); uint256 diperiksa = g - gasleft();
        require(diperiksa < 25_000, "verify terlalu mahal");
    }
    function test_BuktiSemuaPosisi() public {
        for (uint256 n = 1; n <= 17; ++n) {
            bytes32[] memory l = leaves(n, "a");
            put(uint64(n), Ref.root(l, 0, n));
            for (uint256 i; i < n; ++i) {
                bytes32[] memory p = Ref.proof(l, i);
                require(a.verify(l[i], uint64(i), uint64(n), p), "bukti sah ditolak");
                require(!a.verify(keccak256("palsu"), uint64(i), uint64(n), p), "isi palsu diterima");
                if (n > 1) require(!a.verify(l[i], uint64((i + 1) % n), uint64(n), p), "posisi salah diterima");
            }
        }
    }
    function testFuzz_Bukti(uint8 rawN, uint8 rawI, bytes32 seed, uint8 flip) public {
        uint256 n = uint256(rawN) % 60 + 2; uint256 i = uint256(rawI) % n;
        bytes32[] memory l = leaves(n, seed); bytes32[] memory p = Ref.proof(l, i);
        put(uint64(n), Ref.root(l, 0, n));
        require(a.verify(l[i], uint64(i), uint64(n), p));
        require(!a.verify(l[i], uint64(i), uint64(n) + 1, p), "ukuran tanpa catatan");
        uint256 k = uint256(flip) % p.length; p[k] = ~p[k];
        require(!a.verify(l[i], uint64(i), uint64(n), p), "bukti rusak diterima");
    }
}

/// Menjalankan pemanggil acak untuk menguji sifat yang harus selalu benar.
contract Handler {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    VerityAnchor public a;
    uint64[] public sizes;
    mapping(uint64 => bytes32) public expected;
    constructor(VerityAnchor a_) { a = a_; }
    function anchor(uint64 step, bytes32 root, bool honest) external {
        uint64 size = honest ? a.latestSize() + step % 1000 : step % 1000;
        try a.anchor(size, root) { sizes.push(size); expected[size] = root; } catch {}
    }
    function stranger(address who, uint64 size, bytes32 root) external { vm.assume(who != address(this)); vm.prank(who); try a.anchor(size, root) { revert("orang asing bisa menulis"); } catch {} }
    function count() external view returns (uint256) { return sizes.length; }
}
contract VerityAnchorInvariants {
    Handler h;
    function setUp() public {
        // Handler menjadi penulis: alamatnya dihitung dulu karena penulis ditetapkan saat kontrak dibuat
        VerityAnchor a = new VerityAnchor(bytes32(uint256(1)), address(this), address(0xDEAD));
        h = new Handler(a); a.setWriter(address(h));
    }
    function targetContracts() public view returns (address[] memory t) { t = new address[](1); t[0] = address(h); }
    function invariant_CatatanTidakPernahBerubah() public view {
        VerityAnchor a = h.a(); uint64 last;
        for (uint256 i; i < h.count(); ++i) {
            uint64 s = h.sizes(i); (bytes32 r,) = a.anchors(s);
            require(s > last && r == h.expected(s) && r != 0); last = s;
        }
        require(a.latestSize() == last);
    }
}
