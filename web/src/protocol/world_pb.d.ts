export declare class VaultData {
    margin: number;
    radius: number;
    tileData: Uint8Array;
    static encode(m: VaultData): Uint8Array;
    static decode(b: Uint8Array): VaultData;
}
export declare class WorldUpdate {
    vaultData?: VaultData;
    static decode(b: Uint8Array): WorldUpdate;
}
