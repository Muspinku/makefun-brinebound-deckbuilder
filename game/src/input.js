// Keyboard bindings. main.js supplies the action callbacks; this module
// only translates keys, so bindings stay testable and in one place.
//
// 1-9 select/play hand slot · Enter/Space end turn · Esc cancel/close
// H help · M mute · R restart (with confirm handled by main)

export function bindKeyboard(actions) {
  function onKeyDown(event) {
    const key = event.key;
    if (key >= "1" && key <= "9") {
      actions.playHandSlot(Number(key) - 1);
      return;
    }
    switch (key) {
      case "Enter":
      case " ":
        // Space/Enter on a focused button would double-trigger; we own it.
        if (event.target && event.target.tagName === "BUTTON") event.preventDefault();
        actions.endTurn();
        break;
      case "Escape":
        actions.escape();
        break;
      case "h":
      case "H":
        actions.toggleHelp();
        break;
      case "m":
      case "M":
        actions.toggleMute();
        break;
      case "r":
      case "R":
        actions.restart();
        break;
      default:
        break;
    }
  }
  window.addEventListener("keydown", onKeyDown);
  return () => window.removeEventListener("keydown", onKeyDown);
}
