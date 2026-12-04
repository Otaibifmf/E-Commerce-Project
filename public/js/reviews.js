async function postReview() {
  const productId = document.querySelector("#reviewProductId").value;
  const review = {
    rating: document.querySelector("#reviewRating").value,
    comment: document.querySelector("#reviewComment").value,
  };

  const response = await fetch("/api/products/" + productId + "/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(review),
  });
  const results = await response.json();

  if (response.status === 401) {
    window.location.href = "/login";
  } else if (response.ok) {
    window.location.reload();
  } else {
    document.querySelector("#reviewError").textContent = results.error;
  }
}

addEventListener("DOMContentLoaded", function () {
  const reviewBtn = document.querySelector("#reviewBtn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", postReview);
  }
});
