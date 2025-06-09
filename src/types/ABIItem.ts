export type ABIItem =
{
        name?: string,
        inputs?: Array<{name: string, type: string}>,
        outputs?: Array<{name: string, type: string}>,
        stateMutability?: "view" | "payable" | "nonpayable" | string,
        type: "function" | "event" | "constructor" | string
}