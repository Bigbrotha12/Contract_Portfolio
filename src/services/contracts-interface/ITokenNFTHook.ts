export default interface ITokenNFTHook {
    mint(message: string): Promise<void>;
    transfer(tokenId: string, recipient: string): Promise<void>;
    checkOwner(tokenId: string): Promise<string>;
}