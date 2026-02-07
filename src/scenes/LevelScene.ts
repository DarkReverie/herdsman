import {Sprite, FederatedPointerEvent, Rectangle} from "pixi.js";

import { BaseScene } from "../core/base/BaseScene";
import { view } from "../../assets/configs/stages";
import { AssetService } from "../core/services/AssetService";
import { signal } from "../core/services/SignalService";
import { EVENTS } from "../../assets/configs/signals";
import { SceneManager } from "../core/managers/SceneManager";
import { UILayer } from "../game/ui/UILayer";
import { Bounds } from "pixi.js";
import {Character} from "../game/entities/character/Character";
import {AnimalSpawner} from "../game/entities/animal/AnimalSpawner";
import {DeployZone} from "../game/entities/DeployZone";
const TOP_LEFT_POINT = { x: -4670.9, y: -856.43 };
const BOT_RIGHT_POINT = { x: 4814.69, y: 2591.65 };
type Point2 = { x: number; y: number };


export class LevelScene extends BaseScene {
  private isDestroyed = false;
  private knight!: Character;
  private UILayer!: UILayer;
  private _initialized = false;
    private spawner!: AnimalSpawner;
    private deployZone!: DeployZone;
    private bounds = this.makeBounds(TOP_LEFT_POINT, BOT_RIGHT_POINT);

    constructor() {
    super();
    this.init();
  }

  public async init() {
    const { width, height } = view.screen.land;

    await this.loadBackground();
    this.addDeployZone()
    this.addCharacter();
      this.addAnimalSpawner();
    this.addUILayer();

    this.position.set(width / 2, height / 2);
    this._initialized = true;
      this.eventMode = "static";
      this.on("pointerdown", this.onPointerDown);
    SceneManager.getInstance().forceResize();
    signal.dispatch(EVENTS.CAMERA_ZOOM, 2);
  }

  private async loadBackground() {
    const bg = new Sprite(await AssetService.getTexture("game_background"));
    bg.anchor.set(0.5, 0.5);
    bg.scale.set(3);
    this.addChild(bg);
  }

    addDeployZone() {
        this.deployZone = new DeployZone(new Rectangle(0, 0, 1000, 1000), { alpha: 0.5 });
        this.addChild(this.deployZone);
    }
    private addCharacter() {
        const character = this.knight = new Character();
        character.position.set(0, 0);
        this.addChild(character);
        character.scale.set(1.5);
        signal.dispatch(EVENTS.CAMERA_FOLLOW, { target: character, snap: true });
    }
    addAnimalSpawner() {
        this.spawner = new AnimalSpawner(this, this.bounds, {
            maxAlive: 4,
            minDistance: 400,
            scaleMin: 1.2,
            scaleMax: 1.7,
        });
        this.spawner.startAutoSpawn(4, 6)
    }
  private addUILayer() {
    const uiLayer = (this.UILayer = new UILayer());
    const offsetX = 100;
    const offsetY = 400;
    uiLayer.position.set(this.knight.x + offsetX, this.knight.y + offsetY);
    this.addChild(uiLayer);
    uiLayer.follow(this.knight, offsetX, offsetY);
  }

  public resize(stageConfig: any) {
    if (!this._initialized) return;

    const { width, height } = stageConfig;
    this.x = width / 2;
    this.y = height / 2;
  }
    private onPointerDown = (e: FederatedPointerEvent) => {
        const local = e.getLocalPosition(this);
        const target = this.clampPoint(local, this.bounds);

        this.knight.moveTo(target.x, target.y, 600);
    };

    makeBounds(a: Point2, b: Point2) {
        const minX = Math.min(a.x, b.x);
        const maxX = Math.max(a.x, b.x);
        const minY = Math.min(a.y, b.y);
        const maxY = Math.max(a.y, b.y);
        return { minX, maxX, minY, maxY };
    }

    clamp(v: number, min: number, max: number) {
        return Math.max(min, Math.min(max, v));
    }

    clampPoint(p: Point2, bounds: ReturnType<typeof this.makeBounds>) {
        return {
            x: this.clamp(p.x, bounds.minX, bounds.maxX),
            y: this.clamp(p.y, bounds.minY, bounds.maxY),
        };
    }
    public override update(delta: number) {
        super.update?.(delta);
        if (!this._initialized || this.isDestroyed) return;

        const pets = this.spawner?.getAlive?.() ?? [];
        if (!pets.length) return;

        const knightBounds = this.knight.getBounds(true);
        this.deployZone?.checkAndDeploy(this.knight);

        for (const a of pets) {
            if (a.parent === this.knight) continue;

            const ab = a.getBounds(true);
            if (this.boundsIntersect(knightBounds, ab)) {
                const attached = this.knight.tryAttachAnimal(a);

                if (attached) {
                    this.spawner.removeFromSpawner(a);
                }


                if (this.knight.getPetsCount?.() >= 5) break;
            }
        }
    }

    private boundsIntersect(a: Bounds, b: Bounds) {
        return (
            a.minX < b.maxX &&
            a.maxX > b.minX &&
            a.minY < b.maxY &&
            a.maxY > b.minY
        );
    }

  public override destroy(options?: any): void {
    this.isDestroyed = true;

    this.UILayer?.destroy();
    signal.dispatch(EVENTS.CAMERA_STOP, {});
    super.destroy(options);
  }
}
