(() => {
  "use strict";

  const game = window.Steelshift;
  const controls = {
    ArrowUp: "throttle", KeyW: "throttle",
    ArrowDown: "brake", KeyS: "brake",
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
  };

  function create({ start, pause, sound }) {
    const shortcuts = { Space: start, Escape: pause, KeyM: sound };
    const held = new Set();
    const drive = { throttle: 0, brake: 0, steer: 0 };

    function update() {
      const active = new Set([...held].map((code) => controls[code]));
      drive.throttle = Number(active.has("throttle"));
      drive.brake = Number(active.has("brake"));
      drive.steer = Number(active.has("right")) - Number(active.has("left"));
    }

    function clear() {
      held.clear();
      update();
    }

    window.addEventListener("keydown", (event) => {
      const { code, repeat } = event;
      if (shortcuts[code]) {
        event.preventDefault();
        if (!repeat) shortcuts[code]();
      } else if (controls[code]) {
        event.preventDefault();
        if (held.has(code)) return;
        held.add(code);
        update();
      }
    });

    window.addEventListener("keyup", (event) => {
      if (!held.delete(event.code)) return;
      event.preventDefault();
      update();
    });
    window.addEventListener("blur", clear);

    return { drive, clear };
  }

  game.input = { create };
})();
