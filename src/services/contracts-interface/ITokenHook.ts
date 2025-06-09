export default interface ITokenHook {
    faucet(): Promise<void>,
    balance(address?: string): Promise<string>
}