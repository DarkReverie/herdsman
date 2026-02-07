import { Container, Graphics, Rectangle, Bounds } from "pixi.js";
import { Character } from "./character/Character";
import {signal} from "../../core/services/SignalService";

type DeployZoneOpts = {
    alpha?: number;
    lineWidth?: number;
    fillAlpha?: number;
};

export class DeployZone extends Container {
    public readonly rect: Rectangle;
    private readonly g: Graphics;

    constructor(rect: Rectangle, opts: DeployZoneOpts = {}) {
        super();
        this.rect = rect;

        const {
            alpha = 1,
            lineWidth = 3,
            fillAlpha = 0.15,
        } = opts;

        this.g = new Graphics();
        this.addChild(this.g);

        this.redraw(alpha, lineWidth, fillAlpha);

        this.position.set(rect.x, rect.y);
    }

    private redraw(alpha: number, lineWidth: number, fillAlpha: number) {
        this.g.clear();
        this.g.rect(0, 0, this.rect.width, this.rect.height);
        this.g.fill({ color: 0xffff00, alpha: fillAlpha });
        this.g.rect(0, 0, this.rect.width, this.rect.height);
        this.g.stroke({ color: 0xffff00, alpha, width: lineWidth });
    }

    public checkAndDeploy(knight: Character) {
        if (!knight) return;

        const a = knight.getBounds(true);
        const b = this.getBounds(true);

        if (this.boundsIntersect(a, b)) {
            signal.dispatch("DEPLOY_ZONE_TRIGGERED", {});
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
}
