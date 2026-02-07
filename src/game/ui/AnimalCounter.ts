import { Container, Text } from "pixi.js";
import {signal} from "../../core/services/SignalService";
import { EVENTS } from "../../../assets/configs/signals";
import { TextStyles } from "../../../assets/configs/styles";

export class AnimalCounter extends Container {
    private deployed = 0;
    private text!: Text;
    private titleLabel!: Text;

    constructor() {
        super();
        this.createUI();
        signal.on(EVENTS.ANIMAL_DEPLOYED, this.handleAnimalDeployed);
    }

    private createUI() {
        this.createTitle();
        this.createCounterText();
        this.updateDisplay();
    }

    private createTitle() {
        this.titleLabel = new Text({
            text: "Collected:",
            style: TextStyles.buttonText,
        });
        this.titleLabel.anchor.set(0.5);
        this.addChild(this.titleLabel);
    }

    private createCounterText() {
        this.text = new Text({
            text: "",
            style: TextStyles.buttonText,
        });
        this.text.anchor.set(0.5);
        this.text.y = this.titleLabel.height;
        this.addChild(this.text);
    }

    private handleAnimalDeployed = (count: number = 1) => {
        this.deployed += count;
        this.updateDisplay();
    };


    private updateDisplay() {
        this.text.text = `${this.deployed}`;
    }

    override destroy(options?: any): void {
        signal.off(EVENTS.ANIMAL_DEPLOYED, this.handleAnimalDeployed);
        super.destroy(options);
    }
}
