export declare class DecisionEvent {
    cycle: number;
    result: string;
    static encode(m: DecisionEvent): Uint8Array;
    static decode(b: Uint8Array): DecisionEvent;
}
export declare class SplashEvent {
    entityId: number;
    cycle: number;
    static encode(m: SplashEvent): Uint8Array;
    static decode(b: Uint8Array): SplashEvent;
}
export declare class ServerEvent {
    decision?: DecisionEvent;
    splash?: SplashEvent;
    static decode(b: Uint8Array): ServerEvent;
}
