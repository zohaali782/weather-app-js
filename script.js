const API_KEY = "143c6c35b3136dfaed41ecff58c09045";
const RAPID_API_KEY = "bd56caaeaamshb797b69025442ffp152b6ajsn1171aa1579ac";

// HTML Elements
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const errorMsg = document.getElementById("errorMsg");
const loader = document.getElementById("loader");
const weatherResult = document.getElementById("weatherResult");
const cityNameEl = document.getElementById("cityName");
const dateTime = document.getElementById("dateTime");
const weatherIcon = document.getElementById("weatherIcon");
const temperature = document.getElementById("temperature");
const description = document.getElementById("description");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const feelsLike = document.getElementById("feelsLike");
const visibility = document.getElementById("visibility");
const sunrise = document.getElementById("sunrise");
const sunset = document.getElementById("sunset");
const locationBtn = document.getElementById("locationBtn");
const celsiusBtn = document.getElementById("celsiusBtn");
const fahrenheitBtn = document.getElementById("fahrenheitBtn");
const suggestionsBox = document.getElementById("suggestionsBox");

// Store current temperature data for toggle
let currentTempC = null;
let currentFeelsC = null;
let isCelsius = true;

// =====================
// SEARCH FORM
// =====================
searchForm.addEventListener("submit", handleSearch);

async function handleSearch(event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city === "") return;
  showLoader();
  hideError();
  hideResults();
  suggestionsBox.style.display = "none";
  await fetchWeather(city);
}

// =====================
// FETCH WEATHER
// =====================
async function fetchWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("City not found");
    const data = await response.json();
    displayWeather(data);
  } catch (error) {
    console.error("Error:", error);
    showError();
    hideLoader();
  }
}

// =====================
// FETCH BY COORDINATES (for location button)
// =====================
async function fetchWeatherByCoords(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Location not found");
    const data = await response.json();
    cityInput.value = data.name;
    displayWeather(data);
  } catch (error) {
    console.error("Error:", error);
    showError();
    hideLoader();
  }
}

// =====================
// DISPLAY WEATHER
// =====================
function displayWeather(data) {
  // Save celsius values for toggle
  currentTempC = data.main.temp;
  currentFeelsC = data.main.feels_like;
  isCelsius = true;

  // Reset toggle buttons
  celsiusBtn.classList.add("active");
  fahrenheitBtn.classList.remove("active");

  // City & Date
  cityNameEl.textContent = `${data.name}, ${data.sys.country}`;
  const now = new Date();
  dateTime.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Icon
  const iconCode = data.weather[0].icon;
  weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  weatherIcon.style.display = "block";

  // Temperature
  temperature.textContent = `${Math.round(currentTempC)}°C`;
  description.textContent = data.weather[0].description;

  // Details
  humidity.textContent = `${data.main.humidity}%`;
  windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  feelsLike.textContent = `${Math.round(currentFeelsC)}°C`;
  visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;

  // Sunrise & Sunset
  // API gives time in UTC seconds, we convert to local time
  const timezoneOffset = data.timezone; // seconds offset from UTC

  const sunriseTime = new Date((data.sys.sunrise + timezoneOffset) * 1000);
  const sunsetTime = new Date((data.sys.sunset + timezoneOffset) * 1000);

  sunrise.textContent = sunriseTime.toUTCString().slice(17, 22);
  sunset.textContent = sunsetTime.toUTCString().slice(17, 22);

  hideLoader();
  showResults();
}

// =====================
// CELSIUS / FAHRENHEIT TOGGLE
// =====================
celsiusBtn.addEventListener("click", () => {
  if (isCelsius) return;
  isCelsius = true;
  celsiusBtn.classList.add("active");
  fahrenheitBtn.classList.remove("active");
  temperature.textContent = `${Math.round(currentTempC)}°C`;
  feelsLike.textContent = `${Math.round(currentFeelsC)}°C`;
});

fahrenheitBtn.addEventListener("click", () => {
  if (!isCelsius) return;
  isCelsius = false;
  fahrenheitBtn.classList.add("active");
  celsiusBtn.classList.remove("active");

  // Formula: F = (C × 9/5) + 32
  const tempF = (currentTempC * 9) / 5 + 32;
  const feelsF = (currentFeelsC * 9) / 5 + 32;

  temperature.textContent = `${Math.round(tempF)}°F`;
  feelsLike.textContent = `${Math.round(feelsF)}°F`;
});

// =====================
// CURRENT LOCATION BUTTON
// =====================
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }

  locationBtn.textContent = "📍 Fetching location...";
  locationBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      showLoader();
      hideError();
      hideResults();
      fetchWeatherByCoords(lat, lon);
      locationBtn.textContent = "📍 Use My Current Location";
      locationBtn.disabled = false;
    },
    (error) => {
      alert("Could not get your location. Please allow location access.");
      locationBtn.textContent = "📍 Use My Current Location";
      locationBtn.disabled = false;
    },
  );
});

// =====================
// CITY SUGGESTIONS
// =====================
let debounceTimer;

cityInput.addEventListener("input", () => {
  const typed = cityInput.value.trim();
  clearTimeout(debounceTimer);

  if (typed.length < 2) {
    suggestionsBox.style.display = "none";
    suggestionsBox.innerHTML = "";
    return;
  }

  debounceTimer = setTimeout(async () => {
    try {
      const response = await fetch(
        `https://wft-geo-db.p.rapidapi.com/v1/geo/cities?namePrefix=${typed}&limit=5&sort=-population&minPopulation=100000&languageCode=EN`,
        {
          headers: {
            "X-RapidAPI-Key": RAPID_API_KEY,
            "X-RapidAPI-Host": "wft-geo-db.p.rapidapi.com",
          },
        },
      );

      const data = await response.json();

      if (!data.data || data.data.length === 0) {
        suggestionsBox.style.display = "none";
        return;
      }

      suggestionsBox.innerHTML = data.data
        .map(
          (city) =>
            `<div class="suggestion-item">${city.name}, ${city.countryCode}</div>`,
        )
        .join("");

      suggestionsBox.style.display = "block";

      document.querySelectorAll(".suggestion-item").forEach((item) => {
        item.addEventListener("click", () => {
          const cityName = item.textContent.trim().split(",")[0].trim();
          cityInput.value = cityName;
          suggestionsBox.style.display = "none";
          suggestionsBox.innerHTML = "";
          showLoader();
          hideError();
          hideResults();
          fetchWeather(cityName);
        });
      });
    } catch (error) {
      console.error("Suggestion error:", error);
    }
  }, 400);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".input-wrapper")) {
    suggestionsBox.style.display = "none";
  }
});

// =====================
// HELPER FUNCTIONS
// =====================
function showLoader() {
  loader.style.display = "flex";
}
function hideLoader() {
  loader.style.display = "none";
}
function showError() {
  errorMsg.style.display = "block";
  hideLoader();
}
function hideError() {
  errorMsg.style.display = "none";
}
function showResults() {
  weatherResult.style.display = "block";
}
function hideResults() {
  weatherResult.style.display = "none";
}

// =====================
// ON PAGE LOAD
// =====================
window.addEventListener("load", () => {
  cityInput.value = "Karachi";
  fetchWeather("Karachi");
});
