// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title DemoToken
/// @author Rafael Mendoza
/// @notice ERC20 with a public faucet, used as the common asset of the portfolio demos.
/// @dev Minters can create tokens but can never burn a holder's balance without an allowance.
contract DemoToken is ERC20, ERC20Burnable, ERC20Permit, Ownable2Step {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 public constant FAUCET_AMOUNT = 100 ether;
    uint256 public constant FAUCET_COOLDOWN = 1 hours;

    mapping(address minter => bool allowed) public s_minters;
    mapping(address user => uint256 timestamp) public s_nextFaucetAt;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event MinterChanged(address indexed minter, bool allowed);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error DemoToken__NotMinter(address caller);
    error DemoToken__FaucetCooldown(uint256 availableAt);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @param _name token name
    /// @param _symbol token symbol
    /// @param _owner account allowed to manage minters
    constructor(string memory _name, string memory _symbol, address _owner)
        ERC20(_name, _symbol)
        ERC20Permit(_name)
        Ownable(_owner)
    {}

    /// @notice Mints a fixed amount to the caller, at most once per cooldown.
    function faucet() external {
        uint256 availableAt = s_nextFaucetAt[msg.sender];
        if (block.timestamp < availableAt) revert DemoToken__FaucetCooldown(availableAt);

        s_nextFaucetAt[msg.sender] = block.timestamp + FAUCET_COOLDOWN;
        _mint(msg.sender, FAUCET_AMOUNT);
    }

    /// @notice Mints tokens. Restricted to allowed minters.
    function mint(address _to, uint256 _amount) external {
        if (!s_minters[msg.sender]) revert DemoToken__NotMinter(msg.sender);
        _mint(_to, _amount);
    }

    /// @notice Grants or revokes minting rights.
    function setMinter(address _minter, bool _allowed) external onlyOwner {
        s_minters[_minter] = _allowed;
        emit MinterChanged(_minter, _allowed);
    }
}
