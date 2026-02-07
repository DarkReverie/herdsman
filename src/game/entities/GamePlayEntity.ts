import { Container, AnimatedSprite, Texture } from "pixi.js";
import gsap from "gsap";

export type MoveState = "idle" | "walk";

export abstract class GamePlayEntity extends Container {
    protected sprite?: AnimatedSprite;
    protected animations?: Record<MoveState, Texture[]>;

    protected state: MoveState = "idle";
    protected moveTween: gsap.core.Tween | null = null;

    protected abstract getTextures(state: MoveState): Texture[] | undefined;

    protected onStateChanged(prev: MoveState, next: MoveState) {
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
            this.moveTween.kill();
            this.moveTween = null;
        }
        this.setState("idle");
    }

    public moveTo(targetX: number, targetY: number, speedPxPerSec = 500) {
        if (this.moveTween) {
            this.moveTween.kill();
            this.moveTween = null;
        }

        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 1) {
            this.setState("idle");
            return;
        }

        const durationSec = Math.max(0.06, dist / speedPxPerSec);

        this.setState("walk");

        this.moveTween = gsap.to(this, {
            x: targetX,
            y: targetY,
            duration: durationSec,
            ease: "none",
            onComplete: () => {
                this.moveTween = null;
                this.setState("idle");
            },
        });
    }
}
