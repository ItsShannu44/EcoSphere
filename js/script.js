/* =====================================================================
   ECOSPHERE — LIVE API + ACTIONABLE REDUCTION INSIGHTS
   ===================================================================== */

const CIRCUMFERENCE = 2 * Math.PI * 52; // r = 52 in ring SVGs

document.addEventListener('DOMContentLoaded', () => {

  console.log('🌍 EcoSphere initializing...');

  /* =================================================================
     AOS INIT
  ================================================================= */
  if (window.AOS) {
    AOS.init({
      duration: 800,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60
    });
    console.log('✅ AOS animations initialized');
  }

  /* =================================================================
     NAV
  ================================================================= */
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const navMobile = document.getElementById('navMobile');

  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (burger && navMobile) {
    burger.addEventListener('click', () => {
      navMobile.classList.toggle('is-open');
      burger.classList.toggle('is-open');
    });
    navMobile.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navMobile.classList.remove('is-open');
        burger.classList.remove('is-open');
      });
    });
  }

  /* =================================================================
     MOUSE SPOTLIGHT
  ================================================================= */
  const spotlight = document.getElementById('spotlight');
  if (spotlight) {
    let rafId = null;
    window.addEventListener('mousemove', (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        spotlight.style.setProperty('--mx', (e.clientX / window.innerWidth * 100) + '%');
        spotlight.style.setProperty('--my', (e.clientY / window.innerHeight * 100) + '%');
        rafId = null;
      });
    });
  }

  /* =================================================================
     TWEEN HELPERS
  ================================================================= */
  function tween(from, to, duration, onUpdate, onDone) {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      onUpdate(current);
      if (progress < 1) requestAnimationFrame(frame);
      else if (onDone) onDone();
    }
    requestAnimationFrame(frame);
  }

  function formatCounterValue(target, decimals) {
    return decimals > 0 ? target.toFixed(decimals) : Math.round(target).toLocaleString();
  }

  function tweenCounter(el, from, to, decimals = 0, duration = 1200) {
    tween(from, to, duration, (val) => {
      el.textContent = formatCounterValue(val, decimals);
    }, () => {
      el.textContent = formatCounterValue(to, decimals);
    });
  }

  function animateRing(ringEl, value, max, duration = 1400) {
    const progress = ringEl.querySelector('.ring__progress');
    if (!progress) return;
    const targetOffset = CIRCUMFERENCE - (Math.min(value, max) / max) * CIRCUMFERENCE;
    const currentOffset = parseFloat(progress.style.strokeDashoffset) || CIRCUMFERENCE;
    tween(currentOffset, targetOffset, duration, (val) => {
      progress.style.strokeDashoffset = `${val}`;
    });
  }

  function flashElement(el) {
    if (!el) return;
    el.classList.remove('value-flash');
    requestAnimationFrame(() => {
      el.classList.add('value-flash');
      setTimeout(() => el.classList.remove('value-flash'), 900);
    });
  }

  /* =================================================================
     RINGS INIT
  ================================================================= */
  document.querySelectorAll('[data-ring]').forEach(ring => {
    const progress = ring.querySelector('.ring__progress');
    const color = ring.dataset.color;
    if (color) ring.style.setProperty('--ring-color', color);
    if (progress) {
      progress.style.strokeDasharray = `${CIRCUMFERENCE}`;
      progress.style.strokeDashoffset = `${CIRCUMFERENCE}`;
    }
  });
  console.log(`🔗 Rings initialized`);

  /* =================================================================
     INTERSECTION OBSERVER
  ================================================================= */
  const counters = document.querySelectorAll('.counter');
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.classList.contains('counter')) {
        const target = parseFloat(el.dataset.target) || 0;
        const decimals = (el.dataset.target || '').includes('.') ? 1 : 0;
        tweenCounter(el, 0, target, decimals, 1600);
      }
      if (el.hasAttribute('data-ring')) {
        const value = parseFloat(el.dataset.value) || 0;
        const max = parseFloat(el.dataset.max) || 100;
        animateRing(el, value, max, 1600);
      }
      if (el.classList.contains('challenge-card__bar')) {
        el.classList.add('in-view');
      }
      obs.unobserve(el);
    });
  }, { threshold: 0.35 });

  counters.forEach(el => revealObserver.observe(el));
  document.querySelectorAll('[data-ring]').forEach(el => revealObserver.observe(el));
  document.querySelectorAll('.challenge-card__bar').forEach(el => revealObserver.observe(el));

  /* =================================================================
     API CONFIG
  ================================================================= */
  const WEATHER_CONFIG = {
    apiKey: 'bd5e378503939ddaee76f12ad7a97608',
    city: 'Bengaluru',
    country: 'IN',
    units: 'metric',
    updateInterval: 300000,
  };

  /* =================================================================
     API FETCH
  ================================================================= */
  async function fetchWeatherData() {
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${WEATHER_CONFIG.city},${WEATHER_CONFIG.country}&units=${WEATHER_CONFIG.units}&appid=${WEATHER_CONFIG.apiKey}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ Weather API:', error.message);
      return null;
    }
  }

  async function fetchAirPollution(lat, lon) {
    try {
      const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${WEATHER_CONFIG.apiKey}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ Air Pollution API:', error.message);
      return null;
    }
  }

  /* =================================================================
     DATA PROCESSING
  ================================================================= */
  function calculateAQI(pm25, pm10) {
    const pm25BP = [
      { low: 0, high: 12, aqiLow: 0, aqiHigh: 50 },
      { low: 12.1, high: 35.4, aqiLow: 51, aqiHigh: 100 },
      { low: 35.5, high: 55.4, aqiLow: 101, aqiHigh: 150 },
      { low: 55.5, high: 150.4, aqiLow: 151, aqiHigh: 200 },
      { low: 150.5, high: 250.4, aqiLow: 201, aqiHigh: 300 },
      { low: 250.5, high: 500.4, aqiLow: 301, aqiHigh: 500 },
    ];
    const pm10BP = [
      { low: 0, high: 54, aqiLow: 0, aqiHigh: 50 },
      { low: 55, high: 154, aqiLow: 51, aqiHigh: 100 },
      { low: 155, high: 254, aqiLow: 101, aqiHigh: 150 },
      { low: 255, high: 354, aqiLow: 151, aqiHigh: 200 },
      { low: 355, high: 424, aqiLow: 201, aqiHigh: 300 },
      { low: 425, high: 604, aqiLow: 301, aqiHigh: 500 },
    ];
    function calc(val, bp) {
      for (const b of bp) if (val >= b.low && val <= b.high) return Math.round(((b.aqiHigh - b.aqiLow) / (b.high - b.low)) * (val - b.low) + b.aqiLow);
      return bp[bp.length - 1].aqiHigh;
    }
    return Math.max(calc(pm25, pm25BP), calc(pm10, pm10BP));
  }

  function getAQIStatus(aqi) {
    if (aqi <= 50) return { status: 'Good', className: 'status-pill--good', color: 'var(--c-mint)' };
    if (aqi <= 100) return { status: 'Moderate', className: 'status-pill--ok', color: 'var(--c-sky)' };
    if (aqi <= 150) return { status: 'Unhealthy', className: 'status-pill--warn', color: 'var(--c-amber)' };
    return { status: 'Hazardous', className: 'status-pill--bad', color: '#FF5555' };
  }

  function calculateRenewableEnergy(cloudiness, windSpeed, temp) {
    const solarPotential = Math.max(0, 100 - cloudiness * 1.2);
    const windPotential = Math.min(100, windSpeed * 8);
    let renewable = (solarPotential * 0.6 + windPotential * 0.4);
    if (temp > 35) renewable *= 0.9;
    return Math.min(100, Math.max(15, Math.round(renewable)));
  }

  function calculateWaterMetrics(humidity, hasRain) {
    let rate = 68;
    if (hasRain) rate += 8;
    if (humidity > 70) rate += 5;
    if (humidity < 30) rate -= 10;
    rate = Math.min(85, Math.max(45, rate));
    return { reclamationRate: rate, distributionLoss: Math.round(31 - (rate - 68) * 0.5) };
  }

  function calculateCityScore(aqi, renewable, waterReclaim, carbonProgress) {
    return Math.round(Math.max(0, 100 - aqi) * 0.3 + renewable * 0.25 + waterReclaim * 0.25 + carbonProgress * 0.2);
  }

  /* =================================================================
     MAIN UPDATE FUNCTION
  ================================================================= */
  async function updateAllData() {
    console.log('🔄 Fetching live data...');

    try {
      const weather = await fetchWeatherData();
      if (!weather) { console.warn('⚠️ API unavailable'); return; }

      const { lat, lon } = weather.coord;
      const temp = weather.main.temp;
      const humidity = weather.main.humidity;
      const windSpeed = weather.wind.speed;
      const cloudiness = weather.clouds.all;
      const weatherDesc = weather.weather[0].description;
      const hasRain = !!weather.rain;

      const airData = await fetchAirPollution(lat, lon);
      let aqi = 42, pm25 = 15, pm10 = 30;
      if (airData?.list?.length > 0) {
        pm25 = airData.list[0].components.pm2_5;
        pm10 = airData.list[0].components.pm10;
        aqi = calculateAQI(pm25, pm10);
      }

      const renewableEnergy = calculateRenewableEnergy(cloudiness, windSpeed, temp);
      const waterMetrics = calculateWaterMetrics(humidity, hasRain);
      const carbonProgress = Math.max(40, Math.min(75, 64 - (renewableEnergy - 50) * 0.5));
      const cityScore = calculateCityScore(aqi, renewableEnergy, waterMetrics.reclamationRate, carbonProgress);
      const aqiStatus = getAQIStatus(aqi);

      // ===== UPDATE RINGS =====
      const ringAqi = document.querySelector('[data-metric="aqi"]');
      const ringCarbon = document.querySelector('[data-metric="carbon"]');
      const ringRenewable = document.querySelector('[data-metric="renewable"]');
      const ringWater = document.querySelector('[data-metric="water"]');
      const ringCityScore = document.querySelector('[data-metric="cityscore"]');

      if (ringAqi) animateRing(ringAqi, aqi, 300, 1400);
      if (ringCarbon) animateRing(ringCarbon, carbonProgress, 100, 1400);
      if (ringRenewable) animateRing(ringRenewable, renewableEnergy, 100, 1400);
      if (ringWater) animateRing(ringWater, waterMetrics.reclamationRate, 100, 1400);
      if (ringCityScore) animateRing(ringCityScore, cityScore, 100, 1400);

      [ringAqi, ringCarbon, ringRenewable, ringWater, ringCityScore].forEach(ring => {
        if (ring) flashElement(ring.querySelector('.counter'));
      });

      // ===== STATUS PILLS =====
      const pillAqi = document.querySelector('[data-status="aqi"]');
      const pillCarbon = document.querySelector('[data-status="carbon"]');
      const pillRenewable = document.querySelector('[data-status="renewable"]');
      const pillWater = document.querySelector('[data-status="water"]');

      if (pillAqi) { pillAqi.textContent = aqiStatus.status; pillAqi.className = `status-pill ${aqiStatus.className}`; }
      if (pillCarbon) { pillCarbon.textContent = carbonProgress > 60 ? 'On Track' : 'Behind'; pillCarbon.className = `status-pill ${carbonProgress > 60 ? 'status-pill--good' : 'status-pill--ok'}`; }
      if (pillRenewable) { pillRenewable.textContent = renewableEnergy > 50 ? 'Rising' : 'Developing'; pillRenewable.className = `status-pill ${renewableEnergy > 50 ? 'status-pill--good' : 'status-pill--ok'}`; }
      if (pillWater) { pillWater.textContent = waterMetrics.reclamationRate > 65 ? 'Excellent' : 'Stable'; pillWater.className = 'status-pill status-pill--good'; }

      // ===== TRENDS =====
      const trendAqi = document.querySelector('[data-trend="aqi"]');
      const trendCarbon = document.querySelector('[data-trend="carbon"]');
      const trendRenewable = document.querySelector('[data-trend="renewable"]');
      const trendWater = document.querySelector('[data-trend="water"]');

      if (trendAqi) trendAqi.textContent = `PM2.5: ${pm25.toFixed(1)} · PM10: ${pm10.toFixed(1)} µg/m³`;
      if (trendCarbon) trendCarbon.textContent = `▼ ${(100 - carbonProgress).toFixed(1)}% YoY · Target: 50% by 2030`;
      if (trendRenewable) trendRenewable.textContent = `Solar: ${Math.round(renewableEnergy * 0.6)}% · Wind: ${Math.round(renewableEnergy * 0.4)}%`;
      if (trendWater) trendWater.textContent = `Loss: ${waterMetrics.distributionLoss}% · ${waterMetrics.reclamationRate}% reclaimed`;

      // ===== HERO CHIPS =====
      const heroAqi = document.querySelector('[data-metric="hero-aqi"]');
      const heroCarbon = document.querySelector('[data-metric="hero-carbon"]');
      const heroWater = document.querySelector('[data-metric="hero-water"]');

      if (heroAqi) { heroAqi.textContent = Math.round(aqi); flashElement(heroAqi); }
      if (heroCarbon) { heroCarbon.textContent = `-${Math.round(100 - carbonProgress)}%`; flashElement(heroCarbon); }
      if (heroWater) { heroWater.textContent = `${waterMetrics.reclamationRate}%`; flashElement(heroWater); }

      // ===== NAV STATUS =====
      const navStatus = document.querySelector('.nav__status');
      if (navStatus) {
        navStatus.innerHTML = `<span class="dot dot--live"></span>${Math.round(temp)}°C · ${weatherDesc} · ${WEATHER_CONFIG.city}`;
      }

      // ===== FUTURE CITY NODES =====
      const energyNode = document.querySelector('.info-node--1 .info-node__value');
      const airNode = document.querySelector('.info-node--2 .info-node__value');
      const waterNode = document.querySelector('.info-node--3 .info-node__value');
      const transitNode = document.querySelector('.info-node--4 .info-node__value');

      if (energyNode) energyNode.textContent = `${renewableEnergy}% renewable`;
      if (airNode) airNode.textContent = `AQI ${Math.round(aqi)} · ${aqiStatus.status}`;
      if (waterNode) waterNode.textContent = `${waterMetrics.reclamationRate}% recycled`;
      if (transitNode) transitNode.textContent = `${Math.round(100 + (renewableEnergy - 50) * 0.5)} EV buses active`;

      // ===== SENSOR STRIP =====
      const sensorCount = document.querySelector('[data-metric="sensors"]');
      const uptimePercent = document.querySelector('[data-metric="uptime"]');

      if (sensorCount) {
        const sensors = Math.round(1100 + humidity * 2 + windSpeed * 5);
        tweenCounter(sensorCount, parseFloat(sensorCount.textContent) || 0, sensors, 0, 1200);
        flashElement(sensorCount);
      }
      if (uptimePercent) {
        const uptime = Math.round(88 + (100 - cloudiness) * 0.1);
        tweenCounter(uptimePercent, parseFloat(uptimePercent.textContent) || 0, uptime, 0, 1200);
        flashElement(uptimePercent);
      }

      // ================================================================
      // 🔥 UPDATE CHALLENGE CARDS WITH LIVE DATA + REDUCTION ACTIONS
      // ================================================================
      const cards = document.querySelectorAll('.challenge-card');
      
      if (cards.length >= 4) {
        // CARD 1 — AIR POLLUTION
        const aqiPercent = Math.round(Math.min(100, (aqi / 150) * 100));
        const aqiEmoji = aqi <= 50 ? '🟢' : aqi <= 100 ? '🟡' : '🔴';
        const pmReduceTarget = aqi > 50 ? Math.round((aqi - 50) / 2) : 0;
        
        cards[0].querySelector('.challenge-card__stat').textContent = `${aqiEmoji} AQI ${Math.round(aqi)}`;
        cards[0].querySelector('.challenge-card__text').textContent = 
          aqi <= 50 
            ? `Excellent! Maintain by reducing vehicle trips by 10% and planting ${Math.round(cloudiness * 5)} trees/month.`
            : aqi <= 100 
            ? `Reduce PM2.5 by ${pmReduceTarget} µg/m³ — enforce odd-even vehicles, add ${Math.round(pmReduceTarget * 40)} air purifiers.`
            : `CRITICAL: Reduce PM2.5 by ${pmReduceTarget} µg/m³ immediately — halt construction, ban diesel generators, deploy smog towers.`;
        cards[0].querySelector('.challenge-card__foot').textContent = `Utilization: ${aqiPercent}% of safe limit · Reduce by ${pmReduceTarget} µg/m³`;
        const airBar = cards[0].querySelector('.challenge-card__bar span');
        if (airBar) airBar.style.setProperty('--val', `${aqiPercent}%`);
        cards[0].querySelector('.challenge-card__bar').classList.add('in-view');

        // CARD 2 — WATER WASTE
        const waterEmoji = waterMetrics.reclamationRate >= 75 ? '🟢' : waterMetrics.reclamationRate >= 60 ? '🟡' : '🔴';
        const waterReduceTarget = Math.round(31 - waterMetrics.distributionLoss);
        
        cards[1].querySelector('.challenge-card__stat').textContent = `${waterEmoji} ${waterMetrics.distributionLoss}%`;
        cards[1].querySelector('.challenge-card__text').textContent = 
          waterMetrics.reclamationRate >= 75 
            ? `Excellent reclamation! Reduce distribution loss further by ${waterReduceTarget}% — fix aging pipes in ${Math.round(waterReduceTarget * 3)} zones.`
            : waterMetrics.reclamationRate >= 60 
            ? `Reduce water loss by ${waterReduceTarget}% — install smart meters, repair ${Math.round(waterReduceTarget * 50)} km of pipelines.`
            : `CRITICAL: Reduce loss by ${waterReduceTarget}% — emergency pipe replacement, mandate rainwater harvesting citywide.`;
        cards[1].querySelector('.challenge-card__foot').textContent = `Loss: ${waterMetrics.distributionLoss}% · Reclaim: ${waterMetrics.reclamationRate}% · Target reduction: ${waterReduceTarget}%`;
        const waterBar = cards[1].querySelector('.challenge-card__bar span');
        if (waterBar) waterBar.style.setProperty('--val', `${waterMetrics.distributionLoss}%`);
        cards[1].querySelector('.challenge-card__bar').classList.add('in-view');

        // CARD 3 — TRAFFIC CONGESTION
        const trafficEmoji = windSpeed > 8 ? '🟢' : windSpeed > 4 ? '🟡' : '🔴';
        const trafficHours = windSpeed > 6 ? 48 : 96;
        const trafficReduce = windSpeed > 6 ? 12 : 38;
        
        cards[2].querySelector('.challenge-card__stat').textContent = `${trafficEmoji} ${trafficHours} hrs`;
        cards[2].querySelector('.challenge-card__text').textContent = 
          windSpeed > 8 
            ? `Low congestion risk. Reduce ${trafficHours} hrs further — add ${Math.round(trafficReduce * 2)} bike lanes, promote WFH.`
            : windSpeed > 4 
            ? `Moderate congestion. Reduce ${trafficHours} hrs by ${trafficReduce} hrs — expand metro, add EV bus routes.`
            : `HIGH congestion. Reduce ${trafficHours} hrs by ${trafficReduce} hrs — activate smart routing, odd-even policy, carpool incentives.`;
        cards[2].querySelector('.challenge-card__foot').textContent = `${Math.round(cloudiness)}% cloud · ${Math.round(windSpeed)} m/s wind · Reduce by ${trafficReduce} hrs`;
        const trafficBar = cards[2].querySelector('.challenge-card__bar span');
        if (trafficBar) trafficBar.style.setProperty('--val', `${Math.round((trafficHours / 150) * 100)}%`);
        cards[2].querySelector('.challenge-card__bar').classList.add('in-view');

        // CARD 4 — ENERGY INEFFICIENCY
        const energyWaste = 100 - renewableEnergy;
        const energyEmoji = renewableEnergy >= 65 ? '🟢' : renewableEnergy >= 40 ? '🟡' : '🔴';
        const energyReduceTarget = Math.round((65 - renewableEnergy) * 1.5);
        
        cards[3].querySelector('.challenge-card__stat').textContent = `${energyEmoji} ${energyWaste}%`;
        cards[3].querySelector('.challenge-card__text').textContent = 
          renewableEnergy >= 65 
            ? `Excellent! Reduce remaining ${energyWaste}% waste — install battery storage, smart grid AI optimization.`
            : renewableEnergy >= 40 
            ? `Reduce fossil dependency by ${energyReduceTarget}% — add solar to ${Math.round(energyReduceTarget * 200)} buildings, wind turbines.`
            : `CRITICAL: Reduce fossil use by ${energyReduceTarget}% — emergency solar rollout, subsidize rooftop panels, green grid mandate.`;
        cards[3].querySelector('.challenge-card__foot').textContent = `${renewableEnergy}% renewable · Reduce waste by ${energyReduceTarget}%`;
        const energyBar = cards[3].querySelector('.challenge-card__bar span');
        if (energyBar) energyBar.style.setProperty('--val', `${energyWaste}%`);
        cards[3].querySelector('.challenge-card__bar').classList.add('in-view');
      }

      // ===== LIVE TIMESTAMP =====
      const liveTimestamp = document.getElementById('liveTimestamp');
      if (liveTimestamp) liveTimestamp.textContent = 'Updated just now';

      // ===== CONSOLE LOG =====
      console.log('✅ EcoSphere Updated:', {
        city: WEATHER_CONFIG.city,
        temp: `${Math.round(temp)}°C`, humidity: `${humidity}%`, wind: `${windSpeed} m/s`,
        aqi, status: aqiStatus.status, pm25: pm25.toFixed(1), pm10: pm10.toFixed(1),
        renewable: `${renewableEnergy}%`, waterReclaim: `${waterMetrics.reclamationRate}%`,
        carbon: `${Math.round(carbonProgress)}%`, cityScore,
        timestamp: new Date().toLocaleTimeString()
      });

    } catch (error) {
      console.error('❌ Update failed:', error.message);
    }
  }

  /* =================================================================
     INIT
  ================================================================= */
  const isApiKeyValid = WEATHER_CONFIG.apiKey && WEATHER_CONFIG.apiKey !== 'YOUR_OPENWEATHER_API_KEY_HERE';

  if (isApiKeyValid) {
    console.log(`🔑 API: ${WEATHER_CONFIG.apiKey.slice(0, 6)}... | City: ${WEATHER_CONFIG.city}`);
    updateAllData();
    setInterval(updateAllData, WEATHER_CONFIG.updateInterval);
  } else {
    console.warn('⚠️ No API key configured');
    const ns = document.querySelector('.nav__status');
    if (ns) ns.innerHTML = '<span class="dot" style="background:#FFB454;"></span>Demo Mode · Add API Key';
  }

  window.refreshEcoSphereData = updateAllData;
  console.log('🌍 EcoSphere ready!');

  /* =================================================================
     SMOOTH ANCHOR
  ================================================================= */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', () => {
      const id = anchor.getAttribute('href');
      if (id.length > 1) {
        const target = document.querySelector(id);
        if (target) setTimeout(() => target.setAttribute('tabindex', '-1'), 600);
      }
    });
  });



  // ========================== VERTICAL SCROLL ANIM =====================================

    /* =================================================================
     ADVANCED VERTICAL SCROLL ANIMATIONS
     ================================================================= */

  // --- Text Reveal Line by Line ---
  const textRevealLines = document.querySelectorAll('.text-reveal-line');
  
  const textRevealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        textRevealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5, rootMargin: '0px 0px -40px 0px' });

  textRevealLines.forEach(line => {
    textRevealObserver.observe(line);
  });

  // --- Stagger Items — Cards appear one by one ---
  const staggerContainers = document.querySelectorAll('[data-stagger-container]');
  
  const staggerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const items = entry.target.querySelectorAll('.stagger-item');
        items.forEach((item) => {
          const delay = parseInt(item.dataset.staggerDelay) || 0;
          setTimeout(() => {
            item.classList.add('is-visible');
          }, delay);
        });
        staggerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

  staggerContainers.forEach(container => {
    staggerObserver.observe(container);
  });

  // --- Vertical Counter Animation ---
  const verticalCounters = document.querySelectorAll('.counter-vertical');
  
  const counterScrollObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target) || 0;
        const duration = 1800;
        const start = performance.now();
        
        el.classList.add('is-counting');
        
        function tick(now) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
          const current = Math.round(target * eased);
          el.textContent = current;
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = target;
            el.classList.remove('is-counting');
          }
        }
        
        requestAnimationFrame(tick);
        counterScrollObserver.unobserve(el);
      }
    });
  }, { threshold: 0.6 });

  verticalCounters.forEach(el => counterScrollObserver.observe(el));

  console.log('✅ Advanced scroll animations initialized');




});