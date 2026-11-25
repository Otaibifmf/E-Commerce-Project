// Product page gallery: clicking a small picture shows it in the big picture.
const mainImage = document.getElementById("mainImage");
const thumbs = document.querySelectorAll(".thumb");

thumbs.forEach(function (thumb) {
  thumb.addEventListener("click", function () {
    mainImage.src = thumb.src;
  });
});
