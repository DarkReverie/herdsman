import { Application, Container, Ticker } from "pixi.js";

import { EVENTS } from "../../../assets/configs/signals";
import { ResizerService } from "../services/ResizerService";
import { AssetService } from "../services/AssetService";
import { SceneManager } from "../managers/SceneManager";
import { SoundManager } from "../managers/SoundManager";
import { signal } from "../services/SignalService";
import { CameraService } from "../services/CameraService";
import { tweenGroup } from "../utils/tweenGroupUtility";

export class Game {
  private static instance: Game;

  public app: Application;
  public resizer: ResizerService;
  public sceneManager!: SceneManager;

  public cameraContainer!: Container;
  public cameraService!: CameraService;

  private constructor() {
    this.app = new Application();
    globalThis.__PIXI_APP__ = this.app;

    this.resizer = new ResizerService(this);
  }

  static getInstance(): Game {
    if (!this.instance) this.instance = new Game();
    return this.instance;
  }

  async init() {
    await AssetService.init();
    await SoundManager.init();

    console.log("Assets loaded");

    await this.app.init({
      resizeTo: window,
      backgroundColor: 0x2e2956,
    });
    document.body.appendChild(this.app.canvas);

    this.cameraContainer = new Container();
    this.app.stage.addChild(this.cameraContainer);

    this.sceneManager = SceneManager.getInstance();
    this.sceneManager.init(this.cameraContainer, this.app.renderer, this.resizer);

    window.addEventListener("resize", () => this.resizer.resize());

    this.cameraService = CameraService.getInstance();
    this.cameraService.init(this, this.cameraContainer);
    this.cameraService.play();
    signal.dispatch(EVENTS.LOAD_SCENE, { type: "MENU", payload: 0 });

    Ticker.shared.add((ticker) => {
      tweenGroup.update(performance.now());
      this.cameraService.update(ticker.deltaMS);
      signal.dispatch(EVENTS.APP_UPDATE, ticker.deltaMS);
    });
  }
}
