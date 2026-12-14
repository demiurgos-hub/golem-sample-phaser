export declare class CourierState {
    entityId: number;
    posX: number;
    posY: number;
    revision: number;
    self: boolean;
    facing: number;
    walking: boolean;
    static encode(m: CourierState): Uint8Array;
    static decode(b: Uint8Array): CourierState;
}
export declare class CourierDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    revision: number;
    self?: boolean;
    facing?: number;
    walking?: boolean;
    static encode(m: CourierDelta): Uint8Array;
    static decode(b: Uint8Array): CourierDelta;
}
export declare class CrateState {
    entityId: number;
    posX: number;
    posY: number;
    revision: number;
    angle: number;
    vx: number;
    vy: number;
    width: number;
    height: number;
    static encode(m: CrateState): Uint8Array;
    static decode(b: Uint8Array): CrateState;
}
export declare class CrateDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    revision: number;
    angle?: number;
    vx?: number;
    vy?: number;
    static encode(m: CrateDelta): Uint8Array;
    static decode(b: Uint8Array): CrateDelta;
}
export declare class ParcelCartState {
    entityId: number;
    posX: number;
    posY: number;
    revision: number;
    progress: number;
    static encode(m: ParcelCartState): Uint8Array;
    static decode(b: Uint8Array): ParcelCartState;
}
export declare class ParcelCartDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    revision: number;
    progress?: number;
    static encode(m: ParcelCartDelta): Uint8Array;
    static decode(b: Uint8Array): ParcelCartDelta;
}
export declare class SluiceState {
    entityId: number;
    posX: number;
    posY: number;
    revision: number;
    aperture: number;
    motion: number;
    cycle: number;
    static encode(m: SluiceState): Uint8Array;
    static decode(b: Uint8Array): SluiceState;
}
export declare class SluiceDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    revision: number;
    aperture?: number;
    motion?: number;
    cycle?: number;
    static encode(m: SluiceDelta): Uint8Array;
    static decode(b: Uint8Array): SluiceDelta;
}
export declare class SorterState {
    entityId: number;
    posX: number;
    posY: number;
    revision: number;
    blue: boolean;
    static encode(m: SorterState): Uint8Array;
    static decode(b: Uint8Array): SorterState;
}
export declare class SorterDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    revision: number;
    static encode(m: SorterDelta): Uint8Array;
    static decode(b: Uint8Array): SorterDelta;
}
export declare class EntityRemoved {
    entityId: number;
    revision: number;
    static encode(m: EntityRemoved): Uint8Array;
    static decode(b: Uint8Array): EntityRemoved;
}
export declare class EntityUpdate {
    courierState?: CourierState;
    courierDelta?: CourierDelta;
    crateState?: CrateState;
    crateDelta?: CrateDelta;
    parcelCartState?: ParcelCartState;
    parcelCartDelta?: ParcelCartDelta;
    sluiceState?: SluiceState;
    sluiceDelta?: SluiceDelta;
    sorterState?: SorterState;
    sorterDelta?: SorterDelta;
    entityRemoved?: EntityRemoved;
    static decode(b: Uint8Array): EntityUpdate;
}
export declare class MoveCommand {
    entityId: number;
    dx: number;
    dy: number;
    static encode(m: MoveCommand): Uint8Array;
}
export declare class OperateWheelCommand {
    entityId: number;
    station: string;
    static encode(m: OperateWheelCommand): Uint8Array;
}
export declare class ClientMessage {
    move?: MoveCommand;
    operateWheel?: OperateWheelCommand;
    static encode(m: ClientMessage): Uint8Array;
}
export declare class ClientPacket {
    static encode(frames: Uint8Array[]): Uint8Array;
}
