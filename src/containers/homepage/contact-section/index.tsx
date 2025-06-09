import { Content } from "@/types/Content"
import { Typography, Box, TextField, Button } from "@mui/material";

export default function ContactSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div id={props.id} className='pt-[80px] pb-[48px] px-auto'>
            <div className='mb-[12px]'>
                <Typography sx={{ fontFamily: 'inherit', textAlign: 'center' }} variant='h3'>
                    Contact Me
                </Typography>
            </div>

            <form className='bg-[#ffffff] pb-[32px] px-auto' action="https://formspree.io/f/mleaajdb" id="contact-form" method="POST">
                <Box sx={{ '& .MuiTextField-root': { m: 1 }}}>
                    <div className='flex justify-center'>
                        <TextField sx={{ width: '40%' }} inputProps={{ name: 'First_Name' }} label="First Name" />
                        <TextField sx={{width: '39%'}} inputProps={{ name: 'Last_Name' }} label="Last Name" />  
                    </div>
                    <div className='flex justify-center'>
                        <TextField sx={{width: '80%'}} inputProps={{ name: 'Email' }} label="E-mail Address" />
                    </div>
                    <div className='flex justify-center'>
                        <TextField sx={{width: '80%'}} inputProps={{ name: 'Subject' }} label="Subject of message" />
                    </div>
                    <div className='flex justify-center'>
                        <TextField sx={{ width: '80%' }} inputProps={{ name: 'Message' }} label="Message" multiline minRows={4} placeholder='Type your message here...' />
                    </div>
                    <div className='flex justify-center'>
                        <Button sx={{width: '80%', backgroundColor: 'black'}} variant='contained' fullWidth type='submit'>
                            Submit
                        </Button>
                    </div>
                    <div className='flex justify-end pr-[10%] pt-[12px]'>
                        <small>Powered by <img className='inline-block ml-3' src="https://formspree.io/img/formspree-new.svg" width='64rem' height='64rem' alt='FormSpree'/></small>
                    </div>
                </Box>
            </form>
        </div>
    )
}