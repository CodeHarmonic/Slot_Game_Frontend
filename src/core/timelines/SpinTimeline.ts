import { Timeline } from "../TimelineManager";

export class SpinTimeline implements Timeline {
    private finished = false;

    start(){
        console.log("Spin animation started");

        // Fake animation duration
        setTimeout(()=>{
            this.finished = true;
        }, 1000);
    }
    isComplete(): boolean {
        return this.finished;
    }

    stop(){
        console.log("Spin animation force stopped");
        this.finished = true;
    }
}