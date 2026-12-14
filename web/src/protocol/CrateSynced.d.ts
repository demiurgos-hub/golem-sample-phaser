import type { CrateState, CrateDelta } from "./entities_pb.js";
/** Client-side synced state for a Crate entity. */
export declare class SyncedCrate {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _revision;
    private _angle;
    private _vx;
    private _vy;
    private _width;
    private _height;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get revision(): number;
    get angle(): number;
    get vx(): number;
    get vy(): number;
    get width(): number;
    get height(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: CrateState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: CrateDelta): void;
}
