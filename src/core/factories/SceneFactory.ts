import { LevelScene } from "../../scenes/LevelScene";
import { MenuScene } from "../../scenes/MenuScene";

export class SceneFactory {
  public static create(type: string) {
    switch (type) {
      case "MENU":
        return new MenuScene();
      case "LEVEL":
        return new LevelScene();
    }

    throw new Error("Unknown scene type: " + type);
  }
}
