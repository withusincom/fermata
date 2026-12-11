// Saved: what became of the save.
export function saved(root, go, toast, plan) {
  const title = root.querySelector("#title");
  const again = root.querySelector("#again");
  const error = root.querySelector("#error");
  const back = root.querySelector("#back");
  again.addEventListener("click", async () => {
    try {
      await plan.save();
      toast(`Saved ${plan.name}`);
    } catch {
      error.textContent = "Couldn't save";
      title.textContent = "Not saved";
    }
  });
  back.addEventListener("click", () => go("#/start"));
}
