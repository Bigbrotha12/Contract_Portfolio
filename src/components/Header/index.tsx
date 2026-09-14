import { Link } from "@mui/material";

export default function Header(): React.ReactNode {
    return (
        <div className='bg-[#242424] text-white py-[12px] flex justify-center w-full min-h-[48px] sticky top-0 z-10 shadow-md'>
            <Link
                sx={{ marginBlock: 'auto', color: 'white', fontSize: '32px' }}
                href='/'
                underline='hover'
                color='primary'
            >
                Contracts
            </Link>
        </div>
    )
}
