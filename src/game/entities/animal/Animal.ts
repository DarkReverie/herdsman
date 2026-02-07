import { AnimatedSprite, Spritesheet, Texture } from "pixi.js";

import { GamePlayEntity, MoveState } from "../GamePlayEntity";
import { AssetService } from "../../../core/services/AssetService";
import { SoundManager } from "../../../core/managers/SoundManager";

const ANIMAL_SHEETS = ["black_cat", "orange_cat", "shiba", "doberman"] as const;
type AnimalAlias = (typeof ANIMAL_SHEETS)[number];

type PatrolRect = { x: number; y: number; width: number; height: number };

export class Animal extends GamePlayEntity {
    private animalSound = "";

    private patrolRect: PatrolRect | null = null;
    private patrolActive = false;
    private patrolTimeoutId: number | null = null;

    constructor(options?: { patrolRect?: PatrolRect; autoPatrol?: boolean }) {
        super();
        this.initCharacter();

        const rect = options?.patrolRect ?? { x: this.x, y: this.y, width: 200, height: 200 };
        const auto = options?.autoPatrol ?? true;

        if (auto) this.startPatrol(rect);
    }

    // ---- GamePlayEntity hooks ----
    protected getTextures(state: MoveState): Texture[] | undefined {
        return this.animations?.[state];
    }

    // ---- init ----
    private initCharacter() {
        const randomAlias = ANIMAL_SHEETS[Math.floor(Math.random() * ANIMAL_SHEETS.length)] as AnimalAlias;

        this.animalSound = randomAlias === "doberman" || randomAlias === "shiba" ? "bark" : "meow";

        const sheet = AssetService.getTexture<Spritesheet>(randomAlias);
        if (!sheet || !sheet.animations) throw new Error("animal spritesheet not loaded");

        const idle = sheet.animations["idle"];
        const walk = sheet.animations["walk"];
        if (!idle || !walk) {
            throw new Error(`animal animations missing. Available: ${Object.keys(sheet.animations).join(", ")}`);
        }

        this.animations = { idle, walk };

        const sprite = new AnimatedSprite(idle);
        sprite.anchor.set(0.5);
        sprite.animationSpeed = 0.1;
        sprite.play();

        this.sprite = sprite;
        this.addChild(sprite);
    }

    // ---- movement override (flip) ----
    public override moveTo(targetX: number, targetY: number, speedPxPerSec = 500) {
        if (this.sprite) {
            const dir = targetX >= this.x ? 1 : -1;
            this.sprite.scale.x = Math.abs(this.sprite.scale.x) * dir;
        }
        super.moveTo(targetX, targetY, speedPxPerSec);
    }

    // ---- patrol ----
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

            // чекаємо доки закінчиться GSAP tween (moveTween = null)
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

    private randInt(min: number, max: number) {
        const a = Math.ceil(min);
        const b = Math.floor(max);
        return Math.floor(Math.random() * (b - a + 1)) + a;
    }

    public playAnimalSound() {
        SoundManager.play(this.animalSound);
    }

    public override destroy(options?: any) {
        this.stopPatrol();
        super.destroy(options);
    }
}
