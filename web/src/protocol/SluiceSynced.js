/** Client-side synced state for a Sluice entity. */
export class SyncedSluice {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._revision = 0;
        this._aperture = 0;
        this._motion = 0;
        this._cycle = 0;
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
    get aperture() {
        return this._aperture;
    }
    get motion() {
        return this._motion;
    }
    get cycle() {
        return this._cycle;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._revision = Number(s.revision);
        this._aperture = s.aperture;
        this._motion = s.motion;
        this._cycle = s.cycle;
    }
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d) {
        this._revision = Number(d.revision);
        if (d.posX !== undefined)
            this._posX = d.posX;
        if (d.posY !== undefined)
            this._posY = d.posY;
        if (d.aperture !== undefined)
            this._aperture = d.aperture;
        if (d.motion !== undefined)
            this._motion = d.motion;
        if (d.cycle !== undefined)
            this._cycle = d.cycle;
    }
}
