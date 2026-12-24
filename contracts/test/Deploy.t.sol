// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {Deploy} from "../script/Deploy.s.sol";
import {TokenBridge} from "../src/bridge/TokenBridge.sol";
import {CoinFlip} from "../src/oracle/CoinFlip.sol";
import {StakingRewards} from "../src/staking/StakingRewards.sol";
import {DemoToken} from "../src/token/DemoToken.sol";

contract DeployTest is Test {
    function test_DeploysEverythingReadyToUse() public {
        vm.setEnv("ATTESTER", vm.toString(makeAddr("attester")));
        vm.setEnv("SALT", "deploy-test");
        string memory json = new Deploy().deploy();
        TokenBridge bridge = TokenBridge(vm.parseJsonAddress(json, ".TokenBridge"));
        CoinFlip coinFlip = CoinFlip(vm.parseJsonAddress(json, ".CoinFlip"));
        StakingRewards staking = StakingRewards(vm.parseJsonAddress(json, ".StakingRewards"));
        DemoToken token = DemoToken(vm.parseJsonAddress(json, ".DemoToken"));

        assertEq(bridge.s_remotes(31338), address(bridge));
        assertTrue(token.s_minters(address(bridge)));
        assertFalse(token.s_minters(token.owner()));
        assertEq(coinFlip.bankroll(), 1_000_000 ether);
        assertGt(staking.s_rewardRate(), 0);
        assertEq(staking.i_rewardToken().balanceOf(staking.owner()), 0);

        assertEq(new Deploy().deploy(), json);
        assertEq(coinFlip.bankroll(), 1_000_000 ether);
    }

    function test_RevertWhen_ChainIsUnsupported() public {
        vm.chainId(1);
        Deploy deploy = new Deploy();
        vm.expectRevert(abi.encodeWithSelector(Deploy.Deploy__UnsupportedChain.selector, 1));
        deploy.deploy();
    }
}
