import { AnimatedSprite, Point, Spritesheet, Texture } from "pixi.js";
import { GamePlayEntity, MoveState } from "../GamePlayEntity";
import { AssetService } from "../../../core/services/AssetService";
import { Animal } from "../animal/Animal";
import { signal } from "../../../core/services/SignalService";
import { EVENTS } from "../../../../assets/configs/signals";
import { SoundManager } from "../../../core/managers/SoundManager";

export class Character extends GamePlayEntity {
    private pets: Animal[] = [];

    private readonly maxPets = 5;
    private readonly petBaseOffset = new Point(0, 15);
    private readonly petSpacing = 55;

    private onDeployZoneTriggered = () => {
        this.clearPets();
    };

    constructor() {
        super();
        this.initCharacter();
        signal.on("DEPLOY_ZONE_TRIGGERED", this.onDeployZoneTriggered);
    }

    protected getTextures(state: MoveState): Texture[] | undefined {
        return this.animations?.[state];
    }

    protected override onStateChanged(prev: MoveState, next: MoveState) {
        if (prev === "walk" && next !== "walk") {
            SoundManager.stop("walk");
        }
        if (next === "walk") {
            SoundManager.playLoopOnce("walk");
        }
    }

    private initCharacter() {
        const sheet = AssetService.getTexture<Spritesheet>("knight");
        if (!sheet || !sheet.animations) throw new Error("Knight spritesheet not loaded");

        const idle = sheet.animations["knight_idle"];
        const walk = sheet.animations["knight_walk"];
        if (!idle || !walk) {
            throw new Error(`Knight animations missing. Available: ${Object.keys(sheet.animations).join(", ")}`);
        }

        this.animations = { idle, walk };

        const knight = new AnimatedSprite(idle);
        knight.anchor.set(0.5, 1);
        knight.animationSpeed = 0.1;
        knight.play();

        this.sprite = knight;
        this.addChild(knight);
    }

    public tryAttachAnimal(animal: Animal): boolean {
        if (!animal) return false;
        if (this.pets.includes(animal)) return false;
        if (this.pets.length >= this.maxPets) return false;

        animal.stopPatrol();
        animal.playAnimalSound?.();

        const worldPos = animal.getGlobalPosition(new Point());
        this.addChild(animal);
        animal.position.copyFrom(this.toLocal(worldPos));

        this.pets.push(animal);
        this.layoutPets();
        return true;
    }

    private layoutPets() {
        const n = this.pets.length;
        for (let i = 0; i < n; i++) {
            const pet = this.pets[i];
            if (!pet) continue;

            const centerIndex = (n - 1) * 0.5;
            const dx = (i - centerIndex) * this.petSpacing;

            pet.position.set(this.petBaseOffset.x + dx, this.petBaseOffset.y);
        }
    }

    public getPetsCount() {
        return this.pets.length;
    }

    public override moveTo(targetX: number, targetY: number, speedPxPerSec = 500) {
        if (this.sprite) {
            const dir = targetX >= this.x ? 1 : -1;
            this.sprite.scale.x = Math.abs(this.sprite.scale.x) * dir;
        }
        super.moveTo(targetX, targetY, speedPxPerSec);
    }

    public clearPets() {
        if (this.pets.length) SoundManager.play("deposit");

        signal.dispatch(EVENTS.ANIMAL_DEPLOYED, this.pets.length);

        for (const pet of this.pets) {
            pet.removeFromParent();
            pet.destroy?.();
        }
        this.pets.length = 0;
    }

    public override destroy(options?: any) {
        signal.off?.("DEPLOY_ZONE_TRIGGERED", this.onDeployZoneTriggered);
        SoundManager.stop("walk");
        super.destroy(options);
    }
}
