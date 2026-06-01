const $ = (id) => document.getElementById(id);

const startBtn = $('startBtn');
const mainSpeed = $('mainSpeed');
const statusText = $('status');
const gaugeProgress = $('gaugeProgress');
const pingResult = $('pingResult');
const jitterResult = $('jitterResult');
const downloadResult = $('downloadResult');
const uploadResult = $('uploadResult');
const canvas = $('speedChart');
const ctx = canvas.getContext('2d');
const historyList = $('historyList');
const clearHistory = $('clearHistory');

const circumference = 2 * Math.PI * 92;
const samples = [];
let animationFrame;

function setGauge(mbps) {
  const max = 150;
  const percent = Math.min(mbps / max, 1);
  gaugeProgress.style.strokeDasharray = circumference;
  gaugeProgress.style.strokeDashoffset = circumference * (1 - percent);
  mainSpeed.textContent = Number(mbps).toFixed(2);
}

function setStatus(text) { statusText.textContent = text; }

function addSample(type, speed) {
  samples.push({ type, speed: Number(speed), time: Date.now() });
  if (samples.length > 80) samples.shift();
  drawChart();
}

function drawChart() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = 160 * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, 160);

  ctx.strokeStyle = 'rgba(255,255,255,.1)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (160 / 4) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke();
  }

  if (samples.length < 2) return;
  const maxSpeed = Math.max(10, ...samples.map(s => s.speed));
  const drawLine = (type, color) => {
    const data = samples.filter(s => s.type === type);
    if (data.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    data.forEach((s, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * rect.width;
      const y = 150 - (s.speed / maxSpeed) * 135;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
  };
  drawLine('download', '#38bdf8');
  drawLine('upload', '#34d399');
}

async function measurePing(rounds = 8) {
  const times = [];
  for (let i = 0; i < rounds; i++) {
    const start = performance.now();
    await fetch(`/api/ping?t=${Date.now()}-${i}`, { cache: 'no-store' });
    times.push(performance.now() - start);
    await new Promise(r => setTimeout(r, 80));
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const jitter = times.slice(1).reduce((sum, t, i) => sum + Math.abs(t - times[i]), 0) / Math.max(times.length - 1, 1);
  return { ping: avg, jitter };
}

async function testDownload(bytes = 35_000_000) {
  const response = await fetch(`/api/download?bytes=${bytes}&t=${Date.now()}`, { cache: 'no-store' });
  const reader = response.body.getReader();
  const start = performance.now();
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.length;
    const elapsed = Math.max((performance.now() - start) / 1000, 0.001);
    const mbps = (received * 8) / elapsed / 1_000_000;
    setGauge(mbps);
    addSample('download', mbps);
  }

  const seconds = (performance.now() - start) / 1000;
  return (received * 8) / seconds / 1_000_000;
}

async function testUpload(bytes = 15_000_000) {
  const chunk = new Uint8Array(bytes);
  crypto.getRandomValues(chunk.subarray(0, Math.min(bytes, 65_536)));
  for (let i = 65_536; i < bytes; i += 65_536) chunk.copyWithin(i, 0, Math.min(65_536, bytes - i));

  const start = performance.now();
  let fakeTicker = setInterval(() => {
    const elapsed = Math.max((performance.now() - start) / 1000, 0.001);
    const estimated = Math.min((bytes * 8) / elapsed / 1_000_000, 999);
    setGauge(estimated);
    addSample('upload', estimated);
  }, 250);

  await fetch(`/api/upload?t=${Date.now()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: chunk,
    cache: 'no-store'
  });

  clearInterval(fakeTicker);
  const seconds = (performance.now() - start) / 1000;
  const mbps = (bytes * 8) / seconds / 1_000_000;
  setGauge(mbps);
  addSample('upload', mbps);
  return mbps;
}

function saveHistory(result) {
  const history = JSON.parse(localStorage.getItem('speedtest-history') || '[]');
  history.unshift({ ...result, date: new Date().toLocaleString('id-ID') });
  localStorage.setItem('speedtest-history', JSON.stringify(history.slice(0, 10)));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem('speedtest-history') || '[]');
  if (!history.length) {
    historyList.innerHTML = '<p>Belum ada riwayat test.</p>';
    return;
  }
  historyList.innerHTML = history.map(item => `
    <div class="history-item">
      <span><b>${item.date}</b></span>
      <span>Ping: <b>${item.ping}</b> ms</span>
      <span>Jitter: <b>${item.jitter}</b> ms</span>
      <span>Down: <b>${item.download}</b> Mbps</span>
      <span>Up: <b>${item.upload}</b> Mbps</span>
    </div>
  `).join('');
}

async function runTest() {
  startBtn.disabled = true;
  samples.length = 0;
  setGauge(0);
  pingResult.textContent = jitterResult.textContent = downloadResult.textContent = uploadResult.textContent = '-';

  try {
    setStatus('Mengukur ping dan jitter...');
    const latency = await measurePing();
    pingResult.textContent = latency.ping.toFixed(0);
    jitterResult.textContent = latency.jitter.toFixed(0);

    setStatus('Mengukur kecepatan download...');
    const download = await testDownload();
    downloadResult.textContent = download.toFixed(2);

    setStatus('Mengukur kecepatan upload...');
    const upload = await testUpload();
    uploadResult.textContent = upload.toFixed(2);

    setStatus('Test selesai.');
    saveHistory({
      ping: latency.ping.toFixed(0),
      jitter: latency.jitter.toFixed(0),
      download: download.toFixed(2),
      upload: upload.toFixed(2)
    });
  } catch (err) {
    console.error(err);
    setStatus('Test gagal. Pastikan server Node.js berjalan dan koneksi stabil.');
  } finally {
    startBtn.disabled = false;
    startBtn.textContent = 'Test Lagi';
  }
}

startBtn.addEventListener('click', runTest);
clearHistory.addEventListener('click', () => {
  localStorage.removeItem('speedtest-history');
  renderHistory();
});
window.addEventListener('resize', drawChart);
renderHistory();
drawChart();
