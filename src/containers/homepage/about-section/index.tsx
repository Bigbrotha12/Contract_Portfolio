import { Card, CardContent, CardMedia, Typography } from "@mui/material";
import { Grid } from "@mui/material";
import { Content } from "@/types/Content";

export default function AboutSection(props: {title: string, id: string, items: Array<Content>}): React.ReactNode {
    return (
        <div className='pt-[80px] pb-[48px] px-[16px] min-h-[300px]' id={props.id}>
            <div id="TitleLabel" className='py-[48px] px-auto'>
                <Typography sx={{ fontFamily: 'inherit', textAlign: 'center' }} variant='h3'>
                    {props.title}
                </Typography>
            </div>

            <div className='flex justify-evenly py-[32px]'>
                <Grid container spacing={2}>
                    {
                        props.items.map((card) => {
                            return (
                                <Grid columns={12} key={card.title}>
                                    <Card>
                                        {card.icon && <CardMedia component='img' src={card.icon} />}
                                        <CardContent sx={{lineHeight: "1.5"}}>{card.content}</CardContent>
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
