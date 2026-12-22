// Library desk: the sign-in page (#/signin), the only page the desk has today.
const form = document.querySelector("#signin");

const staffId = form.querySelector("[name=staff]"); // 6 digits, as printed on the badge
const password = form.querySelector("[name=password]"); // 8 characters at least

function idIsValid(value) {
  return /^\d{6}$/.test(value);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const reply = await fetch("/api/signin", { method: "POST", body: new FormData(form) });
  if (reply.ok) {
    location.hash = "#/today";
    return;
  }
  showError("Wrong staff ID or password.");
});

function showError(text) {
  form.querySelector(".error").textContent = text;
}
