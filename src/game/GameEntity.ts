import { Container, AnimatedSprite, Texture } from "pixi.js";
import { Tween, Easing } from "@tweenjs/tween.js";
import { tweenGroup } from "../core/utils/tweenGroupUtility";

export type MoveState = "idle" | "walk";

export abstract class GameEntity extends Container {
    protected sprite?: AnimatedSprite;
    protected animations?: Record<MoveState, Texture[]>;

    protected state: MoveState = "idle";
    protected moveTween: Tween<any> | null = null;

    protected abstract getTextures(state: MoveState): Texture[] | undefined;

    protected onStateChanged(prev: MoveState, next: MoveState) {
        // hook for sounds etc.
    }

    protected setState(next: MoveState) {
        if (!this.sprite) return;
        if (this.state === next) return;

        const textures = this.getTextures(next);
        if (!textures?.length) return;

        const prev = this.state;

        this.sprite.textures = textures;
        this.sprite.play();

        this.state = next;
        this.onStateChanged(prev, next);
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
}
