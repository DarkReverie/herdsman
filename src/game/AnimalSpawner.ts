import { Container, Point } from "pixi.js";
import { gsap } from "gsap";
import { Animal } from "./Animal";

export type SceneBounds = { minX: number; maxX: number; minY: number; maxY: number };

type SpawnerParams = {
    maxAlive?: number;
    scaleMin?: number;
    scaleMax?: number;
    minDistance?: number;
    maxSpawnAttempts?: number;
    fadeIn?: boolean;
    isPointAllowed?: (p: Point) => boolean;
};

export class AnimalSpawner {
    private host: Container;
    private bounds: SceneBounds;
    private params: Required<SpawnerParams>;

    private animals: Animal[] = [];
    private spawnTween?: gsap.core.Tween | undefined;
    private destroyed = false;

    constructor(host: Container, bounds: SceneBounds, params: SpawnerParams = {}) {
        this.host = host;
        this.bounds = bounds;

        this.params = {
            maxAlive: params.maxAlive ?? 6,
            scaleMin: params.scaleMin ?? 1.2,
            scaleMax: params.scaleMax ?? 1.8,
            minDistance: params.minDistance ?? 250,
            maxSpawnAttempts: params.maxSpawnAttempts ?? 20,
            fadeIn: params.fadeIn ?? true,
            isPointAllowed: params.isPointAllowed ?? (() => true),
        };
    }


    public spawnOne(): Animal | null {
        if (this.destroyed) return null;
        if (this.animals.length >= this.params.maxAlive) return null;

        const pos = this.findSpawnPoint();
        if (!pos) return null;

        const a = new Animal();

        const s = this.rand(this.params.scaleMin, this.params.scaleMax);
        a.scale.set(s);
        a.position.copyFrom(pos);
        a.startPatrol({x: pos.x, y: pos.y, width: 100, height: 100})
        if (this.params.fadeIn) {
            a.alpha = 0;
            this.host.addChild(a);
            gsap.to(a, { alpha: 1, duration: 0.25 });
        } else {
            this.host.addChild(a);
        }

        this.animals.push(a);
        return a;
    }
    public removeFromSpawner(animal: Animal) {
        const idx = this.animals.indexOf(animal);
        if (idx !== -1) this.animals.splice(idx, 1);
    }

    public startAutoSpawn(everySecMin = 2, everySecMax = 5) {
        this.stopAutoSpawn();

        const loop = () => {
            if (this.destroyed) return;
            this.spawnOne();

            const nextDelay = this.rand(everySecMin, everySecMax);
            this.spawnTween = gsap.delayedCall(nextDelay, loop);
        };

        loop();
    }

    public stopAutoSpawn() {
        this.spawnTween?.kill();
        this.spawnTween = undefined;
    }

    public despawn(animal: Animal) {
        const idx = this.animals.indexOf(animal);
        if (idx === -1) return;

        this.animals.splice(idx, 1);
        animal.stopMove?.();

        gsap.to(animal, {
            alpha: 0,
            duration: 0.2,
            onComplete: () => {
                animal.parent?.removeChild(animal);
                animal.destroy?.();
            },
        });
    }

    public clear() {
        const copy = [...this.animals];
        copy.forEach((a) => this.despawn(a));
    }

    public getAlive() {
        return this.animals;
    }

    public destroy() {
        this.destroyed = true;
        this.stopAutoSpawn();
        this.clear();
    }

    private findSpawnPoint(): Point | null {
        const { minX, maxX, minY, maxY } = this.bounds;

        for (let i = 0; i < this.params.maxSpawnAttempts; i++) {
            const p = new Point(
                this.rand(minX, maxX),
                this.rand(minY, maxY)
            );

            if (!this.params.isPointAllowed(p)) continue;
            if (this.isTooCloseToOthers(p)) continue;

            return p;
        }
        return null;
    }

    private isTooCloseToOthers(p: Point) {
        const dMin = this.params.minDistance;
        for (const a of this.animals) {
            const dx = a.x - p.x;
            const dy = a.y - p.y;
            if (Math.hypot(dx, dy) < dMin) return true;
        }
        return false;
    }

    private rand(min: number, max: number) {
        return min + Math.random() * (max - min);
    }
}
