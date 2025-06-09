// import { Networks } from "@/app/application/constants";
// import { Action } from "@/types/Action";
// import { ConnectionData } from "@/types/ConnectionData";
// import { Network } from "@/types/Network";
// import { NetworkName } from "@/types/NetworkName";
// import { FormControl, InputLabel, MenuItem, Select } from "@mui/material";
// import { Dispatch, Fragment, useContext } from "react";

// export default function Selector(props: {title: string, setConnection: Dispatch<Action>})
// { 
//     const controller = useContext<IController>(ControllerContext); 
//     const connection = useContext<ConnectionData>(ConnectionContext);

//     const handleSelection = async (event) =>
//     {
//         let chain = Networks.get(event.target.value);
//         if (chain)
//         {
//             let network = await controller.ChangeNetwork(chain, connection.walletMnemonics);
//             props.setConnection({ type: "NETWORK_CHANGE", payload: chain });
//         }
//     }

//     return (
//         <Fragment>
//             <FormControl fullWidth>
//                 <InputLabel id={props.title}>{props.title}</InputLabel>
//                 <Select
//                     labelId={props.title}
//                     value={connection.network.name}
//                     label={props.title}
//                     onChange={handleSelection}
//                 >
//                     {
//                         Array.from(Networks.keys()).map((name) => {
//                             return (
//                                 <MenuItem value={name} hidden={name === 'Not Connected'}>
//                                     <div className='flex'>
//                                         <img className='mr-[6px] w-[2rem] h-[2rem]' src={Networks.get(name)?.icon} />
//                                         <div className='my-auto align-middle'>{name}</div>
//                                     </div>
//                                 </MenuItem>)
//                         })
//                     }
//                 </Select>
//             </FormControl>
//         </Fragment>
//     )
// }

// function NetworkOptions(props: { options: Map<NetworkName, Network>}): React.ReactNode {
//     let available: Array<React.ReactNode> = [];
//     props.options.forEach((value, key) => {
//         available.push(<MenuItem key={value.id} value={key}>{value.name}</MenuItem>);
//     })
//     return (
//         <Fragment>
//             {available.map(value => {return value})}
//         </Fragment>
//     )
// }