// Start: pick a plan and name it.
export function start(root, go) {
  const name = root.querySelector("#name");
  const next = root.querySelector("#next");
  const plans = root.querySelector("#plans");
  const compare = root.querySelector("#compare");
  root.querySelector("#version").textContent = "Version 1";
  next.addEventListener("click", () => {
    go("#/saved", { name: name.value, plan: plans.value });
  });
  return compare;
}
