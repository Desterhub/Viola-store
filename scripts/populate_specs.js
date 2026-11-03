const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const envPath = path.resolve(process.cwd(), '.env.local');
const env = fs.readFileSync(envPath, 'utf8');
const envVars = Object.fromEntries(
  env
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split('='))
    .filter((parts) => parts.length >= 2)
    .map(([key, ...val]) => [key.trim(), val.join('=').trim()])
);

const supabase = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);

const PRODUCT_SPECS = {
  'pm7000n': [
    { key: 'Power Output', value: '60W RMS (8 Ohm) / 80W (4 Ohm)' },
    { key: 'Speaker Impedance', value: '4 Ohm - 16 Ohm' },
    { key: 'Frequency Response', value: '5Hz - 100kHz (+-3dB)' },
    { key: 'Total Harmonic Distortion (THD)', value: '0.02%' },
    { key: 'D/A Converter', value: 'AK4490 192kHz/24-bit' },
    { key: 'Inputs', value: 'Phono MM, Optical, Coaxial, USB-A, 3x RCA' },
    { key: 'Streaming', value: 'HEOS, AirPlay 2, Bluetooth, Spotify Connect' },
    { key: 'Weight', value: '8.7 kg' }
  ],
  '603-s3': [
    { key: 'Speaker Type', value: '3-way Vented-box Floor-standing' },
    { key: 'Nominal Impedance', value: '8 Ohm (minimum 3.0 Ohm)' },
    { key: 'Recommended Amplifier Power', value: '30W - 200W unclipped' },
    { key: 'Sensitivity', value: '90dB (2.83V, 1m)' },
    { key: 'Frequency Response', value: '46Hz - 28kHz (+-3dB)' },
    { key: 'Drive Units', value: '1x Titanium Dome Tweeter, 1x Continuum Mid, 2x Paper Bass' },
    { key: 'Dimensions (H x W x D)', value: '988 x 165 x 330 mm' },
    { key: 'Weight', value: '27.5 kg each' }
  ],
  'debut-carbon': [
    { key: 'Drive Principle', value: 'Electronic Speed Control Belt-Drive' },
    { key: 'Speeds', value: '33 1/3, 45 RPM (78 RPM electronic switch)' },
    { key: 'Tonearm', value: '8.6 inch One-Piece Carbon Fiber' },
    { key: 'Fitted Cartridge', value: 'Ortofon 2M Red MM' },
    { key: 'Platter', value: 'Heavy 1.7kg Steel Platter with TPE Damping' },
    { key: 'Signal to Noise', value: '68 dB' },
    { key: 'Wow & Flutter', value: '33: +-0.17% | 45: +-0.15%' },
    { key: 'Weight', value: '5.6 kg' }
  ],
  'sb-1000': [
    { key: 'Enclosure Type', value: 'Acoustically Sealed Cabinet' },
    { key: 'Amplifier Power', value: '325 Watts RMS (820+ Watts Peak)' },
    { key: 'Driver', value: '12-inch High-Excursion Front-Firing' },
    { key: 'Frequency Response', value: '20Hz - 270Hz (+-3dB)' },
    { key: 'DSP Engine', value: '50MHz Analog Devices 56-bit DSP' },
    { key: 'Inputs / Outputs', value: 'Stereo RCA In/Out, Speaker Level In' },
    { key: 'App Control', value: 'SVS Bluetooth DSP App for iOS/Android' },
    { key: 'Dimensions (H x W x D)', value: '342 x 330 x 375 mm' }
  ],
  'ls50': [
    { key: 'Speaker Type', value: '2-way Bass Reflex Bookshelf' },
    { key: 'Nominal Impedance', value: '8 Ohm (minimum 3.5 Ohm)' },
    { key: 'Recommended Amplifier Power', value: '40W - 100W' },
    { key: 'Sensitivity', value: '85dB (2.83V, 1m)' },
    { key: 'Frequency Response', value: '79Hz - 28kHz (+-3dB)' },
    { key: 'Drive Units', value: 'Uni-Q Array: 1x 25mm Alum Vent Tweeter + 130mm Cone' },
    { key: 'Technology', value: 'Metamaterial Absorption Technology (MAT)' },
    { key: 'Weight', value: '7.8 kg each' }
  ],
  'rp-600m': [
    { key: 'Speaker Type', value: '2-way Bass-Reflex Bookshelf' },
    { key: 'Nominal Impedance', value: '8 Ohm Compatible' },
    { key: 'Power Handling', value: '100W Continuous / 400W Peak' },
    { key: 'Sensitivity', value: '94dB @ 2.83V / 1m' },
    { key: 'Frequency Response', value: '44Hz - 25kHz (+-3dB)' },
    { key: 'Drivers', value: '1x 1-inch Titanium LTS Vented Tweeter with Tractrix Horn, 1x 6.5-inch Woofer' },
    { key: 'Weight', value: '8.2 kg each' }
  ]
};

async function updateSpecs() {
  const { data: products, error } = await supabase.from('products').select('id, slug, name');
  if (error) {
    console.error('Error fetching products:', error);
    return;
  }
  for (const p of products) {
    for (const [key, specs] of Object.entries(PRODUCT_SPECS)) {
      if (p.slug.toLowerCase().includes(key) || p.name.toLowerCase().includes(key)) {
        console.log('Updating specs for:', p.name);
        await supabase.from('products').update({ specs }).eq('id', p.id);
      }
    }
  }
  console.log('Specs update complete.');
}
updateSpecs();
