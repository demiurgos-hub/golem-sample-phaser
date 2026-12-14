import type { SorterState, SorterDelta } from "./entities_pb.js";
/** Client-side synced state for a Sorter entity. */
export declare class SyncedSorter {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _revision;
    private _blue;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get revision(): number;
    get blue(): boolean;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: SorterState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: SorterDelta): void;
}
