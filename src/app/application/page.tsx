// "use client"
// import ContractInterface from "@/components/ContractInterface";
// import Airdrop from "@/components/Contracts/Airdrop";
// import Bridge from "@/components/Contracts/Bridge";
// import EmptyContract from "@/components/Contracts/EmptyContract";
// import Flipper from "@/components/Contracts/Flipper";
// import NFTToken from "@/components/Contracts/NFTToken";
// import Staker from "@/components/Contracts/Staker";
// import EventsTracker from "@/components/EventsTracker";
// import { Header, W3Header } from "@/components/Header";
// import InfoBanner from "@/components/InfoBanner";
// import { ConnectionContext } from "@/store/ConnectionContext";
// import { Action } from "@/types/Action";
// import { ConnectionData } from "@/types/ConnectionData";
// import { Content } from "@/types/Content";
// import { Grid } from "@mui/material";
// import { Dispatch, useContext, useEffect, useState } from "react";


// export default function Page(props: {setConnection: Dispatch<Action>})
// {
//     const [infoBanner, setInfoBanner] = useState<{ message: string, warning: string }>({ message: '', warning: '' });
//     const connection: ConnectionData = useContext(ConnectionContext); 
//     const headerItem: Array<Content> = [
//         { title: 'Home', icon: null, content: "/" },
//         { title: 'Services', icon: null, content: "/#services" },
//         { title: 'About', icon: null, content: "/#about" },
//         { title: 'Portfolio', icon: null, content: "/#portfolio" },
//         { title: 'Skills', icon: null, content: "/#skills" }, 
//         { title: 'Contact', icon: null, content: "/#contact" }
//     ]

//     useEffect(() => {
//         window.scrollTo(0, 0)
//     }, []);

//     return (
        
//             <div className='w-full min-h-screen bg-gray-200'>
                
//                 <Header title='Rafael' id='top' items={headerItem} />
//                 <W3Header setConnection={props.setConnection} />
//                 <Grid container spacing={2} justifyContent='center' marginX={'5%'}>

//                     <Grid columns={12}>
//                         <InfoBanner message={infoBanner.message} warning={infoBanner.warning} />
//                     </Grid>
                
//                     <Grid columns={connection.transactions.size === 0 ? 12 : 9} >
//                         <ContractInterface>
//                             <DisplayContract
//                                 contractName={connection.contract.name}
//                                 setConnection={props.setConnection}
//                                 setInfoBanner={setInfoBanner}
//                             />
//                         </ContractInterface>
//                     </Grid>

//                     <Grid columns={3} visibility={connection.transactions.size === 0 ? 'hidden' : 'visible'}>
//                         <EventsTracker />
//                     </Grid>
                    
//                 </Grid>
//             </div>
        
//     )
// }

// function DisplayContract(props: { contractName: string, setConnection: React.Dispatch<Action>, setInfoBanner: React.Dispatch<React.SetStateAction<{message: string, warning: string}>> })
//     {
//         switch (props.contractName)
//         {
//             case "Airdrop":
//                 return <Airdrop recipientCount={4} setConnection={props.setConnection} setInfoBanner={props.setInfoBanner}  />
//             case "Bridge":
//                 return <Bridge setConnection={props.setConnection} setInfoBanner={props.setInfoBanner} />
//             case "Flipper":
//                 return <Flipper setConnection={props.setConnection} setInfoBanner={props.setInfoBanner} />
//             case "NFT":
//                 return <NFTToken setConnection={props.setConnection} setInfoBanner={props.setInfoBanner} />
//             case "Staker":
//                 return <Staker setConnection={props.setConnection} setInfoBanner={props.setInfoBanner} />
//             default:
//                 return <EmptyContract setConnection={props.setConnection} setInfoBanner={props.setInfoBanner} />
//         }
//     }