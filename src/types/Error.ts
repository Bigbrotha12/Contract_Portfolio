export type TransactionError = {
    code: number;
    reason: string;
    stack?: unknown;
}