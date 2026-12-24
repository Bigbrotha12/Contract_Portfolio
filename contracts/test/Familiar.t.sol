// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {SlotDerivation} from "@openzeppelin/contracts/utils/SlotDerivation.sol";
import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {FamiliarArt} from "../src/nft/FamiliarArt.sol";
import {FamiliarFactory} from "../src/nft/FamiliarFactory.sol";
import {FamiliarV1} from "../src/nft/FamiliarV1.sol";
import {FamiliarV2} from "../src/nft/FamiliarV2.sol";

contract FamiliarTest is Test {
    using SlotDerivation for string;

    FamiliarFactory internal factory;
    address internal v2;
    FamiliarV1 internal nft;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        v2 = address(new FamiliarV2());
        factory = new FamiliarFactory(address(new FamiliarV1()), v2);
        vm.prank(alice);
        nft = FamiliarV1(factory.createCollection());
    }

    function _implementation(address _proxy) internal view returns (address) {
        return address(uint160(uint256(vm.load(_proxy, ERC1967Utils.IMPLEMENTATION_SLOT))));
    }

    function test_FactoryCreatesOwnedCollection() public view {
        assertEq(factory.s_latestCollection(alice), address(nft));
        assertEq(nft.owner(), alice);
        assertEq(nft.name(), "Familiar");
        assertEq(nft.symbol(), "FAM");
        assertEq(nft.version(), "1");
        assertEq(_implementation(address(nft)), factory.i_implementationV1());
    }

    function test_RevertWhen_InitializedAgain() public {
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        nft.initialize(bob);
        FamiliarV1 implementation = FamiliarV1(factory.i_implementationV1());
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        implementation.initialize(bob);
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        FamiliarV2(v2).initialize(bob);
    }

    function test_RevertWhen_StrangerMints() public {
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(OwnableUpgradeable.OwnableUnauthorizedAccount.selector, bob));
        nft.mint();
    }

    function test_MintCountsSupplyAndSellsOut() public {
        vm.startPrank(alice);
        for (uint256 i = 1; i <= nft.MAX_SUPPLY(); i++) {
            assertEq(nft.mint(), i);
            assertEq(nft.totalSupply(), i);
        }
        assertEq(nft.balanceOf(alice), 100);
        vm.expectRevert(FamiliarV1.Familiar__SoldOut.selector);
        nft.mint();
    }

    function test_UpgradeKeepsStateAndAddsTraining() public {
        vm.startPrank(alice);
        nft.mint();
        nft.transferFrom(alice, bob, 1);
        vm.stopPrank();
        string memory uriBefore = nft.tokenURI(1);

        vm.prank(alice);
        nft.upgradeToAndCall(v2, "");

        FamiliarV2 upgraded = FamiliarV2(address(nft));
        assertEq(_implementation(address(nft)), v2);
        assertEq(upgraded.version(), "2");
        assertEq(upgraded.ownerOf(1), bob);
        assertEq(upgraded.totalSupply(), 1);
        assertEq(upgraded.owner(), alice);
        assertEq(upgraded.level(1), 1);
        assertNotEq(upgraded.tokenURI(1), uriBefore);

        vm.startPrank(bob);
        for (uint256 i = 2; i <= upgraded.MAX_LEVEL(); i++) {
            upgraded.train(1);
            assertEq(upgraded.level(1), i);
        }
        vm.expectRevert(abi.encodeWithSelector(FamiliarV2.Familiar__MaxLevel.selector, 1));
        upgraded.train(1);
        vm.stopPrank();

        vm.expectRevert(abi.encodeWithSelector(FamiliarV2.Familiar__NotTokenOwner.selector, 1));
        upgraded.train(1);
    }

    function testFuzz_RevertWhen_NonOwnerUpgrades(address _caller) public {
        vm.assume(_caller != alice);
        vm.prank(_caller);
        vm.expectRevert(abi.encodeWithSelector(OwnableUpgradeable.OwnableUnauthorizedAccount.selector, _caller));
        nft.upgradeToAndCall(v2, "");
    }

    function test_RevertWhen_ImplementationIsNotUUPS() public {
        vm.prank(alice);
        vm.expectRevert();
        nft.upgradeToAndCall(address(factory), "");
    }

    function test_RevertWhen_TokenDoesNotExist() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 1));
        nft.tokenURI(1);
    }

    function test_RoyaltyAndInterfaces() public view {
        (address receiver, uint256 amount) = nft.royaltyInfo(1, 1 ether);
        assertEq(receiver, alice);
        assertEq(amount, 0.05 ether);
        assertTrue(nft.supportsInterface(type(IERC2981).interfaceId));
        assertTrue(nft.supportsInterface(type(IERC721).interfaceId));
    }

    function test_StorageNamespacesMatchERC7201() public {
        vm.prank(alice);
        nft.mint();
        bytes32 slot = string("portfolio.storage.Familiar").erc7201Slot();
        assertEq(uint256(vm.load(address(nft), slot)), 1);

        vm.prank(alice);
        nft.upgradeToAndCall(v2, "");
        vm.prank(alice);
        FamiliarV2(address(nft)).train(1);
        slot = keccak256(abi.encode(uint256(1), string("portfolio.storage.Training").erc7201Slot()));
        assertEq(uint256(vm.load(address(nft), slot)), 1);
    }

    function testFuzz_ArtRendersForAnySeed(bytes32 _seed, uint256 _level) public pure {
        assertGt(bytes(FamiliarArt.tokenURI(1, _seed, bound(_level, 0, 5))).length, 500);
    }
}
