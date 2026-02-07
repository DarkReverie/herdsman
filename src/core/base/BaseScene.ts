import { Container, Renderer } from "pixi.js";

export class BaseScene extends Container {
  protected renderer!: Renderer;

  async init(): Promise<void> {}
  resize(_stageConfig: any) {}
  destroy(_options?: any) {
    super.destroy({ children: true });
  }
  update?(delta: number): void;

  setRenderer(renderer: Renderer) {
    this.renderer = renderer;
  }
}
