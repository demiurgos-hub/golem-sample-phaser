import { GameClient } from "golem-engine";
export type { EntityLifecycle } from "golem-engine";
import { EntityManager } from "./EntityManager.js";
import { WorldManager } from "./WorldManager.js";
import { EventManager } from "./EventManager.js";
export { buildMoveCommand } from "./EntityManager.js";
export { buildOperateWheelCommand } from "./EntityManager.js";
export { WorldManager } from "./WorldManager.js";
export { EventManager } from "./EventManager.js";
/** GameClient with the generated managers exposed as concrete types. */
export type Client = GameClient & {
    readonly entities: EntityManager;
    readonly world: WorldManager;
    readonly events: EventManager;
};
/** Build and send a Move command using the default reliable delivery mode. */
export declare function sendMove(client: GameClient, entityId: number, dx: number, dy: number): void;
/** Build and send a Move command using reliable ordered delivery. */
export declare function sendMoveOrdered(client: GameClient, entityId: number, dx: number, dy: number): void;
/** Build and send a OperateWheel command using the default reliable delivery mode. */
export declare function sendOperateWheel(client: GameClient, entityId: number, station: string): void;
/** Build and send a OperateWheel command using reliable ordered delivery. */
export declare function sendOperateWheelOrdered(client: GameClient, entityId: number, station: string): void;
/** Create a Client wired to the generated EntityManager and protobuf codec. */
export declare function createClient(): Client;
