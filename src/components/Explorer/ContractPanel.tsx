"use client";
import Link from "next/link";
import { Alert, Card, CardContent, CardHeader, Divider, Typography } from "@mui/material";
import type { ContractSpec } from "@/config/contract-specs";
import { ReadCall, WriteCall } from "./CallControls";

export function ContractPanel({
    spec,
    address,
    deployed,
}: {
    spec: ContractSpec;
    address: `0x${string}` | undefined;
    deployed: boolean;
}) {
    if (!deployed || !address) {
        return (
            <Card sx={{ marginTop: 2 }}>
                <CardContent>
                    <Alert severity="warning">
                        <Typography sx={{ fontWeight: 600 }}>{spec.name} is not deployed on this network.</Typography>
                        <Typography variant="body2" sx={{ mt: 1 }}>
                            Deploy to a local Anvil node and export the addresses:
                            <br />
                            <code>forge script contracts/script/DeployAll.s.sol --rpc-url http://127.0.0.1:8545 --broadcast</code>
                            <br />
                            <code>npm run deploy:addresses</code>
                        </Typography>
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    const reads = spec.functions.filter((fn) => fn.read);
    const writes = spec.functions.filter((fn) => !fn.read);

    return (
        <Card sx={{ marginTop: 2 }}>
            <CardHeader
                title={`${spec.name} — ${address}`}
                subheader={spec.category}
                titleTypographyProps={{ fontSize: 18, fontFamily: "inherit" }}
                action={
                    <Link href={spec.docs} target="_blank" rel="noreferrer">
                        <Typography variant="body2" color="primary">
                            Docs
                        </Typography>
                    </Link>
                }
            />
            <CardContent>
                <Typography variant="body2" sx={{ mb: 2 }}>
                    {spec.description}
                </Typography>

                <Divider sx={{ mb: 1 }} />
                <Typography variant="h6" sx={{ mb: 1 }}>
                    Read
                </Typography>
                {reads.map((fn) => (
                    <ReadCall key={fn.name} spec={spec} fn={fn} address={address} />
                ))}

                <Divider sx={{ my: 2 }} />
                <Typography variant="h6" sx={{ mb: 1 }}>
                    Write
                </Typography>
                {writes.map((fn) => (
                    <WriteCall key={fn.name} spec={spec} fn={fn} address={address} />
                ))}
            </CardContent>
        </Card>
    );
}