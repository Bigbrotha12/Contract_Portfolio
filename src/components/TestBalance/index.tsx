// import { useTestToken } from "@/hooks/contract-hooks/useToken";
// import IToken from "@/services/contracts-interface/IToken";
// import { ConnectionContext } from "@/store/ConnectionContext";
// import TokenContext from "@/store/contracts-context/TokenContext";
// import { Action } from "@/types/Action";
// import { ConnectionData } from "@/types/ConnectionData";
// import { Box, ClickAwayListener, Menu, MenuItem, Typography } from "@mui/material";
// import { Dispatch, useContext, useEffect, useState } from "react";

// export default function TestBalance(props: {setConnection: Dispatch<Action>})
// {
//     const [openMenu, setOpenMenu] = useState<boolean>(false);
//     const [anchor, setAnchor] = useState<HTMLElement>();
//     const [gasBalance, setGasBalance] = useState<string>('0');
//     const controller = useContext<IToken>(TokenContext); 
//     const connection = useContext<ConnectionData>(ConnectionContext);
//     const [amount, token, transactions, error] = useTestToken(connection.account, connection.network.name, controller, connection.transactions, connection.walletMnemonics);

//     useEffect(() => {
//         props.setConnection({ type: "ADD_TRANSACTION", payload: transactions });
//     }, [transactions]);

//     useEffect(() => {
//         (async () => {
//             if (!connection.account || !connection.network) { return; }
//             let [error, gas] = ["", 0];
//             if (!gas) {
//                 console.error(error);
//                 return;
//             }
//             setGasBalance(gas.toString());
//         })();
//     }, [connection.account, connection.network, connection.transactions]);

//     return (
        
//         <div className='flex my-auto px-[32px]'>
//             <ClickAwayListener onClickAway={() => setOpenMenu(false)}>
//                 <button
//                     className='flex gap-3'
//                     onClick={(e) => {
//                     setAnchor(e.target as HTMLElement);
//                     setOpenMenu(true);
//                 }}>
//                     <Box sx={{border: '1px solid #c5c5c5', padding: '6px', minWidth: '160px'}}>
//                         <Typography>{`DEMO Tokens: ${amount}`}</Typography>
//                     </Box>

//                     <div className='hidden lg:block'>
//                     <Box sx={{border: '1px solid #c5c5c5', padding: '6px', minWidth: '160px'}}>
//                         <Typography>{`Gas Tokens: ${gasBalance}`}</Typography>
//                     </Box>
//                     </div>
                  
//                 </button>
//             </ClickAwayListener>
  
//             <Menu anchorEl={anchor} open={openMenu}>
//                 <MenuItem onClick={() => {
//                     token.faucet();
//                     setOpenMenu(false);
//                 }}>Get DEMO Tokens</MenuItem>
//                 <MenuItem onClick={() => {
//                     if (connection.network.faucet) {
//                         setOpenMenu(false);
//                         window.open(connection.network.faucet, "_blank")?.focus();
//                     }
//                 }}>Get Gas Tokens</MenuItem>
//             </Menu>  
//         </div>
//     )
// }

// function formatAmount(amount: string, decimals: number): string
// {
//     let decimalIndex = amount.indexOf(".");
//     if (decimalIndex <= 0) { return amount; }
    
//     let desiredLength = decimalIndex + decimals + 1;
//     return amount.length > desiredLength ? amount.substring(0, desiredLength) : amount;
// }