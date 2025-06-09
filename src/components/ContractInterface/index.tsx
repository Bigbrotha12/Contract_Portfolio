import { Card, CardHeader } from "@mui/material";

export default function ContractInterface({ children })
{
    return (
        <div className='w-full'>
            <Card>
                <CardHeader title="Contract Interface" />
                {children}
            </Card>
        </div>
    )
}