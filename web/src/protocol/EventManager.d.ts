import type { SyncedEntity } from "./EntityManager.js";
import type { EntityManagerLike, Unsubscribe } from "golem-engine";
import type { DecisionEvent, SplashEvent } from "./events_pb.js";
import { ServerEvent } from "./events_pb.js";
import { SyncedSluice } from "./SluiceSynced.js";
/** Manages server-to-client events and dispatches incoming ServerEvent messages. */
export declare class EventManager {
    private _entities;
    private _onDecision;
    private _onSplash;
    constructor(entities: EntityManagerLike);
    /** Register a handler for the session Decision event. Returns an unsubscribe function. */
    onDecision(fn: (e: DecisionEvent) => void): () => void;
    /**
     * Register a handler for the entity-targeted Splash event.
     * FOI-filtered: the target entity is guaranteed to have spawned when this fires.
     * Returns an unsubscribe function.
     */
    onSplash(fn: (entity: SyncedSluice, e: SplashEvent) => void): () => void;
    /** Subscribe to every entity-targeted event in schema order. */
    subscribeEntityEvents(dispatch: (entity: SyncedEntity, eventName: string, event: unknown) => void): Unsubscribe;
    /** Process a decoded ServerEvent from the server. */
    applyUpdate(update: ServerEvent): void;
    /** @internal — decode and dispatch a raw ServerEvent frame. */
    applyRaw(bytes: Uint8Array): void;
}
