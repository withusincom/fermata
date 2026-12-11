// The home screen: a keyword field and a search button, between the menu and the theme table.
export function home(root, find, show) {
  const field = root.querySelector("#keyword");
  const button = root.querySelector("#search");
  button.addEventListener("click", () => {
    const hits = find(field.value);
    if (!hits.length) {
      show("찾는 것이 없어요");
      return;
    }
    location.hash = "#/results";
  });
}
