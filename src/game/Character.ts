import { AnimatedSprite, Container, Spritesheet, Texture, Point } from "pixi.js";
import { Tween, Easing } from "@tweenjs/tween.js";
import { tweenGroup } from "../core/utils/tweenGroupUtility";
import { AssetService } from "../core/services/AssetService";
import { Animal } from "./Animal";
import {signal} from "../core/services/SignalService";
import {EVENTS} from "../../assets/configs/signals";
import { SoundManager} from "../core/managers/SoundManager";


export type CharacterState = "idle" | "walk";

export class Character extends Container {
    private pets: Animal[] = [];
    private knight?: AnimatedSprite;
    private animations?: Record<CharacterState, Texture[]>;

    private state: CharacterState = "idle";
    private moveTween: Tween<any> | null = null;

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

    private initCharacter() {
        const sheet = AssetService.getTexture<Spritesheet>("knight");
        if (!sheet || !sheet.animations) throw new Error("Knight spritesheet not loaded");

        const idle = sheet.animations["knight_idle"];
        const walk = sheet.animations["knight_walk"];
        if (!idle || !walk) {
            throw new Error(`Knight animations missing. Available: ${Object.keys(sheet.animations).join(", ")}`);
        }

        this.animations = { idle, walk };

        this.knight = new AnimatedSprite(this.animations.idle);
        this.knight.anchor.set(0.5, 1);
        this.knight.animationSpeed = 0.1;
        this.knight.play();
        this.addChild(this.knight);
    }

    public tryAttachAnimal(animal: Animal): boolean {
        if (!animal) return false;

        if (this.pets.includes(animal)) return false;

        if (this.pets.length >= this.maxPets) return false;

        animal.stopPatrol()
        animal.playAnimalSound?.();

        const worldPos = animal.getGlobalPosition(new Point());

        this.addChild(animal);

        const localPos = this.toLocal(worldPos);
        animal.position.copyFrom(localPos);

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

    private setState(next: CharacterState) {
        if (!this.knight || !this.animations) return;
        if (this.state === next) return;

        const textures = this.animations[next];
        if (!textures?.length) return;

        this.knight.textures = textures;
        this.knight.play();
        SoundManager.stop("walk");

        if (next === "walk") {
            SoundManager.playLoopOnce("walk");
        }

        this.state = next;
    }


    public moveTo(targetX: number, targetY: number, speedPxPerSec = 500) {
        if (this.moveTween) {
            this.moveTween.stop();
            this.moveTween = null;
        }

        if (this.knight) {
            const dir = targetX >= this.x ? 1 : -1;
            this.knight.scale.x = Math.abs(this.knight.scale.x) * dir;
        }

        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 1) {
            this.setState("idle");
            return;
        }

        const durationMs = Math.max(60, (dist / speedPxPerSec) * 1000);
        this.setState("walk");

        const state = { x: this.x, y: this.y };

        this.moveTween = new Tween(state, tweenGroup)
            .to({ x: targetX, y: targetY }, durationMs)
            .easing(Easing.Linear.None)
            .onUpdate(() => this.position.set(state.x, state.y))
            .onComplete(() => {
                this.moveTween = null;
                this.setState("idle");
            })
            .start();
    }

    public clearPets() {
        if(this.pets.length) SoundManager.play("deposit");
        signal.dispatch(EVENTS.ANIMAL_DEPLOYED, this.pets.length)
        for (const pet of this.pets) {
            pet.removeFromParent();
            pet.destroy?.();
        }
        this.pets.length = 0;
    }

    public override destroy(options?: any) {
        signal.off?.("DEPLOY_ZONE_TRIGGERED", this.onDeployZoneTriggered);
        super.destroy(options);
    }
}
