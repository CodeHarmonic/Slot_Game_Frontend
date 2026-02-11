# WebSocket Integration

How the frontend communicates with the backend game server via Socket.IO.

## Table of Contents

1. [Overview](#overview)
2. [Key Files](#key-files)
3. [Connection Setup](#connection-setup)
4. [Message Flow](#message-flow)
5. [Spin Request/Response Cycle](#spin-requestresponse-cycle)
6. [SpinResult Data Format](#spinresult-data-format)
7. [Error Handling & Reconnection](#error-handling--reconnection)
8. [EventBus Bridge Pattern](#eventbus-bridge-pattern)
9. [Debug Override (Development)](#debug-override-development)
10. [Adding New Server Messages](#adding-new-server-messages)
11. [Backend Contract](#backend-contract)
12. [Troubleshooting](#troubleshooting)

---

## Overview

The framework uses **Socket.IO** (WebSocket transport) for client-server communication. The `SocketService` is the only class that talks to the network — everything else communicates through the internal `EventBus`.

```
Browser                          Server
┌──────────────────┐             ┌──────────────────┐
│  GameController   │             │  Game Server      │
│       ↓           │             │                   │
│  SocketService    │◄──── WS ──►│  Socket.IO Server  │
│       ↓           │             │                   │
│  EventBus         │             └──────────────────┘
│       ↓           │
│  GameController   │
│  SpinTimeline     │
│  Scene            │
└──────────────────┘
```

---

## Key Files

| File | Role |
|------|------|
| `src/services/SocketService.ts` | WebSocket client — sends/receives messages |
| `src/core/EventBus.ts` | Internal pub/sub — decouples socket from game logic |
| `src/core/types.ts` | `GameEvent` enum — all internal event names |
| `src/model/SpinResultModel.ts` | `SpinResult` interface — server response shape |
| `src/controller/GameController.ts` | Initiates spins, handles results via EventBus |
| `src/main.ts` | Creates and connects SocketService |

---

## Connection Setup

### In main.ts

```typescript
const socketService = new SocketService(eventBus, "http://localhost:3001");
socketService.connect();
```

### Socket.IO Configuration

```typescript
this.socket = io(this.serverUrl, {
  transports: ["websocket"],     // Skip HTTP long-polling, use WebSocket directly
  reconnection: true,            // Auto-reconnect on disconnect
  reconnectionDelay: 1000,       // Wait 1s between retries
  reconnectionAttempts: 5,       // Give up after 5 failed retries
});
```

The `transports: ["websocket"]` setting skips the default HTTP long-polling upgrade, connecting via WebSocket immediately for lower latency.

---

## Message Flow

### Outgoing (Client → Server)

| Event Name | Payload | When Sent |
|------------|---------|-----------|
| `"spin"` | `{ bet: number, extraBet: boolean }` | User clicks Spin button |

### Incoming (Server → Client)

| Event Name | Payload | When Received |
|------------|---------|---------------|
| `"spinResult"` | `SpinResult` object | Server completes RNG + win evaluation |
| `"error"` | Error object | Server-side error |

### Connection Events (Socket.IO built-in)

| Event | Meaning |
|-------|---------|
| `"connect"` | Successfully connected to server |
| `"connect_error"` | Connection failed (server down, network issue) |
| `"disconnect"` | Lost connection (with reason string) |

---

## Spin Request/Response Cycle

```
1. User clicks Spin
          ↓
2. GameController.spin()
   - Validates state (must be IDLE)
   - Checks balance >= effective bet
   - Deducts bet from balance
   - Calls socketService.requestSpin(bet, extraBet)
   - Transitions state: IDLE → SPINNING
          ↓
3. SocketService sends "spin" event to server
          ↓
4. Server processes: RNG → reel stops → win evaluation
          ↓
5. Server sends "spinResult" back
          ↓
6. SocketService receives "spinResult"
   - (Optional) Applies debug override if forced result is set
   - Emits GameEvent.RESULT_RECEIVED on EventBus
          ↓
7. GameController handles RESULT_RECEIVED
   - Transitions state: SPINNING → RESULT
   - Updates models (GameStateModel, SpinResultModel, PlayerModel)
   - Tells TimelineManager to stop current timeline (triggers reel stop)
          ↓
8. Reels animate to final position
          ↓
9. onReelsStopped callback fires
   - Win evaluation (server wins or client-side fallback)
   - Win presentation (highlight, cycle lines)
   - gameController.reset() → state back to IDLE
```

---

## SpinResult Data Format

The server response must match this interface:

```typescript
interface SpinResult {
  reelStops: string[][];   // 2D grid: reelStops[reelIndex][rowIndex] = symbolId
  winLines: WinLine[];     // Winning line details
  totalWin: number;        // Total win amount (after multiplier)
  multiplier: number;      // Multiplier value applied (1 if none)
}

interface WinLine {
  lineId: number;          // Index into payLines array
  symbol: string;          // Winning symbol ID
  count: number;           // Number of matching symbols
  winAmount: number;       // Win for this line (before multiplier)
}
```

### Example Response

```json
{
  "reelStops": [
    ["card_k", "gem_red", "card_q"],
    ["gem_blue", "gem_red", "card_j"],
    ["card_q", "gem_red", "gem_green"],
    ["mult_5x", "mult_2x", "mult_1x"]
  ],
  "winLines": [
    {
      "lineId": 0,
      "symbol": "gem_red",
      "count": 3,
      "winAmount": 150
    }
  ],
  "totalWin": 750,
  "multiplier": 5
}
```

### Grid Layout

`reelStops[reelIndex][rowIndex]`:
- `reelStops[0]` = leftmost reel
- `reelStops[0][0]` = top row of leftmost reel
- `reelStops[0][1]` = middle row
- `reelStops[0][2]` = bottom row
- `reelStops[3]` = multiplier reel (if present)

---

## Error Handling & Reconnection

### Connection Errors

```typescript
this.socket.on("connect_error", (error) => {
  console.error(`[SOCKET] Connection error:`, error.message);
  this.isConnected = false;
});
```

The game does not crash on connection failure. Spins are blocked by the `isConnected` check:

```typescript
requestSpin(bet: number, extraBet: boolean = false): void {
  if (!this.isConnected || !this.socket) {
    console.error(`[SOCKET] Cannot request spin - not connected to server`);
    return;  // Silently fails — user can retry
  }
  this.socket.emit("spin", { bet, extraBet });
}
```

### Auto-Reconnection

Socket.IO handles reconnection automatically with the configured settings (5 attempts, 1s delay). When reconnected, the `"connect"` handler fires and `isConnected` flips back to `true`.

### Disconnect Reasons

Common `reason` values from Socket.IO:
- `"io server disconnect"` — server called `socket.disconnect()`
- `"transport close"` — network connection lost
- `"ping timeout"` — server didn't respond to heartbeat

---

## EventBus Bridge Pattern

The `SocketService` acts as a **bridge** between the network layer and the internal event system. No other class touches Socket.IO directly.

```typescript
// SocketService receives from server, emits to EventBus
this.socket.on("spinResult", (data) => {
  this.eventBus.emit(GameEvent.RESULT_RECEIVED, data);
});

// GameController listens on EventBus, never on socket
eventBus.on(GameEvent.RESULT_RECEIVED, (data) => {
  // Process result...
});
```

### Why This Pattern

- **Decoupling:** GameController doesn't know about WebSockets. Could swap to REST, mock, or offline mode without changing controller code.
- **Testability:** In tests, emit `GameEvent.RESULT_RECEIVED` directly on EventBus — no server needed.
- **Single responsibility:** SocketService handles network. EventBus handles routing. Controller handles logic.

### Internal Events

```typescript
enum GameEvent {
  SPIN_STARTED = "SPIN_STARTED",       // State machine → SPINNING
  RESULT_RECEIVED = "RESULT_RECEIVED", // SocketService → result from server
  RETURN_TO_IDLE = "RETURN_TO_IDLE",   // Reset complete → IDLE
  STATE_CHANGED = "STATE_CHANGED",     // Any state transition
}
```

---

## Debug Override (Development)

In development mode, the `DebugHelper` can intercept server responses and replace `reelStops` with a forced grid.

```typescript
// In SocketService.setupListeners():
this.socket.on("spinResult", (data) => {
  const forced = this.debugHelper?.consumeResult();
  if (forced) {
    data = { ...data, reelStops: forced, winLines: [], totalWin: 0, multiplier: 1 };
  }
  this.eventBus.emit(GameEvent.RESULT_RECEIVED, data);
});
```

The override is **one-shot** — consumed after a single spin. See [ADDING-FEATURES.md](ADDING-FEATURES.md#debug-tools-development-only) for debug API usage.

---

## Adding New Server Messages

### Step 1: Add Event Type

```typescript
// src/core/types.ts
export enum GameEvent {
  // ... existing events
  JACKPOT_WON = "JACKPOT_WON",
}
```

### Step 2: Listen in SocketService

```typescript
// In setupListeners():
this.socket.on("jackpotWon", (data) => {
  console.log(`[SOCKET] Received jackpotWon:`, data);
  this.eventBus.emit(GameEvent.JACKPOT_WON, data);
});
```

### Step 3: Handle in Controller or Feature

```typescript
// In your feature or controller:
eventBus.on(GameEvent.JACKPOT_WON, (data) => {
  // Show jackpot animation, update balance, etc.
});
```

### Step 4: Add Outgoing Message (if needed)

```typescript
// Add a method to SocketService:
requestJackpotClaim(tier: string): void {
  if (!this.isConnected || !this.socket) return;
  this.socket.emit("claimJackpot", { tier });
}
```

---

## Backend Contract

The backend server must implement these Socket.IO events:

### Required

| Direction | Event | Payload |
|-----------|-------|---------|
| Client → Server | `"spin"` | `{ bet: number, extraBet: boolean }` |
| Server → Client | `"spinResult"` | `SpinResult` (see format above) |

### Optional

| Direction | Event | Payload |
|-----------|-------|---------|
| Server → Client | `"error"` | `{ message: string, code?: string }` |

### Minimal Backend Example (Node.js)

```javascript
const { Server } = require("socket.io");

const io = new Server(3001, {
  cors: { origin: "*" },
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("spin", (data) => {
    const { bet, extraBet } = data;

    // Generate random reel stops
    const reelStops = generateReelStops(extraBet);

    // Evaluate wins
    const { winLines, totalWin, multiplier } = evaluateWins(reelStops, bet);

    socket.emit("spinResult", {
      reelStops,
      winLines,
      totalWin,
      multiplier,
    });
  });
});
```

---

## Troubleshooting

### Spin Button Does Nothing

**Cause:** Not connected to the server.

**Fix:** Check browser console for `[SOCKET] Connection error` messages. Verify the server is running on the correct port (`http://localhost:3001`).

### "Cannot request spin - not connected"

**Cause:** Server is down or URL is wrong.

**Fix:** Start the backend server. Check `serverUrl` in `main.ts` matches the server's port.

### Reels Spin Forever (Never Stop)

**Cause:** Server never sent `"spinResult"`, or the event name doesn't match.

**Fix:** Check backend sends `socket.emit("spinResult", data)` (exact event name). Check browser Network tab → WS tab for messages.

### Result Received but Reels Don't Show Correct Symbols

**Cause:** `reelStops` grid format is wrong (e.g., rows and columns swapped).

**Fix:** Verify `reelStops[reelIndex][rowIndex]` — first dimension is reels (left to right), second is rows (top to bottom).

### Win Not Calculated

**Cause:** Server sent empty `winLines` and `totalWin: 0`, and client-side fallback didn't find wins.

**Fix:** Check if `WinEvaluator` runs as fallback (it does when `winLines` is empty but `reelStops` has data). Verify payline definitions match between client and server.

### Socket Reconnects Constantly

**Cause:** Server is rejecting connections (CORS, auth, version mismatch).

**Fix:** Ensure server has `cors: { origin: "*" }` (or your specific origin). Check Socket.IO versions match between client and server (both should be v4.x).
