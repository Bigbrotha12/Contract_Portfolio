import { Dispatch, useContext, useState } from "react";
import { Action } from "@/types/Action";
import { ConnectionData } from "@/types/ConnectionData";
import { Wallet } from "@mui/icons-material";
import { Button, Chip, ClickAwayListener, Menu, MenuItem } from "@mui/material";
import { ConnectionContext } from "@/store/ConnectionContext";


export default function Account(props: {setConnection: Dispatch<Action>})
{
    const [openMenu, setOpenMenu] = useState<boolean>(false);
    const [anchor, setAnchor] = useState<HTMLElement>();
    const connection = useContext<ConnectionData>(ConnectionContext);

    function handleMenu(event) {
        setAnchor(event.target);
        setOpenMenu(true);
    }

    function copyAddress() {
        navigator.clipboard.writeText(connection.account);
        setOpenMenu(false);
    }

    function disconnect() {
        props.setConnection({ type: "DISCONNECT_ACCOUNT", payload: null });
        setOpenMenu(false);
    }

    return (
        
        <div className='flex align-middle px-[32px]'>
            <ClickAwayListener onClickAway={() => setOpenMenu(false)}>
                <Button onClick={handleMenu}>
                    <Chip
                        sx={{padding: '12px'}}
                        icon={<Wallet />}
                        label={shortAddress(connection.account)}
                        variant='outlined' />
                </Button>
            </ClickAwayListener>

            <Menu
                anchorEl={anchor}
                open={openMenu}
            >
                <MenuItem onClick={copyAddress}>Copy Address</MenuItem>
                <MenuItem onClick={disconnect}>Disconnect</MenuItem>
            </Menu>
        </div>
        
    )
}

function shortAddress(address: string)
{
    return address.length > 10 ? address.substring(0, 6) + "..." +  address.substring(address.length - 5) : address;
}