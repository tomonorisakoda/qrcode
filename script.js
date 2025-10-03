const codeReader = new ZXing.BrowserQRCodeReader();
const videoElement = document.getElementById('video');
const resultsDiv = document.getElementById('results');
const dataList = document.getElementById('dataList');
let currentQR = '';
let entries = [];

window.onload = () => {
  const saved = localStorage.getItem('qrEntries');
  if (saved) {
    entries = JSON.parse(saved);
    updateList();
  }
};

async function startScanner() {
  resultsDiv.textContent = 'QRコードをスキャン中...';
  try {
    const constraints = {
      video: {
        facingMode: { exact: "environment" }
      }
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    videoElement.srcObject = stream;

    const result = await codeReader.decodeOnceFromStream(stream, videoElement);
    currentQR = result.text;
    resultsDiv.textContent = `✅ 読み取ったQRコード: ${currentQR}`;
    codeReader.reset();
    stream.getTracks().forEach(track => track.stop());
  } catch (err) {
    resultsDiv.textContent = '❌ 読み取り失敗: ' + err;
  }
}

function saveEntry() {
  const value = document.getElementById('valueInput').value;
  if (!currentQR) {
    alert('QRコードが読み取られていません');
    return;
  }
  if (!value || isNaN(value) || Number(value) < 0) {
    alert('有効な数値を入力してください');
    return;
  }

  const timestamp = new Date().toISOString();
  const existingIndex = entries.findIndex(e => e.qr === currentQR);

  if (existingIndex >= 0) {
    entries[existingIndex] = { qr: currentQR, value, time: timestamp };
  } else {
    entries.push({ qr: currentQR, value, time: timestamp });
  }

  saveToLocalStorage();
  updateList();

  currentQR = '';
  document.getElementById('valueInput').value = '';
  resultsDiv.textContent = '';
}

function appendToList(qr, value, time) {
  const li = document.createElement('li');
  li.textContent = `QRコード: ${qr}, 数値: ${value}, 時刻: ${time}`;
  dataList.appendChild(li);
}

function updateList() {
  dataList.innerHTML = '';
  entries.forEach(e => appendToList(e.qr, e.value, e.time));
}

function saveToLocalStorage() {
  localStorage.setItem('qrEntries', JSON.stringify(entries));
}

function createCSV(entries) {
  let csv = 'QRコード,数値,タイムスタンプ\n';
  csv += entries.map(e => `${e.qr},${e.value},${e.time}`).join('\n');
  return csv;
}

function downloadCSV() {
  const csv = createCSV(entries);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const timestamp = now.toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
  const filename = `qr_data_${timestamp}.csv`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}