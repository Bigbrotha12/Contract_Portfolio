import { ContainerConstants } from "@/types/ContainerConstants";
import { Typography, Link } from "@mui/material";
import Image from "next/image";

export default function Footer(props: ContainerConstants)
{
    return (
        <div className='bg-[#fafafa] pb-[12px] pt-[42px] px-auto'>
            <div className='ml-[42px] pb-[12px]'>
                <Typography sx={{ fontFamily: 'inherit', fontWeight: 'bold' }} variant='h5'>
                    Follow Me
                </Typography>

                {props.items.map((link) => {
                  return (
                    <Link key={link.title} href={link.content} className='flex decoration-inherit my-[12px]' underline="hover" color="inherit" >
                        <Image src={link.icon} alt={link.title} width={30} height={30} />
                        <Typography variant='h5' >
                            {link.title}
                        </Typography>
                    </Link>
                  );
                })}
            </div>

            <div className='flex justify-center align-bottom'>
                <Typography sx={{ fontFamily: 'inherit' }}><small>Copyright ©{new Date(Date.now()).getFullYear()} All rights reserved</small></Typography>
            </div>
        </div>
    )
}