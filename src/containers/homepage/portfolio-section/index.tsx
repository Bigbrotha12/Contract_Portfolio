"use client"
import { Content } from "@/types/Content"
import { Button, Card, CardActions, CardHeader, CardMedia, Grid, Link, Typography } from "@mui/material"

export default function PortfolioSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div className='bg-[#242424] text-white' id={props.id}>
            <div className='w-full pt-[80px] pb-[48px]'>
                <Typography sx={{ fontFamily: 'inherit', textAlign: 'center'}} variant='h3'>
                    {props.title}
                </Typography>
            </div>

            <Grid container sx={{marginX: '24px', paddingY: '32px', paddingX: 'auto'}} spacing={0}>
                    {
                        props.items.map(content => {
                            return (
                                <Grid columns={12} key={content.title}>
                                
                                    <Card sx={{maxHeight: '360px', position: 'relative'}}>
                                        <CardHeader title={content.title} titleTypographyProps={{textAlign: 'center', fontFamily: 'inherit'}} />
                                        <CardMedia component='img' image={content.icon || ''} alt='image' />
                                        <CardActions sx={{position: 'absolute', bottom: '12px'}}>
                                            <Button sx={{backgroundColor: '#242424'}}  variant='contained'>
                                            <Link
                                                onClick={() => {
                                                    if (content.content.startsWith('https')) {
                                                        window.location.replace(content.content)
                                                    }
                                                }}
                                                >
                                                    Live Site
                                            </Link>
                                            </Button>
                                            <Button sx={{backgroundColor: '#242424'}} variant='contained'>Video Demo</Button>
                                            <Button sx={{backgroundColor: '#242424'}} variant='contained'>Source Code</Button>
                                        </CardActions>
                                    </Card>
                                
                                </Grid>
                            )
                        })
                    }
                
            </Grid>
            
        </div>
    )
}