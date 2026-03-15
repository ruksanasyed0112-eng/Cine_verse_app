import { useState, useEffect } from "react";
import "./Pagination.css";

// ── OMDB API CONFIG ──
const API_KEY = "4845664e";
const API_BASE = "https://www.omdbapi.com/";

// ── Default search terms to populate the page on load ──
const DEFAULT_SEARCH = "movie";

const MOVIES_PER_PAGE = 8;

const genreColors = {
  "Sci-Fi": "#00d4ff",
  Action: "#ff6b35",
  Thriller: "#c77dff",
  Drama: "#f4c430",
  Adventure: "#06d6a0",
  War: "#e63946",
  Crime: "#ff9f1c",
  Romance: "#ff6b9d",
  Comedy: "#a8ff78",
  Horror: "#ff4444",
  Animation: "#ff9f1c",
  Biography: "#b8c0cc",
};

// ── Star Rating Component ──
const StarRating = ({ rating }) => {
  const num = parseFloat(rating) || 0;
  const stars = Math.round(num / 2);
  return (
    <div className="star-row">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="star"
          style={{ color: i <= stars ? "#f4c430" : "#252535" }}
        >
          ★
        </span>
      ))}
      <span className="star-score">{num > 0 ? num : "N/A"}</span>
    </div>
  );
};

