export interface Timeline {
    start(): void;
    stop?(result?: any): void;
    isComplete(): boolean;
}

export class TimelineManager {
    private activeTimeline: Timeline | null = null;


    /***
     * Start a new timeline.
     * Automatically stops the previous one if needed.
     */

    play(timeline: Timeline) {
        console.log(`[TIMELINE] TimelineManager.play() - Starting new timeline`);
        this.stopCurrent();
        this.activeTimeline = timeline;
        timeline.start();
    }

    /**
     * Called every frame ( or manually after animation)
     * 
     */
    update() {
        if (!this.activeTimeline) return;

        if (this.activeTimeline.isComplete()){
            this.activeTimeline= null;
        }
    }

    /**
     * Force stop the current timeline
     */
    stopCurrent(result?: any){
        if(this.activeTimeline && this.activeTimeline.stop){
            this.activeTimeline.stop(result);
        }
        this.activeTimeline = null;
    }

    /**
     * Utility check
     */
    isBusy(): boolean{
        return this.activeTimeline !== null;
    }
}