// The results: a map of what was found, or a message when nothing was.
export function results(root, hits, show) {
  root.querySelector("#map").hidden = !hits.length;
  if (!hits.length) {
    show("결과가 없어요");
  }
  root.querySelector("#back").addEventListener("click", () => { location.hash = "#/home"; });
}
