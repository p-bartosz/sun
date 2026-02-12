import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  TextInput,
  Platform,
  ScrollView,
  Alert,
  StatusBar,
} from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import tzLookup from "tz-lookup";
import { MaterialIcons } from "@expo/vector-icons";

const STORAGE_KEYS = {
  LAST_SELECTION: "sunrise.lastSelection",
  FAVORITES: "sunrise.favorites",
  LANGUAGE: "sunrise.language",
};

const MAX_FAVORITES = 4;

const SUPPORTED_LANGUAGES = {
  en: "EN",
  pl: "PL",
  es: "ES",
};

const LANGUAGE_LOCALE = {
  en: "en-US",
  pl: "pl-PL",
  es: "es-ES",
};

const I18N = {
  en: {
    title: "Sunrise & Sunset",
    location: "Location",
    placeholder: "City or lat,lng",
    startTyping: "Start typing to search.",
    typeTwoLetters: "Type at least 2 letters.",
    coordsDetected: "Coordinates detected. Press Enter to load.",
    searching: "Searching...",
    noMatches: "No matches found.",
    searchUnavailable: "Search unavailable right now.",
    useCurrentLocation: "Use current location",
    helper: 'Examples: "Paris" or "40.7128, -74.0060". Press Enter to search.',
    fetching: "Fetching data...",
    tryAgain: "Try Again",
    date: "Date",
    timezone: "Timezone",
    local: "Local",
    sunrise: "Sunrise",
    sunset: "Sunset",
    addToFavorites: "Add to Favorites",
    savedToFavorites: "Saved to Favorites",
    favorites: (count, max) => `Favorites (${count}/${max})`,
    emptySlot: "Empty slot",
    currentLocation: "Current location",
    sunriseIn: (h, m) => `Sunrise in ${h}h ${m}m`,
    sunsetIn: (h, m) => `Sunset in ${h}h ${m}m`,
    nextEventUnknown: "Next event: --",
    enterLocation: "Enter a city or latitude/longitude.",
    locationDenied: "Location permission denied.",
    browserGeolocationUnavailable: "Browser geolocation is not available.",
    browserLocationDenied: "Location permission denied in browser.",
    cannotGetLocation: "Could not get location.",
    cannotUseManual: "Could not use manual location.",
    cannotFindLocation: "Could not find that location.",
    cannotLoadSunData: "Could not load sun data for that location.",
    alreadyInFavorites: "Location is already in favorites.",
    favoritesFull: "Favorites are full. Remove one before adding another.",
    removeFavoriteTitle: "Remove favorite?",
    removeFavoriteMessage: "Do you want to remove this location from favorites?",
    cancel: "Cancel",
    remove: "Remove",
  },
  pl: {
    title: "Wschod i Zachod Slonca",
    location: "Lokalizacja",
    placeholder: "Miasto lub szer,dlug",
    startTyping: "Zacznij pisac, aby wyszukac.",
    typeTwoLetters: "Wpisz co najmniej 2 litery.",
    coordsDetected: "Wykryto wspolrzedne. Nacisnij Enter, aby wczytac.",
    searching: "Wyszukiwanie...",
    noMatches: "Brak wynikow.",
    searchUnavailable: "Wyszukiwanie jest chwilowo niedostepne.",
    useCurrentLocation: "Uzyj biezacej lokalizacji",
    helper: 'Przyklady: "Paris" lub "40.7128, -74.0060". Nacisnij Enter, aby wyszukac.',
    fetching: "Pobieranie danych...",
    tryAgain: "Sprobuj ponownie",
    date: "Data",
    timezone: "Strefa czasowa",
    local: "Lokalna",
    sunrise: "Wschod",
    sunset: "Zachod",
    addToFavorites: "Dodaj do ulubionych",
    savedToFavorites: "Zapisano w ulubionych",
    favorites: (count, max) => `Ulubione (${count}/${max})`,
    emptySlot: "Puste miejsce",
    currentLocation: "Biezaca lokalizacja",
    sunriseIn: (h, m) => `Wschod za ${h}h ${m}m`,
    sunsetIn: (h, m) => `Zachod za ${h}h ${m}m`,
    nextEventUnknown: "Nastepne zdarzenie: --",
    enterLocation: "Podaj miasto lub wspolrzedne.",
    locationDenied: "Odmowa dostepu do lokalizacji.",
    browserGeolocationUnavailable: "Geolokalizacja przegladarki jest niedostepna.",
    browserLocationDenied: "Odmowa dostepu do lokalizacji w przegladarce.",
    cannotGetLocation: "Nie udalo sie pobrac lokalizacji.",
    cannotUseManual: "Nie udalo sie ustawic lokalizacji recznie.",
    cannotFindLocation: "Nie znaleziono lokalizacji.",
    cannotLoadSunData: "Nie udalo sie pobrac danych o sloncu dla tej lokalizacji.",
    alreadyInFavorites: "Ta lokalizacja jest juz w ulubionych.",
    favoritesFull: "Ulubione sa pelne. Usun jedna pozycje przed dodaniem kolejnej.",
    removeFavoriteTitle: "Usunac ulubione?",
    removeFavoriteMessage: "Czy chcesz usunac te lokalizacje z ulubionych?",
    cancel: "Anuluj",
    remove: "Usun",
  },
  es: {
    title: "Amanecer y Atardecer",
    location: "Ubicacion",
    placeholder: "Ciudad o lat,lng",
    startTyping: "Empieza a escribir para buscar.",
    typeTwoLetters: "Escribe al menos 2 letras.",
    coordsDetected: "Coordenadas detectadas. Pulsa Enter para cargar.",
    searching: "Buscando...",
    noMatches: "No se encontraron resultados.",
    searchUnavailable: "La busqueda no esta disponible ahora.",
    useCurrentLocation: "Usar ubicacion actual",
    helper: 'Ejemplos: "Paris" o "40.7128, -74.0060". Pulsa Enter para buscar.',
    fetching: "Cargando datos...",
    tryAgain: "Intentar de nuevo",
    date: "Fecha",
    timezone: "Zona horaria",
    local: "Local",
    sunrise: "Amanecer",
    sunset: "Atardecer",
    addToFavorites: "Agregar a favoritos",
    savedToFavorites: "Guardado en favoritos",
    favorites: (count, max) => `Favoritos (${count}/${max})`,
    emptySlot: "Espacio vacio",
    currentLocation: "Ubicacion actual",
    sunriseIn: (h, m) => `Amanecer en ${h}h ${m}m`,
    sunsetIn: (h, m) => `Atardecer en ${h}h ${m}m`,
    nextEventUnknown: "Siguiente evento: --",
    enterLocation: "Introduce una ciudad o latitud/longitud.",
    locationDenied: "Permiso de ubicacion denegado.",
    browserGeolocationUnavailable: "La geolocalizacion del navegador no esta disponible.",
    browserLocationDenied: "Permiso de ubicacion denegado en el navegador.",
    cannotGetLocation: "No se pudo obtener la ubicacion.",
    cannotUseManual: "No se pudo usar la ubicacion manual.",
    cannotFindLocation: "No se pudo encontrar esa ubicacion.",
    cannotLoadSunData: "No se pudieron cargar los datos solares para esa ubicacion.",
    alreadyInFavorites: "La ubicacion ya esta en favoritos.",
    favoritesFull: "Los favoritos estan llenos. Elimina uno antes de agregar otro.",
    removeFavoriteTitle: "Eliminar favorito?",
    removeFavoriteMessage: "Quieres eliminar esta ubicacion de favoritos?",
    cancel: "Cancelar",
    remove: "Eliminar",
  },
};

