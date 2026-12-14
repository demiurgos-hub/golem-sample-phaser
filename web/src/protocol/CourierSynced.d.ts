import type { CourierState, CourierDelta } from "./entities_pb.js";
/** Client-side synced state for a Courier entity. */
export declare class SyncedCourier {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _revision;
    private _self;
    private _facing;
    private _walking;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get revision(): number;
    get self(): boolean;
    get facing(): number;
    get walking(): boolean;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: CourierState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: CourierDelta): void;
}
