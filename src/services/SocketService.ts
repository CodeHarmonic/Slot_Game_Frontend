import { io, Socket } from "socket.io-client";
import { EventBus } from "../core/EventBus";
import { GameEvent } from "../core/types";
/**
 * SocketService
 * ----------------
 * Manages WebSocket connection to the backend game server.
 * Acts as a bridge between frontend events and backend communication.
 */

export class SocketService {
  private socket: Socket | null = null;
  private isConnected: boolean = false;

  constructor(
    private eventBus: EventBus,
    private serverUrl: string = "http://localhost:3001"
  ) {
    console.log(`[SOCKET] Initializing SocketService with server URL: ${serverUrl}`);
  }

  /**
   * Connect to the WebSocket server
   */
  connect(): void {
    console.log(`[SOCKET] Connecting to server: ${this.serverUrl}`);

    this.socket = io(this.serverUrl, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.setupListeners();
  }

  /**
   * Setup all socket event listeners
   */
  private setupListeners(): void {
    if (!this.socket) return;

    // Connection established
    this.socket.on("connect", () => {
      this.isConnected = true;
      console.log(`[SOCKET] Connected to server with ID: ${this.socket?.id}`);
    });

    // Connection error
    this.socket.on("connect_error", (error) => {
      console.error(`[SOCKET] Connection error:`, error.message);
      this.isConnected = false;
    });

    // Disconnection
    this.socket.on("disconnect", (reason) => {
      this.isConnected = false;
      console.log(`[SOCKET] Disconnected from server. Reason: ${reason}`);
    });

    // Spin result from server
    this.socket.on("spinResult", (data) => {
      console.log(`[SOCKET] Received spinResult from server:`, data);

      // Emit internal event that controller/timeline listens to
      this.eventBus.emit(GameEvent.RESULT_RECEIVED, data);
    });

    // Error from server
    this.socket.on("error", (error) => {
      console.error(`[SOCKET] Server error:`, error);
    });
  }

  /**
   * Send spin request to server
   * @param bet - Base bet amount
   * @param extraBet - Extra Bet mode enabled
   */
  requestSpin(bet: number, extraBet: boolean = false): void {
    if (!this.isConnected || !this.socket) {
      console.error(`[SOCKET] Cannot request spin - not connected to server`);
      return;
    }

    console.log(`[SOCKET] Sending spin request to server with bet: ${bet}, extraBet: ${extraBet}`);
    this.socket.emit("spin", { bet, extraBet });
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    if (this.socket) {
      console.log(`[SOCKET] Disconnecting from server`);
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  /**
   * Check connection status
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }
}
