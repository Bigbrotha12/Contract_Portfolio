// import { ConnectionData } from "@/types/ConnectionData";
// import { TransactionStatus } from "@/types/TransactionStatus";
// import { Button, Card, CardActions, CardContent, Typography } from "@mui/material";
// import { useContext } from "react";

// export default function EventItem(props: {status: TransactionStatus, hash: string})
// {
//     const connection = useContext<ConnectionData>(ConnectionContext);

//     return (
//         <div className='my-[12px]'>
//             <Card>
//                 <Typography sx={{ paddingLeft: '6px', paddingTop: '6px' }}>Status: {statusParser(props.status)}</Typography>
                
//                 <CardContent sx={{paddingX: 'auto'}}>
//                     {shortAddress(props.hash)}
//                 </CardContent>

//                 <CardActions>
//                     <Button onClick={() => {
//                         window.open(connection.network.explorer + '/tx/' + props.hash, "_blank")?.focus();
//                     }}>View in Explorer</Button>
//                 </CardActions>
//             </Card>
//         </div>
//     )
// }

// function statusParser(status: TransactionStatus): string {
//     switch (status) {
//         case TransactionStatus.DRAFT:
//             return "Draft";
//         case TransactionStatus.PENDING:
//             return "Pending";
//         case TransactionStatus.CONFIRMED:
//             return "Confirmed";
//         default:
//             return "Unknown";
//     }
// }

// function shortAddress(address: string): string {
//     return address.length > 10 ? address.substring(0, 6) + "..." +  address.substring(address.length - 5) : address;
// }
