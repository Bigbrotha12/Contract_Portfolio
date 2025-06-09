import { Content } from "@/types/Content"
import { Card, Grid, Typography } from "@mui/material"

export default function SkillsSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div className='bg-[#242424] text-white pt-[80px] pb-[48px] px-auto' id={props.id}>
            <div>
                <Typography sx={{ fontFamily: 'inherit', textAlign: 'center' }} variant='h3' >
                    {props.title}
                </Typography>
            </div>

            <div className='py-[48px] border border-indigo-600'>
                <Grid container spacing={6}>
                {
                    props.items.map((content) => {
                        return (
                            <Grid key={content.title} >
                                <Card>
                                    <div className='flex text-center'>
                                    <img className='mr-[12px]' src={content.icon || ""} alt='icon' width='30rem' height='30rem' /> 
                                        <p className='my-auto'>{content.title}</p>
                                    </div>
                                    <ul className='my-[12px] pl-[32px] list-disc text-[#cbcbcb]'>
                                        {
                                            content.content.split(',').map((item) => {
                                                return (<li key={item}>{item}</li>);
                                            })
                                        }
                                    </ul> 
                                </Card> 
                            </Grid>
                        )
                    })
                }
                </Grid>
            </div>
        </div>
    )
}