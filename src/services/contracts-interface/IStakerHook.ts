export default interface IStakerHook {
    stakeTokens(amount: string): Promise<void>;
    claimReward(): Promise<void>;
    withdrawStake(amount?: string): Promise<void>;
}