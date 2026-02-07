import { AnimatedSprite, Container, Spritesheet, Texture } from "pixi.js";
import { Tween, Easing } from "@tweenjs/tween.js";
import { tweenGroup } from "../core/utils/tweenGroupUtility";
import {AssetService} from "../core/services/AssetService";
import {SoundManager} from "../core/managers/SoundManager";


export type CharacterState = "idle" | "walk";
const ANIMAL_SHEETS = [
    "black_cat",
    "orange_cat",
    "shiba",
    "doberman",
] as const;
type PatrolRect = { x: number; y: number; width: number; height: number };

export class Animal extends Container {
    private animal?: AnimatedSprite;
    private animations?: Record<CharacterState, Texture[]>;
    private animalSound: string = '';
    private state: CharacterState = "idle";
    private moveTween: Tween<any> | null = null;
    private patrolRect: PatrolRect | null = null;
    private patrolActive = false;
    private patrolTimeoutId: number | null = null;

    constructor() {
        super();
        this.initCharacter();
        this.startPatrol({ x: this.x, y: this.y, width: 200, height: 200 });
    }

    private initCharacter() {
        const randomAlias = ANIMAL_SHEETS[Math.floor(Math.random() * ANIMAL_SHEETS.length)]!;
        this.animalSound = (randomAlias === "doberman" || randomAlias === "shiba")? "bark" : "meow";
        const sheet = AssetService.getTexture<Spritesheet>(randomAlias);

        if (!sheet || !sheet.animations) {
            throw new Error("animal spritesheet not loaded");
        }

        const idle = sheet.animations["idle"];
        const walk = sheet.animations["walk"];

        if (!idle || !walk) {
            throw new Error(
                `animal animations missing. Available: ${Object.keys(sheet.animations).join(", ")}`
            );
        }

        this.animations = { idle, walk };

        this.animal = new AnimatedSprite(this.animations.idle);
        this.animal.anchor.set(0.5);
        this.animal.animationSpeed = 0.1;
        this.animal.play();
        this.addChild(this.animal);
    }

    private setState(next: CharacterState) {
        if (!this.animal || !this.animations) return;
        if (this.state === next) return;

        const textures = this.animations[next];
        if (!textures?.length) return;

        this.animal.textures = textures;
        this.animal.play();
        this.state = next;
    }

    public stopMove() {
        if (this.moveTween) {
            this.moveTween.stop();
            this.moveTween = null;
        }
        this.setState("idle");
    }

    public moveTo(targetX: number, targetY: number, speedPxPerSec = 500) {
        if (this.moveTween) {
            this.moveTween.stop();
            this.moveTween = null;
        }

        if (this.animal) {
            const dir = targetX >= this.x ? 1 : -1;
            this.animal.scale.x = Math.abs(this.animal.scale.x) * dir;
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
            .onUpdate(() => {
                this.position.set(state.x, state.y);
            })
            .onComplete(() => {
                this.moveTween = null;
                this.setState("idle");
            })
            .start();
    }
    public startPatrol(rect: PatrolRect, options?: { speed?: number; minPauseMs?: number; maxPauseMs?: number }) {
        const speed = options?.speed ?? 180;
        const minPauseMs = options?.minPauseMs ?? 400;
        const maxPauseMs = options?.maxPauseMs ?? 1200;

        this.patrolRect = rect;
        this.patrolActive = true;

        this.clearPatrolTimeout();

        const step = () => {
            if (!this.patrolActive || !this.patrolRect) return;

            const tx = this.patrolRect.x + Math.random() * this.patrolRect.width;
            const ty = this.patrolRect.y + Math.random() * this.patrolRect.height;
            this.moveTo(tx, ty, speed);

            const waitArrival = () => {
                if (!this.patrolActive) return;

                if (this.moveTween) {
                    this.patrolTimeoutId = window.setTimeout(waitArrival, 50);
                    return;
                }
                const pause = this.randInt(minPauseMs, maxPauseMs);
                this.patrolTimeoutId = window.setTimeout(() => {
                    if (!this.patrolActive) return;
                    step();
                }, pause);
            };

            waitArrival();
        };

        step();
    }

    public stopPatrol() {
        this.patrolActive = false;
        this.patrolRect = null;
        this.clearPatrolTimeout();
        this.stopMove();
    }

    private clearPatrolTimeout() {
        if (this.patrolTimeoutId != null) {
            window.clearTimeout(this.patrolTimeoutId);
            this.patrolTimeoutId = null;
        }
    }

    randInt(min: number, max: number) {
        const a = Math.ceil(min);
        const b = Math.floor(max);
        return Math.floor(Math.random() * (b - a + 1)) + a;
    }

    playAnimalSound() {
        SoundManager.play(this.animalSound);
    }
}
