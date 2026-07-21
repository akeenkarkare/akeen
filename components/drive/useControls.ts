import { useEffect, useRef } from "react";

export interface Controls {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  brake: boolean; // handbrake — breaks grip for big slides
  reset: boolean; // consumed edge-trigger (set true on press, cleared by reader)
}

/**
 * Keyboard input as a ref (no re-renders). WASD / arrows to drive, space for
 * the handbrake, R to respawn. Also accepts a live external touch-controls
 * ref so the on-screen mobile joystick can feed the same struct.
 */
export function useControls() {
  const controls = useRef<Controls>({
    forward: false,
    back: false,
    left: false,
    right: false,
    brake: false,
    reset: false,
  });

  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      switch (e.code) {
        case "ArrowUp":
        case "KeyW":
          controls.current.forward = down;
          break;
        case "ArrowDown":
        case "KeyS":
          controls.current.back = down;
          break;
        case "ArrowLeft":
        case "KeyA":
          controls.current.left = down;
          break;
        case "ArrowRight":
        case "KeyD":
          controls.current.right = down;
          break;
        case "Space":
          controls.current.brake = down;
          e.preventDefault();
          break;
        case "KeyR":
          if (down) controls.current.reset = true;
          break;
        default:
          return;
      }
    };
    const onDown = (e: KeyboardEvent) => set(e, true);
    const onUp = (e: KeyboardEvent) => set(e, false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  return controls;
}
