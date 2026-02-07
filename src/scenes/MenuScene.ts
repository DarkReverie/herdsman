import { Sprite, Text, Container, Graphics } from "pixi.js";
import { BaseScene } from "../core/base/BaseScene";
import { view } from "../../assets/configs/stages";
import { AssetService } from "../core/services/AssetService";
import { signal } from "../core/services/SignalService";
import { EVENTS } from "../../assets/configs/signals";
import { TextStyles, UI } from "../../assets/configs/styles";
import { CameraService } from "../core/services/CameraService";

export class MenuScene extends BaseScene {
  private floorValue = 4;
  private liftCapacityValue = 2;
  constructor() {
    super();
    this.init();
  }

  public async init() {
    CameraService.getInstance().clear();
    const designW = view.screen.land.width;
    const designH = view.screen.land.height;

    await this.createBackground(designW, designH);
    this.createTitle(designW, designH);
    this.createStartButton(designW, designH);
    this.position.set(designW / 2, designH / 2);
    this.pivot.set(designW / 2, designH / 2);
  }

  private async createBackground(w: number, h: number) {
    const bgTexture = await AssetService.getTexture("main_menu");

    const bg = new Sprite(bgTexture);
    bg.anchor.set(0.5, 0.5);
    bg.scale.set(2);
    bg.position.set(w / 2, h / 2);

    this.addChild(bg);
  }

  private createTitle(w: number, h: number) {
    const title = new Text({
      text: "Collect animals and bring them to the deploy zone\n" +
          "Click Start to begin!",
      style: TextStyles.buttonText,
    });

    title.anchor.set(0.5);
    title.position.set(w / 2, h / 2 - 200);

    this.addChild(title);
  }

  private createStartButton(w: number, h: number) {
    const container = new Container();
    container.eventMode = "static";
    container.cursor = "pointer";

    const label = new Text({
      text: "Start",
      style: TextStyles.buttonText,
    });
    label.anchor.set(0.5);

    const bg = new Graphics()
      .roundRect(
        -(label.width + UI.buttonPadding) / 2,
        -(label.height + UI.buttonPadding) / 2,
        label.width + UI.buttonPadding,
        label.height + UI.buttonPadding,
        UI.cornerRadius,
      )
      .fill(UI.buttonColor);

    container.addChild(bg, label);

    container.position.set(w / 2, h / 2 + 500);

    container.on("pointerover", () => {
      bg.tint = UI.buttonHoverColor;
    });

    container.on("pointerout", () => {
      bg.tint = 0xffffff;
    });

    container.on("pointerup", () => {
      signal.dispatch(EVENTS.LOAD_SCENE, {
        type: "LEVEL",
        payload: {
          floors: this.floorValue,
          liftCapacity: this.liftCapacityValue,
        },
        ui: "LEVEL_UI",
      });
    });

    this.addChild(container);
  }

  public resize(stageConfig: any) {
    this.x = stageConfig.width / 2;
    this.y = stageConfig.height / 2;
  }
}
