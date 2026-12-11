// Desk: what the staff watch.
export function desk(root, go) {
  root.querySelector("#title").textContent = "Desk";
  root.querySelector("#plans").addEventListener("click", () => go("#/start"));
}
