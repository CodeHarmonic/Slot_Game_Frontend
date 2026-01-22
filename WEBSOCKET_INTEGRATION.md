# WebSocket Integration Guide

## Frontend (PixiJS) - WebSocket Integration Complete ✅

### What Was Implemented:

#### 1. **SocketService** ([src/services/SocketService.ts](src/services/SocketService.ts))
- Manages WebSocket connection to backend
- Handles connection events (connect, disconnect, errors)
- Emits spin requests to server
- Receives spin results and forwards to EventBus
- Comprehensive console logging with `[SOCKET]` prefix

#### 2. **Updated GameController** ([src/controller/GameController.ts](src/controller/GameController.ts))
- Integrated SocketService into constructor
- Sends spin requests via WebSocket instead of mock data
- Listens for `RESULT_RECEIVED` event from SocketService
- Applies real backend results to the game model
- Handles state transitions: IDLE → SPINNING → RESULT → IDLE

#### 3. **Updated SpinTimeline** ([src/core/timelines/SpinTimeline.ts](src/core/timelines/SpinTimeline.ts))
- Simplified to only handle animation (no state transitions)
- Spins continuously until result arrives from backend
- Can be stopped with `stopWithResult()` method

#### 4. **Updated main.ts** ([src/main.ts](src/main.ts))
- Initializes SocketService with backend URL
- Connects to `http://localhost:3001` on startup
- Passes SocketService to GameController

---

## Backend Server Details

**Connection:**
- **URL:** `http://localhost:3001`
- **Protocol:** Socket.IO (WebSocket)
- **CORS:** Enabled for `http://localhost:8080`

**Events:**

### Client → Server:
```typescript
Event: "spin"
Payload: { bet: number }
Description: Request a spin with bet amount
```

### Server → Client:
```typescript
Event: "spinResult"
Payload: {
  reelStops: number[],      // Array of 5 symbol IDs (0-9)
  winAmount: number,        // Total win amount
  winLines?: any[]          // Optional win line details
}
Description: Server returns spin result after 2-3 seconds
```

### Server → Client (Error):
```typescript
Event: "error"
Payload: {
  message: string,
  code: string
}
```

---

## Complete Flow

### **1. User Clicks Spin Button:**
```
[VIEW] SpinButton - User clicked spin button
[MAIN] Scene callback - Forwarding spin click to GameController
```

### **2. Controller Validates & Sends Request:**
```
[CONTROLLER] GameController.spin() - Received spin request at state: IDLE
[MODEL] GameStateModel.canSpin() - Validation check: true
[MODEL] GameStateModel.deductBet() - Deducted 10 from balance: 1000 → 990
[MODEL] GameStateModel.setState() - Updating state from IDLE to SPINNING
[CONTROLLER] GameController.spin() - Requesting spin from backend via socket
[SOCKET] Sending spin request to server with bet: 10
```

### **3. State Machine Transitions:**
```
[CONTROLLER] GameController.spin() - Triggering state machine transition
[STATE] GameStateMachine.spin() - Validating state transition: current state is IDLE
[STATE] GameStateMachine.spin() - Transitioning from IDLE to SPINNING
[STATE] GameStateMachine.spin() - Emitting SPIN_STARTED event
[EVENT] EventBus.emit() - Emitting SPIN_STARTED to 2 listener(s)
```

### **4. Animation Starts:**
```
[MAIN] Event listener - Received SPIN_STARTED event, creating and playing SpinTimeline
[TIMELINE] TimelineManager.play() - Starting new timeline
[TIMELINE] SpinTimeline.start() - Starting spin timeline
[VIEW] Scene.startSpin() - Triggering reel animation start
[ANIMATION] ReelView.startSpin() - Starting reel spinning animation
```

### **5. Backend Processes (2-3 seconds):**
```
(Backend calculates result...)
```

### **6. Result Arrives:**
```
[SOCKET] Received spinResult from server: { reelStops: [1,2,3,4,5], winAmount: 20 }
[EVENT] EventBus.emit() - Emitting RESULT_RECEIVED to 1 listener(s)
[CONTROLLER] GameController - Received RESULT_RECEIVED event from socket with data: {...}
[CONTROLLER] GameController.applyResult() - Applying result to model: {...}
```

### **7. State Transitions to RESULT:**
```
[STATE] GameStateMachine.applyResult() - Transitioning from SPINNING to RESULT
[VIEW] Scene.stopSpin() - Stopping reel animation
[ANIMATION] ReelView.stopSpin() - Stopping reel spinning animation
```

