import { Container, Graphics, Text } from "pixi.js";
import { CANVAS_OBJECT_ANCHOR_X_Y } from "../../config/constants";
export class SpinButton extends Container {
    constructor(onClick : () => void){
        super();
        const bg = new Graphics()
            .beginFill(0xff3300)
            .drawRoundedRect(0,0,140,50,12)
            .endFill();
        
        const label = new Text("SPIN", {
            fill: 0x000000,
            fontSize: 18,
            fontWeight: "bold",
        });

        label.anchor.set(CANVAS_OBJECT_ANCHOR_X_Y);
        label.position.set(70,25);

        this.addChild(bg, label);

        this.eventMode = "static";
        this.cursor = "pointer";
        this.on("pointertap", () => {
            console.log("[VIEW] SpinButton - User clicked spin button");
            onClick();
        });
    }
}