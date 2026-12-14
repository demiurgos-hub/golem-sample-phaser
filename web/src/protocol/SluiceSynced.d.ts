import type { SluiceState, SluiceDelta } from "./entities_pb.js";
/** Client-side synced state for a Sluice entity. */
export declare class SyncedSluice {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _revision;
    private _aperture;
    private _motion;
    private _cycle;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get revision(): number;
    get aperture(): number;
    get motion(): number;
    get cycle(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: SluiceState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: SluiceDelta): void;
}
