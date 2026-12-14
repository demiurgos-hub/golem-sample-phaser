/** Client-side synced state for a Courier entity. */
export class SyncedCourier {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._revision = 0;
        this._self = false;
        this._facing = 0;
        this._walking = false;
        this.entityId = entityId;
    }
    get posX() {
        return this._posX;
    }
    get posY() {
        return this._posY;
    }
    get revision() {
        return this._revision;
    }
    get self() {
        return this._self;
    }
    get facing() {
        return this._facing;
    }
    get walking() {
        return this._walking;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._revision = Number(s.revision);
        this._self = s.self;
        this._facing = s.facing;
        this._walking = s.walking;
    }
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d) {
        this._revision = Number(d.revision);
        if (d.posX !== undefined)
            this._posX = d.posX;
        if (d.posY !== undefined)
            this._posY = d.posY;
        if (d.self !== undefined)
            this._self = d.self;
        if (d.facing !== undefined)
            this._facing = d.facing;
        if (d.walking !== undefined)
            this._walking = d.walking;
    }
}
