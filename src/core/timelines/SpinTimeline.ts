import { Timeline } from "../TimelineManager";
import { Scene } from "../../view/Scene";

export class SpinTimeline implements Timeline {
  private completed = false;
  private timeoutId?: number;

  constructor(
    private scene: Scene
  ) {}

  start() {
    console.log("[TIMELINE] SpinTimeline.start() - Starting spin timeline");

    // 1. Start reel animation
    console.log("[TIMELINE] SpinTimeline.start() - Calling scene.startSpin()");
    this.scene.startSpin();

    // 2. Keep spinning until result arrives
    // Timeline only manages animation, state transitions handled by controller
    console.log("[TIMELINE] SpinTimeline.start() - Animation will continue until stopSpin() is called");
  }

  isComplete(): boolean {
    return this.completed;
  }

  stop() {
    console.log("[TIMELINE] SpinTimeline.stop() - Stopping spin animation");
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }

    this.scene.stopSpin();
    this.completed = true;
  }

  /**
   * Called externally to stop the spin with result
   */
  stopWithResult(result: any) {
    console.log("[TIMELINE] SpinTimeline.stopWithResult() - Stopping with result:", result);
    this.scene.stopSpin(result);
    this.completed = true;
  }
}
