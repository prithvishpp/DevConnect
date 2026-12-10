// client/auth.ts
var API_BASE = window.DEVCONNECT_API_BASE || "";
var loginTab = document.querySelector("#loginTab");
var registerTab = document.querySelector("#registerTab");
var nameWrap = document.querySelector("#nameWrap");
var formTitle = document.querySelector("#formTitle");
var formSubtitle = document.querySelector("#formSubtitle");
var submitBtn = document.querySelector("#submitBtn");
var form = document.querySelector("#authForm");
var message = document.querySelector("#message");
var mode = "login";
function setMode(next) {
  mode = next;
  loginTab.classList.toggle("active", mode === "login");
  registerTab.classList.toggle("active", mode === "register");
  nameWrap.classList.toggle("hidden", mode === "login");
  formTitle.textContent = mode === "login" ? "Welcome back" : "Join the community";
  formSubtitle.textContent = mode === "login" ? "Pick up where you left off." : "Create your developer profile in seconds.";
  submitBtn.innerHTML = mode === "login" ? "Log in <span>→</span>" : "Create account <span>→</span>";
  message.textContent = "";
  document.querySelector("#password").autocomplete = mode === "login" ? "current-password" : "new-password";
}
loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.querySelector("#name").value.trim();
  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;
  if (mode === "register" && !name) {
    message.textContent = "Please enter your name.";
    return;
  }
  submitBtn.disabled = true;
  submitBtn.textContent = "Please wait...";
  message.textContent = "";
  try {
    const response = await fetch(`${API_BASE}/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const result = await response.json();
    if (!response.ok || !result.success)
      throw new Error(result.message || "Something went wrong.");
    localStorage.setItem("dc_token", result.data.token);
    localStorage.setItem("dc_user", JSON.stringify(result.data.user));
    message.textContent = result.message || "Success!";
    message.classList.add("success");
    location.href = "/dashboard";
  } catch (error) {
    message.classList.remove("success");
    message.textContent = error instanceof Error ? error.message : "Unable to connect. Try again.";
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = mode === "login" ? "Log in <span>→</span>" : "Create account <span>→</span>";
  }
});
