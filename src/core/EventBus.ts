import { GameEvent } from "./types";

type EventListener = (payload?:any) => void;

export class EventBus{
    private listeners = new Map<GameEvent, EventListener[]>();

    on(event: GameEvent, listener: EventListener){
        const list = this.listeners.get(event) || [];
        list.push(listener);
        this.listeners.set(event,list);
    }

    emit(event:GameEvent, payload?: any){
        const list = this.listeners.get(event) || [];
        console.log(`[EVENT] EventBus.emit() - Emitting ${event} to ${list.length} listener(s)`);
        list.forEach(l => l(payload));
    }
}