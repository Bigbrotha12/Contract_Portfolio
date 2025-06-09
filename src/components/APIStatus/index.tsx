import { Circle } from "@mui/icons-material";
import { Icon, Typography } from "@mui/material";

export default function APIStatus(props: {connected: boolean})
{
    return (
        <div className='hidden lg:flex mr-[12px]'>
            <div className='my-auto px-[12px]'>
                <Typography fontFamily='inherit'>Status</Typography>
            </div>
            
            <div className={'my-auto h-auto w-auto ' + `${props.connected ? 'text-green-500' : 'text-[#ab4141]'}`}>
            <Icon sx={{ height: 'auto', width: 'auto' }} color='inherit'><Circle /></Icon>
            </div>
        </div>
    )
}