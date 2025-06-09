// import { Action } from "@/types/Action";
// import { ConnectionData } from "@/types/ConnectionData";
// import { ContractName } from "@/types/ContractName";
// import { FormControl, InputLabel, MenuItem, Select } from "@mui/material";
// import { Dispatch, Fragment, useContext } from "react";

// export default function ContractSelector(props: {title: string, setConnection: Dispatch<Action>})
// { 
//     const connection = useContext<ConnectionData>(ConnectionContext);
    
//     return (
//         <Fragment>
//             <FormControl fullWidth>
//                 <InputLabel id={props.title}>{props.title}</InputLabel>
//                 <Select
//                     labelId={props.title}
//                     value={connection.contract.name}
//                     label={props.title}
//                     onChange={(e) => {
//                         if (validateName(e.target.value)) {
//                             props.setConnection({type: "CONTRACT_CHANGE", payload: Contracts.get(e.target.value)!})
//                         }
//                     }}
//                 >
//                 {
//                     Array.from(Contracts.keys()).filter((name) => name !== "Token").map((name) => {
//                         return (
//                             <MenuItem value={name} disabled={name === 'Empty'}>
//                                 {name}
//                             </MenuItem>
//                         )
//                     })
//                 }
//                 </Select>
//             </FormControl>
//         </Fragment>
//     )
// }

// function validateName(test: string): test is ContractName {
//     return Contracts.get(test as ContractName) !== undefined;
// }