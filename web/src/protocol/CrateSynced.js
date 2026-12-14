/** Client-side synced state for a Crate entity. */
export class SyncedCrate {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._revision = 0;
        this._angle = 0;
        this._vx = 0;
        this._vy = 0;
        this._width = 0;
        this._height = 0;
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
    get angle() {
        return this._angle;
    }
    get vx() {
        return this._vx;
    }
    get vy() {
        return this._vy;
    }
    get width() {
        return this._width;
    }
    get height() {
        return this._height;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._revision = Number(s.revision);
        this._angle = s.angle;
        this._vx = s.vx;
        this._vy = s.vy;
        this._width = s.width;
        this._height = s.height;
    }
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d) {
        this._revision = Number(d.revision);
        if (d.posX !== undefined)
            this._posX = d.posX;
        if (d.posY !== undefined)
            this._posY = d.posY;
        if (d.angle !== undefined)
            this._angle = d.angle;
        if (d.vx !== undefined)
            this._vx = d.vx;
        if (d.vy !== undefined)
            this._vy = d.vy;
    }
}