### **8. Reset to IDLE (after 1 second):**
```
[CONTROLLER] GameController - Resetting to IDLE state
[STATE] GameStateMachine.reset() - Transitioning from RESULT to IDLE
```

---

## Testing Instructions

### **1. Start Backend Server:**
```bash
cd backend
npm install
npm run dev
```
Expected output: `[SERVER] Listening on port 3001`

### **2. Start Frontend:**
```bash
cd slot-archiv1
npm run dev
```
Expected output: Server running on `http://localhost:8080`

### **3. Open Browser:**
- Navigate to `http://localhost:8080`
- Open browser console (F12)
- Click the SPIN button

### **4. Verify Console Logs:**
You should see the complete flow from both:
- **Frontend logs:** `[VIEW]`, `[CONTROLLER]`, `[MODEL]`, `[STATE]`, `[EVENT]`, `[SOCKET]`, `[TIMELINE]`, `[ANIMATION]`
- **Backend logs:** `[SERVER]` (in backend terminal)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                              │
│  (PixiJS + TypeScript + MVC + Socket.IO Client)             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐         ┌──────────────┐                      │
│  │   VIEW   │────────▶│  CONTROLLER  │                      │
│  │ (PixiJS) │         │    (MVC)     │                      │
│  └──────────┘         └──────┬───────┘                      │
│       │                      │                               │
│       │                      ▼                               │
│       │              ┌───────────────┐                       │
│       │              │     MODEL     │                       │
│       │              │  (Game Data)  │                       │
│       │              └───────────────┘                       │
│       │                      │                               │
│       │                      ▼                               │
│       │              ┌───────────────┐                       │
│       │              │     STATE     │                       │
│       │              │   MACHINE     │                       │
│       │              └──────┬────────┘                       │
│       │                     │                                │
│       │                     ▼                                │
│       │              ┌──────────────┐                        │
│       └─────────────▶│   EVENTS     │                        │
│                      │   (EventBus) │                        │
│                      └──────┬───────┘                        │
│                             │                                │
│                             ▼                                │
│                      ┌──────────────┐                        │
│                      │   TIMELINE   │                        │
│                      │   MANAGER    │                        │
│                      └──────┬───────┘                        │
│                             │                                │
│                             ▼                                │
│                      ┌──────────────┐                        │
│                      │  ANIMATION   │                        │
│                      │  (ReelView)  │                        │
│                      └──────────────┘                        │
│                             │                                │
│                             │                                │
│                      ┌──────▼───────┐                        │
│                      │ SocketService│                        │
│                      │  (WebSocket) │                        │
│                      └──────┬───────┘                        │
└─────────────────────────────┼───────────────────────────────┘
                              │
                              │ Socket.IO
                              │ (WebSocket)
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                        BACKEND                               │
│           (Node.js + Express + Socket.IO)                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐      ┌─────────────┐                      │
│  │   Socket.IO  │─────▶│ GameEngine  │                      │
│  │   Handlers   │      │    (RNG)    │                      │
│  └──────────────┘      └─────────────┘                      │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Key Files Modified

1. ✅ **src/services/SocketService.ts** - Created
2. ✅ **src/controller/GameController.ts** - Updated to use SocketService
3. ✅ **src/core/timelines/SpinTimeline.ts** - Simplified (animation only)
4. ✅ **src/main.ts** - Initialize and connect SocketService
5. ✅ **package.json** - Added `socket.io-client` dependency

---

## Next Steps

Once backend is running, you can:
1. Test the complete flow end-to-end
2. Verify balance updates correctly
3. Check win amounts match backend calculations
4. Test multiple spins in sequence
5. Test connection errors and reconnection

---

## Troubleshooting

### Frontend can't connect to backend:
- Check backend is running on port 3001
- Check CORS is enabled for `http://localhost:8080`
- Check browser console for connection errors

### No response from backend:
- Check backend console for errors
- Verify spin event is being sent (check frontend logs)
- Verify backend is emitting `spinResult` event

### Balance not updating:
- Check `GameStateModel.applyResult()` is being called
- Verify result payload has `winAmount` property
- Check model balance logs

---

## Architecture Benefits

✅ **MVC Pattern Maintained** - SocketService in Service layer
✅ **Event-Driven** - Uses EventBus for decoupled communication
✅ **Separation of Concerns** - Backend handles game logic, frontend handles presentation
✅ **Real-Time Communication** - WebSocket for instant updates
✅ **Testable** - Each component can be tested independently
✅ **Scalable** - Easy to add more socket events and features
