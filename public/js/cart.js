async function addToCart() {
  const book = {
    productId: document.querySelector("#productId").value,
    quantity: document.querySelector("#quantity").value,
  };

  const response = await fetch("/api/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(book),
  });
  const results = await response.json();

  if (response.status === 401) {
    window.location.href = "/login";
  } else if (response.ok) {
    document.querySelector("#cartMessage").textContent =
      results.message + " Books in cart: " + results.cartCount + ".";
    document.querySelector("#error").textContent = "";
  } else {
    document.querySelector("#error").textContent = results.error;
    document.querySelector("#cartMessage").textContent = "";
  }
}

async function updateItem(productId) {
  const quantity = document.querySelector("#qty-" + productId).value;

  const response = await fetch("/api/cart/" + productId, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity: quantity }),
  });
  const results = await response.json();

  if (response.ok && document.querySelector("#checkoutPage")) {
    window.location.href = "/checkout";
  } else if (response.ok) {
    document.querySelector("#line-" + productId).textContent = results.lineTotal.toFixed(2) + " SAR";
    document.querySelector("#subtotal").textContent = results.subtotal.toFixed(2) + " SAR";
    document.querySelector("#warning-" + productId).textContent = "";
    document.querySelector("#error").textContent = "";
  } else {
    document.querySelector("#error").textContent = results.error;
  }
}

async function removeItem(productId) {
  const response = await fetch("/api/cart/" + productId, {
    method: "DELETE",
  });
  const results = await response.json();

  if (response.ok && document.querySelector("#checkoutPage")) {
    window.location.href = "/checkout";
  } else if (response.ok) {
    document.querySelector("#item-" + productId).remove();
    document.querySelector("#subtotal").textContent = results.subtotal.toFixed(2) + " SAR";
    document.querySelector("#error").textContent = "";
    if (results.cartCount === 0) {
      document.querySelector("#cartArea").hidden = true;
      document.querySelector("#emptyCart").hidden = false;
    }
  } else {
    document.querySelector("#error").textContent = results.error;
  }
}

addEventListener("DOMContentLoaded", function () {
  const addBtn = document.querySelector("#addBtn");
  if (addBtn) {
    addBtn.addEventListener("click", addToCart);
  }

  document.querySelectorAll(".update-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      updateItem(button.dataset.id);
    });
  });

  document.querySelectorAll(".remove-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      removeItem(button.dataset.id);
    });
  });
});
