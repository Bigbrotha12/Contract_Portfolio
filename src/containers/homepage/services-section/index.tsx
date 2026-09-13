import { Content } from "@/types/Content"
import { Avatar, Card, CardContent, CardHeader, Grid, Typography } from "@mui/material"

export default function ServicesSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div className='pt-[80px] pb-[48px] px-auto' id={props.id}>
            <div>
                <Typography sx={{ fontFamily: 'inherit', textAlign: 'center' }} variant='h3' >
                    {props.title}
                </Typography>
            </div>

            <div id='ServicesGrid'>
                <Grid container sx={{margin: '0px', padding: '12px'} } spacing={4}>
                    {
                        props.items.map((card, index) => {
                            return (
                                <Grid columns={6} key={card.title}>
                                    <div className={`animate__animated animate__delay-${Math.floor(index / 2) + 2}s ${index % 2 === 0 ? 'animate__fadeInLeft' : 'animate__fadeInRight'}`}>
                                    <Card>
                                        <CardHeader
                                            avatar={<Avatar sx={{ bgcolor: 'rgb(30,100,80)' }}> </Avatar>}
                                            titleTypographyProps={{ fontSize: '24px', fontFamily: 'inherit' }}
                                            title={card.title}
                                        />
                                        <CardContent>
                                            {card.content}
                                        </CardContent>
                                    </Card>
                                    </div>
                                </Grid>
                            )
                        })
                    }
                </Grid>
            </div>
        </div>
    )
}