export default function Pagination() {
  // ── State ──
  const [movies, setMovies] = useState([]); // movies shown on screen
  const [loading, setLoading] = useState(false); // loading spinner
  const [error, setError] = useState(""); // error message
  const [searchInput, setSearchInput] = useState(""); // what user types
  const [searchQuery, setSearchQuery] = useState(DEFAULT_SEARCH); // active search
  const [currentPage, setCurrentPage] = useState(1); // current page number
  const [totalResults, setTotalResults] = useState(0); // total movies from API
  const [animating, setAnimating] = useState(false);

  // ── Total pages based on API total results ──
  const totalPages = Math.ceil(totalResults / MOVIES_PER_PAGE);

  // ── Fetch movies from OMDB whenever search or page changes ──
  useEffect(() => {
    fetchMovies(searchQuery, currentPage);
  }, [searchQuery, currentPage]);

  // ── OMDB fetch function ──
  // Step 1: search for movie list  →  Step 2: fetch full details for each
  async function fetchMovies(query, page) {
    setLoading(true);
    setError("");
    setMovies([]);

    try {
      // Step 1: Get list of movies matching the query
      const searchURL = `${API_BASE}?apikey=${API_KEY}&s=${encodeURIComponent(query)}&type=movie&page=${page}`;
      const searchRes = await fetch(searchURL);
      const searchData = await searchRes.json();

      if (searchData.Response === "False") {
        setError(searchData.Error || "No movies found.");
        setTotalResults(0);
        setLoading(false);
        return;
      }

      setTotalResults(parseInt(searchData.totalResults) || 0);

      // Step 2: Fetch full details (poster, plot, rating, genre) for each movie
      const detailPromises = searchData.Search.map(
        (m) =>
          fetch(`${API_BASE}?apikey=${API_KEY}&i=${m.imdbID}&plot=short`)
            .then((r) => r.json())
            .catch(() => m), // if detail fetch fails, use basic search result
      );
      const detailed = await Promise.all(detailPromises);
      setMovies(detailed);
    } catch (err) {
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  // ── Handle search form submit ──
  function handleSearch(e) {
    e.preventDefault();
    if (!searchInput.trim()) return;
    setCurrentPage(1); // reset to page 1 on new search
    setSearchQuery(searchInput.trim());
  }

  // ── Handle page change with fade animation ──
  function goToPage(page) {
    if (page === currentPage || page < 1 || page > totalPages) return;
    setAnimating(true);
    setTimeout(() => {
      setCurrentPage(page);
      setAnimating(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 200);
  }

  // ── Build page number buttons (with "..." gaps) ──
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 100) },
    (_, i) => i + 1,
  )
    .filter(
      (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
    )
    .reduce((acc, p, idx, arr) => {
      if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="cv-app">
      {/* ── HEADER ── */}
      <header className="cv-header">
        <div className="cv-header-inner">
          <div className="cv-logo-row">
            <h1 className="cv-logo">CINEVERSE</h1>
            <span className="cv-film-count">
              {totalResults > 0 ? `— ${totalResults} results` : ""}
            </span>
          </div>
          <p className="cv-tagline">Powered by OMDB API</p>
        </div>
      </header>

      <main className="cv-main">
        {/* ── SEARCH BAR ── */}
        <form className="cv-search-form" onSubmit={handleSearch}>
          <input
            className="cv-search-input"
            type="text"
            placeholder="Search any movie… e.g. Batman, Inception"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button className="cv-search-btn" type="submit">
            Search
          </button>
        </form>

        {/* ── LOADING SPINNER ── */}
        {loading && (
          <div className="cv-loading">
            <div className="cv-spinner" />
            <span>Fetching movies…</span>
          </div>
        )}

        {/* ── ERROR MESSAGE ── */}
        {error && !loading && <div className="cv-error">⚠ {error}</div>}

        {/* ── MOVIE GRID ── */}
        {!loading && movies.length > 0 && (
          <div className={`card-grid${animating ? " fade-out" : ""}`}>
            {movies.map((movie) => {
              // OMDB returns fields with capital letters: Title, Year, Genre, etc.
              const genre = (movie.Genre || "").split(",")[0].trim(); // first genre only
              const accent = genreColors[genre] || "#00d4ff";
              const poster =
                movie.Poster && movie.Poster !== "N/A" ? movie.Poster : null;

              return (
                <div key={movie.imdbID} className="movie-card">
                  {/* Poster */}
                  <div className="card-poster">
                    {poster ? (
                      <img
                        className="card-img"
                        src={poster}
                        alt={movie.Title}
                        onError={(e) => {
                          e.currentTarget.style.visibility = "hidden";
                          e.currentTarget.parentElement
                            .querySelector(".card-fallback")
                            .classList.add("visible");
                        }}
                      />
                    ) : null}
                    <div
                      className={`card-fallback${!poster ? " visible" : ""}`}
                    >
                      🎬
                    </div>
                    <div className="card-overlay" />
                    {genre && (
                      <div
                        className="card-badge"
                        style={{
                          background: `${accent}18`,
                          border: `1px solid ${accent}55`,
                          color: accent,
                        }}
                      >
                        {genre}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="card-body">
                    <div className="card-title-row">
                      <h3 className="card-title">{movie.Title}</h3>
                      <span className="card-year">{movie.Year}</span>
                    </div>
                    <StarRating rating={movie.imdbRating} />
                    <p className="card-desc">
                      {movie.Plot && movie.Plot !== "N/A"
                        ? movie.Plot
                        : "No description available."}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── PAGINATION ── */}
        {!loading && totalPages > 1 && (
          <div className="cv-pagination">
            <button
              className="page-btn"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Prev
            </button>

            {pageNumbers.map((item, idx) =>
              item === "..." ? (
                <span key={`dot${idx}`} className="page-dots">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  className={`page-btn${currentPage === item ? " active-page" : ""}`}
                  onClick={() => goToPage(item)}
                >
                  {item}
                </button>
              ),
            )}

            <button
              className="page-btn"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}

        {/* ── PAGE INFO ── */}
        {!loading && totalResults > 0 && (
          <p className="cv-page-info">
            Page {currentPage} / {totalPages} &nbsp;·&nbsp; Showing{" "}
            {(currentPage - 1) * MOVIES_PER_PAGE + 1}–
            {Math.min(currentPage * MOVIES_PER_PAGE, totalResults)} of{" "}
            {totalResults}
          </p>
        )}
      </main>
    </div>
  );
}
