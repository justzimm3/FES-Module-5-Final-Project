// ---------- Settings ----------
const API_KEY = "5c991b2c";
const API_URL = "https://www.omdbapi.com/";

// ---------- Elements from index.html ----------
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const resultsInfo = document.getElementById("resultsInfo");
const sortSelect = document.getElementById("sortSelect");
const moviesGrid = document.getElementById("moviesGrid");

// ---------- State ----------
let currentMovies = []; // the latest results, in the order OMDb returned them
let latestSearchId = 0; // lets us ignore a slow, older search that finishes late

// ---------- Fetching ----------
async function searchMovies(searchTerm) {
  latestSearchId++;
  const searchId = latestSearchId;

  currentMovies = [];
  showSearchTerm(searchTerm);
  showSkeletons();

  try {
    // encodeURIComponent makes spaces and symbols safe to put in a URL
    const response = await fetch(
      `${API_URL}?apikey=${API_KEY}&type=movie&s=${encodeURIComponent(searchTerm)}`,
    );
    const data = await response.json();

    // A newer search has started, so throw these results away
    if (searchId !== latestSearchId) return;

    // OMDb sends Response: "False" plus an Error message when a search fails
    if (data.Response === "False") {
      showMessage(data.Error);
      return;
    }

    currentMovies = data.Search;
    renderMovies();
  } catch (error) {
    if (searchId !== latestSearchId) return;
    console.error(error);
    showMessage("Something went wrong. Please try again.");
  }
}

// ---------- Sorting ----------
function getSortedMovies() {
  // Copy the array first, because .sort() changes the original
  const movies = [...currentMovies];

  switch (sortSelect.value) {
    case "a-z":
      return movies.sort((a, b) => a.Title.localeCompare(b.Title));
    case "z-a":
      return movies.sort((a, b) => b.Title.localeCompare(a.Title));
    case "newest":
      return movies.sort((a, b) => parseInt(b.Year) - parseInt(a.Year));
    case "oldest":
      return movies.sort((a, b) => parseInt(a.Year) - parseInt(b.Year));
    default:
      return movies;
  }
}

// ---------- Displaying ----------
function renderMovies() {
  moviesGrid.innerHTML = getSortedMovies().map(movieCardHTML).join("");

  // If a poster link is broken, swap the image for the placeholder box
  moviesGrid.querySelectorAll(".movie-card__img").forEach((img) => {
    img.addEventListener("error", () => {
      img.outerHTML = posterPlaceholderHTML();
    });
  });
}

function movieCardHTML(movie) {
  const title = escapeHTML(movie.Title);

  // OMDb uses the text "N/A" when it has no poster
  const poster =
    movie.Poster === "N/A"
      ? posterPlaceholderHTML()
      : `<img class="movie-card__img" src="${escapeHTML(movie.Poster)}" alt="${title} poster" />`;

  return `
    <div class="movie-card">
      ${poster}
      <h2 class="movie-card__title">${title}</h2>
      <p class="movie-card__year">${escapeHTML(movie.Year)}</p>
    </div>
  `;
}

function posterPlaceholderHTML() {
  return `
    <div class="movie-card__poster-placeholder">
      Movie Poster<br />Not Available
    </div>
  `;
}

function showSkeletons() {
  const skeletonHTML = `
    <div class="movie-card--skeleton">
      <div class="movie-card__img--skeleton"></div>
      <div class="movie-card__title--skeleton"></div>
      <div class="movie-card__year--skeleton"></div>
    </div>
  `;
  moviesGrid.innerHTML = skeletonHTML.repeat(10);
}

function showMessage(message) {
  // grid-column: 1 / -1 stretches the message across the whole grid
  moviesGrid.innerHTML = `
    <p style="grid-column: 1 / -1; text-align: center">${escapeHTML(message)}</p>
  `;
}

function showSearchTerm(searchTerm) {
  resultsInfo.innerHTML = `<span>Showing: </span>${escapeHTML(searchTerm)}`;
}

// Stops special characters in titles or searches from being treated as HTML
function escapeHTML(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// ---------- Events ----------
searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the form from reloading the page
  const searchTerm = searchInput.value.trim();
  if (searchTerm) searchMovies(searchTerm);
});

sortSelect.addEventListener("change", () => {
  // Only re-sort when there are movies, so messages and skeletons stay put
  if (currentMovies.length > 0) renderMovies();
});

// ---------- Dark mode ----------
document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark-theme");
});
