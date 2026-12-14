/** Client-side synced state for a ParcelCart entity. */
export class SyncedParcelCart {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._revision = 0;
        this._progress = 0;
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
    get progress() {
        return this._progress;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._revision = Number(s.revision);
        this._progress = s.progress;
    }
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d) {
        this._revision = Number(d.revision);
        if (d.posX !== undefined)
            this._posX = d.posX;
        if (d.posY !== undefined)
            this._posY = d.posY;
        if (d.progress !== undefined)
            this._progress = d.progress;
    }
}
