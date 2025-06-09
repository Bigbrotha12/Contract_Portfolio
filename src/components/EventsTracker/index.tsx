// import { ConnectionData } from "@/types/ConnectionData";
// import { Card, CardContent, CardHeader } from "@mui/material";
// import { useContext } from "react";
// import EventItem from "@/components/EventItem";

// export default function EventTracker()
// {
//     const connection = useContext<ConnectionData>(ConnectionContext);
//     return (
//         <Card>
//             <CardHeader title="Event Tracker" />
//             <CardContent>
//             {
//                 Array.from(connection.transactions.entries()).map((tx) => {
//                     return (
//                         connection.network.name === tx[1].network && <EventItem key={tx[0]} status={tx[1].status} hash={tx[0]} />
//                     )
//                 })   
//             }
//             </CardContent>
//         </Card>
//     )
// }