/** Manages world data state and dispatches incoming WorldUpdate messages. */
export class WorldManager {
    constructor() {
        this._onVaultUpdate = new Set();
        this._onVaultCleared = new Set();
    }
    get vault() {
        return this._vault;
    }
    /** Register a Vault update listener. Returns an unsubscribe function. */
    onVaultUpdate(fn) {
        this._onVaultUpdate.add(fn);
        return () => { this._onVaultUpdate.delete(fn); };
    }
    /** Register a listener for the server clearing held Vault data, for example on a move into a space without it. Returns an unsubscribe function. */
    onVaultCleared(fn) {
        this._onVaultCleared.add(fn);
        return () => { this._onVaultCleared.delete(fn); };
    }
    /** Process a decoded WorldUpdate from the server. */
    applyUpdate(update) {
        if (update.vaultData) {
            this._vault = update.vaultData;
            for (const fn of this._onVaultUpdate)
                fn(update.vaultData);
            return;
        }
    }
    /** Drop the world data whose world type is `name`, as the server's WorldCleared message asks, notifying its cleared listeners when a value was held. Unknown names are ignored. */
    clearWorld(name) {
        switch (name) {
            case "Vault":
                if (this._vault === undefined)
                    return;
                this._vault = undefined;
                for (const fn of this._onVaultCleared)
                    fn();
                return;
        }
    }
}
