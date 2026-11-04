// Browser check: stop the form if the two passwords don't match.
// (The server checks this again.)
const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", function (event) {
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const message = document.getElementById("passwordMismatch");

  if (password !== confirmPassword) {
    event.preventDefault(); // don't send the form
    message.textContent = "Passwords do not match";
  } else {
    message.textContent = "";
  }
});
