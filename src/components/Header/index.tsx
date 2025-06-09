import { Fragment } from "react";
import { Content } from "@/types/Content";
import { Link } from "@mui/material";
import { ContainerConstants } from "@/types/ContainerConstants";

export default function Header(props: ContainerConstants): React.ReactNode {
    return (
        <div id={props.id} className='bg-[#242424] text-white py-[12px] flex justify-evenly w-full min-h-[48px] sticky top-0 z-10 shadow-md'>
            {
                props.items.map((headerItem, index) => {
                    return (
                        <Fragment key={index}>

                            {Math.floor(props.items.length / 2) === index &&
                            <Link
                                sx={{ marginBlock: 'auto', color: 'white', fontSize: '32px' }}
                                href='/'
                                underline='hover'
                                color='primary'
                            >
                                Rafael
                            </Link>}
                            
                            <Link
                                sx={{ marginBlock: 'auto', color: 'white', fontSize: '16px' }}
                                href={headerItem.content || ''}
                                underline='hover'
                                color='primary'
                            >
                                {headerItem.title}
                            </Link>
                        </Fragment>
                    )
                })
            }
        </div>
    )
}