import React, { useState, useEffect } from 'react';

// --- Komponen Pendukung ---
const Spinner = () => (
  <div style={styles.spinnerContainer}>
    <div style={styles.spinner}></div>
  </div>
);

const ForecastCard = ({ data, unit }) => {
  const date = new Date(data.dt_txt).toLocaleDateString('id-ID', { weekday: 'short' });
  const temp = unit === 'C' ? data.main.temp : (data.main.temp * 9) / 5 + 32;

  return (
    <div style={styles.forecastCard}>
      <p style={{ margin: 0, fontWeight: 'bold' }}>{date}</p>
      <img
        src={`https://openweathermap.org/img/wn/${data.weather[0].icon}.png`}
        alt="icon"
        style={{ width: '50px' }}
      />
      <p style={{ margin: 0 }}>{Math.round(temp)}°</p>
    </div>
  );
};

// --- Komponen Utama ---
export default function App() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState('C');

  // Mengambil API Key (Bisa pakai import.meta.env untuk Vite)
  const API_KEY = import.meta.env.VITE_WEATHER_API_KEY || '88b8c5496a21b9eef64d1a426847d51f';

  useEffect(() => {
    const savedHistory = localStorage.getItem('weatherHistory');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        () => {
          setError('Izin lokasi ditolak. Silakan cari kota secara manual.');
        }
      );
    }
  }, []);

  const saveToHistory = (cityName) => {
    let updatedHistory = [cityName, ...history.filter(c => c.toLowerCase() !== cityName.toLowerCase())];
    updatedHistory = updatedHistory.slice(0, 3);
    setHistory(updatedHistory);
    localStorage.setItem('weatherHistory', JSON.stringify(updatedHistory));
  };

  const fetchWeather = async (query, isCoords = false) => {
    setLoading(true);
    setError('');
    try {
      const weatherUrl = isCoords
        ? `https://api.openweathermap.org/data/2.5/weather?${query}&appid=${API_KEY}&units=metric&lang=id`
        : `https://api.openweathermap.org/data/2.5/weather?q=${query}&appid=${API_KEY}&units=metric&lang=id`;
      
      const forecastUrl = isCoords
        ? `https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${API_KEY}&units=metric&lang=id`
        : `https://api.openweathermap.org/data/2.5/forecast?q=${query}&appid=${API_KEY}&units=metric&lang=id`;

      const [weatherRes, forecastRes] = await Promise.all([
        fetch(weatherUrl),
        fetch(forecastUrl)
      ]);

      if (!weatherRes.ok) throw new Error('Kota tidak ditemukan.');

      const weatherData = await weatherRes.json();
      const forecastData = await forecastRes.json();

      setWeather(weatherData);
      
      const dailyForecast = forecastData.list.filter(item => item.dt_txt.includes('12:00:00'));
      setForecast(dailyForecast);
      
      if (!isCoords) saveToHistory(weatherData.name);
      setCity('');
    } catch (err) {
      setError(err.message);
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = (lat, lon) => {
    fetchWeather(`lat=${lat}&lon=${lon}`, true);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (city.trim()) fetchWeather(city);
  };

  const toggleUnit = () => setUnit(unit === 'C' ? 'F' : 'C');

  const getBackground = () => {
    if (!weather) return 'linear-gradient(135deg, #8BC6EC 0%, #9599E2 100%)';
    const main = weather.weather[0].main.toLowerCase();
    if (main.includes('rain') || main.includes('drizzle')) return 'linear-gradient(135deg, #4b6cb7 0%, #182848 100%)';
    if (main.includes('cloud')) return 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)';
    if (main.includes('clear')) return 'linear-gradient(135deg, #56CCF2 0%, #2F80ED 100%)';
    return 'linear-gradient(135deg, #8BC6EC 0%, #9599E2 100%)';
  };

  const displayTemp = weather 
    ? (unit === 'C' ? weather.main.temp : (weather.main.temp * 9) / 5 + 32)
    : 0;

  return (
    <div style={{ ...styles.container, background: getBackground() }}>
      <div style={styles.card}>
        
        <form onSubmit={handleSearch} style={styles.form}>
          <input
            type="text"
            placeholder="Cari kota..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            style={styles.input}
          />
          <button type="submit" style={styles.button} disabled={loading}>
            🔍
          </button>
        </form>

        {history.length > 0 && (
          <div style={styles.historyContainer}>
            {history.map((h, idx) => (
              <span key={idx} onClick={() => fetchWeather(h)} style={styles.historyTag}>
                {h}
              </span>
            ))}
          </div>
        )}

        {error && <p style={styles.error}>{error}</p>}
        {loading && <Spinner />}

        {!loading && weather && (
          <div style={{ animation: 'fadeIn 0.5s ease-in-out' }}>
            <div style={styles.headerRow}>
              <h3 style={styles.cityName}>{weather.name}, {weather.sys.country}</h3>
              <button onClick={toggleUnit} style={styles.toggleBtn}>°{unit}</button>
            </div>
            <p style={styles.date}>{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            
            <div style={styles.tempContainer}>
              <img 
                src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`} 
                alt="Ikon Cuaca" 
                style={styles.weatherIcon}
              />
              <h1 style={styles.temperature}>{Math.round(displayTemp)}°</h1>
            </div>
            
            <p style={styles.description}>{weather.weather[0].description}</p>
            
            <div style={styles.details}>
              <div style={styles.detailBox}>
                <span>💧</span> <strong>{weather.main.humidity}%</strong>
              </div>
              <div style={styles.detailBox}>
                <span>💨</span> <strong>{weather.wind.speed} m/s</strong>
              </div>
            </div>

            {forecast.length > 0 && (
              <div style={styles.forecastContainer}>
                <h4 style={styles.forecastTitle}>Ramalan Mendatang</h4>
                <div style={styles.forecastScroll}>
                  {forecast.map((item, idx) => (
                    <ForecastCard key={idx} data={item} unit={unit} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// --- Objek Styling ---
const styles = {
  container: {
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    minHeight: '100vh', fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    padding: '20px', transition: 'background 0.8s ease'
  },
  card: {
    background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)', padding: '2rem', borderRadius: '24px',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)', border: '1px solid rgba(255, 255, 255, 0.4)',
    width: '100%', maxWidth: '450px', color: '#333'
  },
  form: { display: 'flex', gap: '10px', marginBottom: '15px' },
  input: {
    flex: 1, padding: '12px 16px', borderRadius: '12px',
    border: '1px solid #e2e8f0', fontSize: '1rem', outline: 'none',
    backgroundColor: 'rgba(255, 255, 255, 0.9)'
  },
  button: {
    padding: '12px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer',
    fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
  },
  historyContainer: { display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' },
  historyTag: {
    padding: '4px 12px', backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: '20px', fontSize: '0.8rem', cursor: 'pointer',
    border: '1px solid #cbd5e0', transition: 'all 0.2s'
  },
  error: { backgroundColor: '#fed7d7', color: '#c53030', padding: '10px', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center' },
  spinnerContainer: { display: 'flex', justifyContent: 'center', margin: '20px 0' },
  spinner: { width: '40px', height: '40px', border: '4px solid rgba(0,0,0,0.1)', borderTop: '4px solid #667eea', borderRadius: '50%', animation: 'spin 1s linear infinite' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  cityName: { margin: '0', fontSize: '1.8rem', color: '#1a202c' },
  toggleBtn: {
    padding: '6px 12px', borderRadius: '20px', border: 'none',
    backgroundColor: '#edf2f7', cursor: 'pointer', fontWeight: 'bold', color: '#4a5568'
  },
  date: { margin: '5px 0 0 0', color: '#718096', fontSize: '0.9rem' },
  tempContainer: { display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '10px 0' },
  weatherIcon: { width: '120px', height: '120px', filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.1))' },
  temperature: { fontSize: '4.5rem', fontWeight: '800', margin: '0', color: '#2d3748', letterSpacing: '-2px' },
  description: { textTransform: 'capitalize', fontSize: '1.3rem', fontWeight: '500', color: '#4a5568', margin: '0 0 24px 0', textAlign: 'center' },
  details: { display: 'flex', justifyContent: 'space-between', gap: '15px', marginBottom: '20px' },
  detailBox: {
    flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.6)', padding: '12px',
    borderRadius: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px'
  },
  forecastContainer: { borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '15px' },
  forecastTitle: { margin: '0 0 10px 0', fontSize: '1rem', color: '#4a5568' },
  forecastScroll: { display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' },
  forecastCard: {
    minWidth: '80px', backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: '12px', padding: '10px', display: 'flex',
    flexDirection: 'column', alignItems: 'center', fontSize: '0.9rem'
  }
};