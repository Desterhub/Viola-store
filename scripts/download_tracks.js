const fs = require('fs');
const https = require('https');
const path = require('path');

const audioDir = path.join(__dirname, '..', 'public', 'audio');

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(downloadFile(res.headers.location, dest));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed with status ${res.statusCode} for ${url}`));
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Saved: ${path.basename(dest)} (${(fs.statSync(dest).size / (1024*1024)).toFixed(2)} MB)`);
        resolve(dest);
      });
    }).on('error', reject);
  });
}

async function run() {
  const tracks = [
    { url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', file: 'jazz.mp3' },
    { url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', file: 'classical.mp3' },
    { url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', file: 'vinyl.mp3' },
    { url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', file: 'bass.mp3' },
  ];

  for (const t of tracks) {
    const dest = path.join(audioDir, t.file);
    if (!fs.existsSync(dest) || fs.statSync(dest).size < 1000) {
      console.log(`Downloading ${t.file}...`);
      await downloadFile(t.url, dest);
    } else {
      console.log(`Already exists: ${t.file}`);
    }
  }

  // Remove test.mp3
  const testFile = path.join(audioDir, 'test.mp3');
  if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
  console.log('All 4 real audio tracks ready!');
}

run().catch(console.error);