const DESKTOP_SIM_CITIES = [
  { id: "warsaw", label: "Warsaw, Poland", latitude: 52.2297, longitude: 21.0122 },
  { id: "paris", label: "Paris, France", latitude: 48.8566, longitude: 2.3522 },
  { id: "new-york", label: "New York, USA", latitude: 40.7128, longitude: -74.006 },
  { id: "tokyo", label: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503 },
  { id: "sydney", label: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093 },
  { id: "rio", label: "Rio de Janeiro, Brazil", latitude: -22.9068, longitude: -43.1729 },
  { id: "cape-town", label: "Cape Town, South Africa", latitude: -33.9249, longitude: 18.4241 },
  { id: "san-francisco", label: "San Francisco, USA", latitude: 37.7749, longitude: -122.4194 },
];

const locationKey = (latitude, longitude) =>
  `${Number(latitude).toFixed(4)},${Number(longitude).toFixed(4)}`;

export default function App() {
  const isWeb = Platform.OS === "web";

  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState(null);
  const [sunData, setSunData] = useState(null);
  const [error, setError] = useState(null);

  const [locationQuery, setLocationQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(false);
  const [language, setLanguage] = useState("en");

  const [activeLocation, setActiveLocation] = useState(null);
  const [favoriteLocations, setFavoriteLocations] = useState([]);
  const [favoriteSunData, setFavoriteSunData] = useState({});
  const [timeZone, setTimeZone] = useState("");
  const [clockTick, setClockTick] = useState(Date.now());

  const latestQueryRef = useRef("");
  const text = I18N[language] || I18N.en;
  const locale = LANGUAGE_LOCALE[language] || LANGUAGE_LOCALE.en;

  const parseLatLng = (text) => {
    const match = text
      .trim()
      .match(/^\s*(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\s*$/);
    if (!match) return null;

    const latitude = Number(match[1]);
    const longitude = Number(match[3]);

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;
    if (latitude < -90 || latitude > 90) return null;
    if (longitude < -180 || longitude > 180) return null;

    return { latitude, longitude };
  };

  const getTimeZoneForCoords = (latitude, longitude) => {
    try {
      return tzLookup(latitude, longitude);
    } catch (err) {
      return "";
    }
  };

  const normalizeLocation = (location) => {
    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);
    const normalizedTimeZone =
      location.timeZone || getTimeZoneForCoords(latitude, longitude);
    const label =
      (location.label || "").trim() || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

    return {
      key: location.key || locationKey(latitude, longitude),
      label,
      latitude,
      longitude,
      timeZone: normalizedTimeZone,
    };
  };

  const fetchSunData = async (latitude, longitude) => {
    const url = `https://api.sunrise-sunset.org/json?lat=${latitude}&lng=${longitude}&formatted=0`;
    const res = await fetch(url);
    const json = await res.json();

    if (json.status !== "OK") {
      throw new Error("Sunrise-sunset API returned non-OK status.");
    }

    return json.results;
  };

  const persistLastSelection = async (location) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SELECTION, JSON.stringify(location));
    } catch (err) {
      // Non-blocking persistence failure.
    }
  };

  const persistFavorites = async (nextFavorites) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(nextFavorites));
    } catch (err) {
      // Non-blocking persistence failure.
    }
  };

  const persistLanguage = async (nextLanguage) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, nextLanguage);
    } catch (err) {
      // Non-blocking persistence failure.
    }
  };

  const readStoredJson = async (key, fallback) => {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  };

  const getLocalCitySuggestions = (query) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    return DESKTOP_SIM_CITIES.filter((city) =>
      city.label.toLowerCase().includes(normalized)
    ).map((city) => ({
      key: locationKey(city.latitude, city.longitude),
      label: city.label,
      latitude: city.latitude,
      longitude: city.longitude,
      timeZone: getTimeZoneForCoords(city.latitude, city.longitude),
    }));
  };

  const mergeUniqueSuggestions = (baseList, incomingList) => {
    const seen = new Set(baseList.map((item) => item.key));
    const merged = [...baseList];

    incomingList.forEach((item) => {
      if (!seen.has(item.key)) {
        seen.add(item.key);
        merged.push(item);
      }
    });

    return merged.slice(0, 8);
  };

  const formatSuggestionLabel = (place) => {
    const parts = [];
    if (place.name) parts.push(place.name);
    if (place.city && place.city !== place.name) parts.push(place.city);
    if (place.region && place.region !== place.city) parts.push(place.region);
    if (place.country) parts.push(place.country);

    if (!parts.length) {
      return `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`;
    }

    return parts.join(", ");
  };

  const fetchRemoteSuggestions = async (query) => {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=8&language=${language}&format=json`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error("Remote geocoding failed.");
    }

    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];

    return results.map((item) => {
      const latitude = Number(item.latitude);
      const longitude = Number(item.longitude);
      const labelParts = [item.name, item.admin1, item.country].filter(Boolean);

      return {
        key: locationKey(latitude, longitude),
        label: labelParts.join(", "),
        latitude,
        longitude,
        timeZone: getTimeZoneForCoords(latitude, longitude),
      };
    });
  };

  const loadFromLocation = async (location, options = {}) => {
    const { persist = true } = options;
    const normalized = normalizeLocation(location);
    const isSameActiveLocation =
      activeLocation?.key === normalized.key && Boolean(sunData);

    if (isSameActiveLocation) {
      setError(null);
      setSuggestionsEnabled(false);
      setSuggestions([]);
      setSuggestionsError("");
      setLocationQuery(normalized.label);
      return;
    }

    setLoading(true);
    setError(null);
    setSunData(null);
    setSuggestionsEnabled(false);
    setSuggestions([]);
    setSuggestionsError("");

    try {
      setActiveLocation(normalized);
      setCoords({ latitude: normalized.latitude, longitude: normalized.longitude });
      setTimeZone(normalized.timeZone);
      setLocationQuery(normalized.label);

      const results = await fetchSunData(normalized.latitude, normalized.longitude);
      setSunData(results);

      if (persist) {
        await persistLastSelection(normalized);
      }
    } catch (err) {
      setError(err.message || text.cannotLoadSunData);
    } finally {
      setLoading(false);
    }
  };

  const refreshFavoriteSunData = async (favorites) => {
    const updates = {};

    await Promise.all(
      favorites.map(async (favorite) => {
        try {
          updates[favorite.key] = await fetchSunData(
            favorite.latitude,
            favorite.longitude
          );
        } catch (err) {
          // Keep existing cache for this favorite.
        }
      })
    );

    if (Object.keys(updates).length) {
      setFavoriteSunData((prev) => ({ ...prev, ...updates }));
    }
  };

  const getBrowserCoordinates = async () =>
    new Promise((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error(text.browserGeolocationUnavailable));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => {
          reject(new Error(text.browserLocationDenied));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
      );
    });

  const getLocationAndLoad = async () => {
    try {
      if (isWeb) {
        const webCoords = await getBrowserCoordinates();
        await loadFromLocation({
          ...webCoords,
          label: text.currentLocation,
        });
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error(text.locationDenied);
      }

      const loc = await Location.getCurrentPositionAsync({});
      await loadFromLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        label: text.currentLocation,
      });
    } catch (err) {
      setError(err.message || text.cannotGetLocation);
    }
  };

  const loadSuggestions = async (query) => {
    try {
      setSuggestionsLoading(true);
      setSuggestionsError("");

      let finalResults = getLocalCitySuggestions(query);

      if (!isWeb) {
        const nativeResults = await Location.geocodeAsync(query);
        const nativeMapped = nativeResults.slice(0, 8).map((place) => {
          const latitude = Number(place.latitude);
          const longitude = Number(place.longitude);
          return {
            key: locationKey(latitude, longitude),
            label: formatSuggestionLabel(place),
            latitude,
            longitude,
            timeZone: getTimeZoneForCoords(latitude, longitude),
          };
        });
        finalResults = mergeUniqueSuggestions(finalResults, nativeMapped);
      }

      if (finalResults.length < 8) {
        const remoteResults = await fetchRemoteSuggestions(query);
        finalResults = mergeUniqueSuggestions(finalResults, remoteResults);
      }

      if (latestQueryRef.current !== query) {
        return;
      }

      setSuggestions(finalResults);
      if (!finalResults.length) {
        setSuggestionsError(text.noMatches);
      }
    } catch (err) {
      try {
        const fallback = mergeUniqueSuggestions(
          getLocalCitySuggestions(query),
          await fetchRemoteSuggestions(query)
        );

        if (latestQueryRef.current !== query) {
          return;
        }

        setSuggestions(fallback);
        setSuggestionsError(fallback.length ? "" : text.noMatches);
      } catch (fallbackErr) {
        if (latestQueryRef.current !== query) {
          return;
        }

        const localFallback = getLocalCitySuggestions(query);
        setSuggestions(localFallback);
        setSuggestionsError(localFallback.length ? "" : text.noMatches);
      }
    } finally {
      if (latestQueryRef.current === query) {
        setSuggestionsLoading(false);
      }
    }
  };

  const handleSuggestionSelect = async (item) => {
    await loadFromLocation(item);
  };

  const getManualLocation = async () => {
    try {
      const query = locationQuery.trim();
      if (!query) {
        throw new Error(text.enterLocation);
      }

      const coordsFromText = parseLatLng(query);
      if (coordsFromText) {
        await loadFromLocation({ ...coordsFromText, label: query });
        return;
      }

      let manualCandidates = getLocalCitySuggestions(query);

      if (!manualCandidates.length && !isWeb) {
        const nativeResults = await Location.geocodeAsync(query);
        manualCandidates = nativeResults.map((place) => {
          const latitude = Number(place.latitude);
          const longitude = Number(place.longitude);
          return {
            key: locationKey(latitude, longitude),
            label: formatSuggestionLabel(place),
            latitude,
            longitude,
            timeZone: getTimeZoneForCoords(latitude, longitude),
          };
        });
      }

      if (!manualCandidates.length) {
        manualCandidates = await fetchRemoteSuggestions(query);
      }

      if (!manualCandidates.length) {
        throw new Error(text.cannotFindLocation);
      }

      await loadFromLocation(manualCandidates[0]);
    } catch (err) {
      setError(err.message || text.cannotUseManual);
    }
  };

  const removeFavorite = async (favoriteKey) => {
    const nextFavorites = favoriteLocations.filter((item) => item.key !== favoriteKey);
    setFavoriteLocations(nextFavorites);
    await persistFavorites(nextFavorites);
  };

  const requestRemoveFavorite = (favoriteKey) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const confirmed = window.confirm(text.removeFavoriteMessage);
      if (confirmed) {
        removeFavorite(favoriteKey);
      }
      return;
    }

    Alert.alert(text.removeFavoriteTitle, text.removeFavoriteMessage, [
      { text: text.cancel, style: "cancel" },
      {
        text: text.remove,
        style: "destructive",
        onPress: () => {
          removeFavorite(favoriteKey);
        },
      },
    ]);
  };

  const addActiveToFavorites = async () => {
    if (!activeLocation || !sunData) return;

    if (favoriteLocations.some((item) => item.key === activeLocation.key)) {
      setError(text.alreadyInFavorites);
      return;
    }

    if (favoriteLocations.length >= MAX_FAVORITES) {
      setError(text.favoritesFull);
      return;
    }

    const nextFavorites = [activeLocation, ...favoriteLocations].slice(0, MAX_FAVORITES);
    setFavoriteLocations(nextFavorites);
    setFavoriteSunData((prev) => ({ ...prev, [activeLocation.key]: sunData }));
    await persistFavorites(nextFavorites);
  };

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const storedLanguage = await AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE);
      if (active && storedLanguage && SUPPORTED_LANGUAGES[storedLanguage]) {
        setLanguage(storedLanguage);
      }

      const storedFavoritesRaw = await readStoredJson(STORAGE_KEYS.FAVORITES, []);
      const storedFavorites = Array.isArray(storedFavoritesRaw)
        ? storedFavoritesRaw.slice(0, MAX_FAVORITES).map(normalizeLocation)
        : [];

      if (!active) return;

      setFavoriteLocations(storedFavorites);
      if (storedFavorites.length) {
        refreshFavoriteSunData(storedFavorites);
      }

      const storedLastRaw = await readStoredJson(STORAGE_KEYS.LAST_SELECTION, null);
      const storedLast = storedLastRaw ? normalizeLocation(storedLastRaw) : null;

      if (!active) return;

      if (storedLast) {
        await loadFromLocation(storedLast, { persist: false });
        return;
      }

      if (isWeb) {
        const defaultCity = normalizeLocation(DESKTOP_SIM_CITIES[0]);
        await loadFromLocation(defaultCity, { persist: false });
        return;
      }

      await getLocationAndLoad();
    };

    bootstrap();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setClockTick(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!suggestionsEnabled) {
      return undefined;
    }

    const query = locationQuery.trim();
    if (query.length < 2 || parseLatLng(query)) {
      setSuggestions([]);
      setSuggestionsError("");
      setSuggestionsLoading(false);
      return undefined;
    }

    let isActive = true;
    const handle = setTimeout(() => {
      if (isActive) {
        latestQueryRef.current = query;
        loadSuggestions(query);
      }
    }, 350);

    return () => {
      isActive = false;
      clearTimeout(handle);
    };
  }, [locationQuery, suggestionsEnabled]);

  const nowDate = useMemo(() => new Date(clockTick), [clockTick]);

  const formatTimeForZone = (dateInput, zone) => {
    if (!dateInput) return "--";
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);

    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: zone || undefined,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date);
    } catch (err) {
      return "--";
    }
  };

  const formatDateForZone = (dateInput, zone) => {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);

    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: zone || undefined,
        weekday: "long",
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(date);
    } catch (err) {
      return "--";
    }
  };

  const nextSunEventLabel = (sunInfo) => {
    if (!sunInfo?.sunrise || !sunInfo?.sunset) return text.nextEventUnknown;

    try {
      const now = nowDate;
      const sunrise = new Date(sunInfo.sunrise);
      const sunset = new Date(sunInfo.sunset);

      if (
        Number.isNaN(now.getTime()) ||
        Number.isNaN(sunrise.getTime()) ||
        Number.isNaN(sunset.getTime())
      ) {
        return text.nextEventUnknown;
      }

      let nextEvent = "sunrise";
      let targetDate = sunrise;
      if (now >= sunrise && now < sunset) {
        nextEvent = "sunset";
        targetDate = sunset;
      } else if (now >= sunset) {
        nextEvent = "sunrise";
        targetDate = new Date(sunrise.getTime() + 24 * 60 * 60 * 1000);
      }

      const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
      if (Number.isNaN(diffMs)) {
        return text.nextEventUnknown;
      }
      const hours = Math.floor(diffMs / (60 * 60 * 1000));
      const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));
      return nextEvent === "sunrise"
        ? text.sunriseIn(hours, minutes)
        : text.sunsetIn(hours, minutes);
    } catch (err) {
      return text.nextEventUnknown;
    }
  };

  const deviceTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (err) {
      return "";
    }
  }, []);

  const activeTimeZone = timeZone || deviceTimeZone;
  const queryTrimmed = locationQuery.trim();
  const isLatLngQuery = Boolean(parseLatLng(queryTrimmed));
  const showSuggestionsPanel = suggestionsEnabled;
  const activeIsFavorite = Boolean(
    activeLocation && favoriteLocations.some((item) => item.key === activeLocation.key)
  );

  const renderFavoriteCard = (favorite) => {
    const favoriteZone = favorite.timeZone || deviceTimeZone;
    const cachedSun = favoriteSunData[favorite.key];

    return (
      <Pressable
        style={styles.favoriteCard}
        key={favorite.key}
        onPress={() => loadFromLocation(favorite)}
      >
        <View style={styles.favoriteHeaderRow}>
          <Text style={styles.favoriteCity} numberOfLines={1}>
            {favorite.label}
          </Text>
          <Pressable
            onPress={(event) => {
              event?.stopPropagation?.();
              requestRemoveFavorite(favorite.key);
            }}
          >
            <Text style={styles.favoriteRemove}>×</Text>
          </Pressable>
        </View>

        <Text style={styles.favoriteTime}>{formatTimeForZone(nowDate, favoriteZone)}</Text>

        <Text style={styles.favoriteLine}>
          {text.sunrise}: {formatTimeForZone(cachedSun?.sunrise, favoriteZone)}
        </Text>
        <Text style={styles.favoriteLine}>
          {text.sunset}: {formatTimeForZone(cachedSun?.sunset, favoriteZone)}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{text.title}</Text>

        <View style={styles.languageSwitch}>
          {Object.entries(SUPPORTED_LANGUAGES).map(([code, label]) => (
            <Pressable
              key={code}
              style={[
                styles.languageChip,
                language === code && styles.languageChipActive,
              ]}
              onPress={() => {
                setLanguage(code);
                persistLanguage(code);
              }}
            >
              <Text
                style={[
                  styles.languageChipText,
                  language === code && styles.languageChipTextActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.inputCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{text.location}</Text>
            <Pressable
              style={styles.gpsIconButton}
              onPress={getLocationAndLoad}
              accessibilityRole="button"
              accessibilityLabel={text.useCurrentLocation}
            >
              <MaterialIcons name="place" size={18} color="#F5F8FF" />
            </Pressable>
          </View>
          <TextInput
            style={styles.input}
            placeholder={text.placeholder}
            placeholderTextColor="#8D96A5"
            value={locationQuery}
            onChangeText={(text) => {
              const trimmed = text.trim();
              setLocationQuery(text);
              setSuggestionsEnabled(true);
              setSuggestionsError("");
              setError(null);
              latestQueryRef.current = trimmed;

              if (trimmed.length >= 2 && !parseLatLng(trimmed)) {
                setSuggestionsLoading(true);
              } else {
                setSuggestionsLoading(false);
              }
            }}
            autoCapitalize="words"
            autoCorrect={false}
            onSubmitEditing={getManualLocation}
            returnKeyType="search"
          />

          {showSuggestionsPanel && (
            <View style={styles.suggestions}>
              {queryTrimmed.length === 0 && (
                <Text style={styles.suggestionHint}>{text.startTyping}</Text>
              )}
              {queryTrimmed.length > 0 && queryTrimmed.length < 2 && !isLatLngQuery && (
                <Text style={styles.suggestionHint}>{text.typeTwoLetters}</Text>
              )}
              {isLatLngQuery && (
                <Text style={styles.suggestionHint}>{text.coordsDetected}</Text>
              )}
              {suggestionsLoading && <Text style={styles.suggestionHint}>{text.searching}</Text>}
              {!suggestionsLoading && suggestionsError ? (
                <Text style={styles.suggestionHint}>{suggestionsError}</Text>
              ) : null}

              {suggestions.map((item, index) => (
                <Pressable
                  key={`${item.key}-${index}`}
                  style={[
                    styles.suggestionItem,
                    index === suggestions.length - 1 && styles.suggestionItemLast,
                  ]}
                  onPress={() => handleSuggestionSelect(item)}
                >
                  <Text style={styles.suggestionText}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.helper}>{text.helper}</Text>
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#D4E2FF" />
            <Text style={styles.subtle}>{text.fetching}</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={[styles.button, styles.buttonStandalone]} onPress={getLocationAndLoad}>
              <Text style={styles.buttonText}>{text.tryAgain}</Text>
            </Pressable>
          </View>
        )}

        {!loading && !error && sunData && activeLocation && (
          <View style={styles.currentCard}>
            <View style={styles.currentHeaderRow}>
              <Text style={styles.currentTitle} numberOfLines={1}>
                {activeLocation.label}
              </Text>
              <Text style={styles.currentTime}>{formatTimeForZone(nowDate, activeTimeZone)}</Text>
            </View>

            <Text style={styles.currentMeta}>{text.date}: {formatDateForZone(nowDate, activeTimeZone)}</Text>
            <Text style={styles.currentMeta}>{text.timezone}: {activeTimeZone || text.local}</Text>

            <Text style={styles.currentLine}>
              {text.sunrise}: {formatTimeForZone(sunData.sunrise, activeTimeZone)}
            </Text>
            <Text style={styles.currentLine}>
              {text.sunset}: {formatTimeForZone(sunData.sunset, activeTimeZone)}
            </Text>
            <Text style={styles.currentNextEvent}>
              {nextSunEventLabel(sunData)}
            </Text>

            {coords && (
              <Text style={styles.coords}>
                {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
              </Text>
            )}

            <Pressable
              style={[styles.button, styles.favoriteAction, activeIsFavorite && styles.buttonDisabled]}
              onPress={addActiveToFavorites}
              disabled={activeIsFavorite}
            >
              <Text style={styles.buttonText}>
                {activeIsFavorite ? text.savedToFavorites : text.addToFavorites}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.favoritesSection}>
          <Text style={styles.favoritesTitle}>
            {text.favorites(favoriteLocations.length, MAX_FAVORITES)}
          </Text>
          <View style={styles.favoriteGrid}>
            {favoriteLocations.map(renderFavoriteCard)}
            {Array.from({ length: MAX_FAVORITES - favoriteLocations.length }).map((_, index) => (
              <View style={styles.favoritePlaceholder} key={`slot-${index}`}>
                <Text style={styles.favoritePlaceholderText}>{text.emptySlot}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#111317",
  },
  container: {
    padding: 20,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 14 : 28,
    paddingBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#F4F7FF",
    marginBottom: 18,
  },
  languageSwitch: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  languageChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A4554",
    backgroundColor: "#1A1F26",
  },
  languageChipActive: {
    borderColor: "#4B75D3",
    backgroundColor: "#2C64D7",
  },
  languageChipText: {
    color: "#C7D4EA",
    fontSize: 12,
    fontWeight: "600",
  },
  languageChipTextActive: {
    color: "#FFFFFF",
  },
  inputCard: {
    backgroundColor: "#1E232B",
    borderColor: "#2B323D",
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#DCE7FF",
    fontSize: 14,
    fontWeight: "600",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  gpsIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2C64D7",
  },
  input: {
    borderWidth: 1,
    borderColor: "#3A4554",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: "#171C23",
    color: "#F4F7FF",
  },
  suggestions: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#344154",
    borderRadius: 10,
    backgroundColor: "#171C23",
    maxHeight: 220,
    overflow: "hidden",
  },
  suggestionItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#2A3341",
  },
  suggestionItemLast: {
    borderBottomWidth: 0,
  },
  suggestionText: {
    color: "#EDF3FF",
    fontSize: 14,
  },
  suggestionHint: {
    color: "#93A3BC",
    fontSize: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 4,
  },
  button: {
    backgroundColor: "#2C64D7",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  buttonText: {
    color: "#F5F8FF",
    fontWeight: "600",
    fontSize: 14,
  },
  buttonStandalone: {
    marginTop: 10,
    flex: 0,
    alignSelf: "stretch",
  },
  buttonDisabled: {
    backgroundColor: "#3E4A60",
  },
  helper: {
    marginTop: 8,
    color: "#96A2B7",
    fontSize: 12,
  },
  center: {
    alignItems: "center",
    gap: 12,
    marginVertical: 16,
  },
  subtle: {
    color: "#9EB0CC",
  },
  error: {
    color: "#FF8E8E",
    textAlign: "center",
    fontSize: 15,
  },
  currentCard: {
    backgroundColor: "#1E232B",
    borderColor: "#2B323D",
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
  },
  currentHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    gap: 8,
  },
  currentTitle: {
    flex: 1,
    color: "#F4F7FF",
    fontSize: 20,
    fontWeight: "700",
  },
  currentTime: {
    color: "#DCE7FF",
    fontSize: 22,
    fontWeight: "700",
  },
  currentMeta: {
    color: "#A6B6D0",
    fontSize: 12,
    marginBottom: 2,
  },
  currentLine: {
    color: "#EAF0FF",
    fontSize: 17,
    marginTop: 8,
    fontWeight: "600",
  },
  currentNextEvent: {
    color: "#B8C8E4",
    fontSize: 13,
    marginTop: 6,
  },
  coords: {
    marginTop: 10,
    color: "#93A3BC",
    fontSize: 12,
  },
  favoriteAction: {
    marginTop: 14,
  },
  favoritesSection: {
    marginTop: 4,
  },
  favoritesTitle: {
    color: "#DCE7FF",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
  },
  favoriteGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "flex-start",
  },
  favoriteCard: {
    width: "48%",
    backgroundColor: "#272A31",
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: "#353A44",
    alignSelf: "flex-start",
  },
  favoriteHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  favoriteCity: {
    flex: 1,
    color: "#F3F6FF",
    fontSize: 14,
    fontWeight: "700",
  },
  favoriteRemove: {
    color: "#C0CADB",
    fontSize: 16,
    lineHeight: 16,
    paddingHorizontal: 4,
  },
  favoriteTime: {
    color: "#F5F8FF",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  favoriteLine: {
    color: "#D7DFEF",
    fontSize: 12,
    marginTop: 2,
  },
  favoritePlaceholder: {
    width: "48%",
    minHeight: 86,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2B323D",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#171B22",
  },
  favoritePlaceholderText: {
    color: "#71829E",
    fontSize: 13,
  },
});
