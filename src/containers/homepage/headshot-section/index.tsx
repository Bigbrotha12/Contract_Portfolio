import { Content } from "@/types/Content";
import { Typography } from "@mui/material";

export default function HeadshotSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div className='relative' id={props.id}>
            <div>
                <img src={null} className='ml-auto w-[800px] h-max-[800px]' />
            </div>
            <div className='relative md:absolute bottom-[20%] left-0 w-full pr-auto pl-[32px] mt-[12px] z-10'>
                <Typography sx={{fontFamily: 'inherit'}} variant='h3'>
                    I'm Rafael <br /> Mendoza
                </Typography>
                <Typography sx={{fontFamily: 'inherit'}} variant='h6'>
                    and I'm a Blockchain Developer
                </Typography>
            </div>
        </div>
    )
}