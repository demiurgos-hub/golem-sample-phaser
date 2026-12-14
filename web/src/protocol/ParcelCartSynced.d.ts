import type { ParcelCartState, ParcelCartDelta } from "./entities_pb.js";
/** Client-side synced state for a ParcelCart entity. */
export declare class SyncedParcelCart {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _revision;
    private _progress;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get revision(): number;
    get progress(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: ParcelCartState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: ParcelCartDelta): void;
}
