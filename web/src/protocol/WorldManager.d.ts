import type { WorldUpdate, VaultData } from "./world_pb.js";
/** Manages world data state and dispatches incoming WorldUpdate messages. */
export declare class WorldManager {
    private _vault?;
    private _onVaultUpdate;
    private _onVaultCleared;
    get vault(): VaultData | undefined;
    /** Register a Vault update listener. Returns an unsubscribe function. */
    onVaultUpdate(fn: (data: VaultData) => void): () => void;
    /** Register a listener for the server clearing held Vault data, for example on a move into a space without it. Returns an unsubscribe function. */
    onVaultCleared(fn: () => void): () => void;
    /** Process a decoded WorldUpdate from the server. */
    applyUpdate(update: WorldUpdate): void;
    /** Drop the world data whose world type is `name`, as the server's WorldCleared message asks, notifying its cleared listeners when a value was held. Unknown names are ignored. */
    clearWorld(name: string): void;
}
