import React, { useState } from 'react';
import {
  BatteryFull, Columns2, ExternalLink, RefreshCw, Signal,
  Smartphone, Tablet, Wifi,
} from 'lucide-react';
import { Tile } from './ui.jsx';

const DEVICES = {
  iphone: {
    key: 'iphone',
    name: 'iPhone 16 Pro',
    os: 'iOS 18 · Safari / PWA',
    width: 390,
    height: 780,
    scaleDesktop: 0.86,
    scaleMobile: 0.64,
    bezel: 'iphone',
  },
  android: {
    key: 'android',
    name: 'Android Pixel 9',
    os: 'Android 15 · Chrome / PWA',
    width: 412,
    height: 820,
    scaleDesktop: 0.82,
    scaleMobile: 0.61,
    bezel: 'android',
  },
  ipad: {
    key: 'ipad',
    name: 'iPad Air',
    os: 'iPadOS 18 · Tablet PWA',
    width: 820,
    height: 1000,
    scaleDesktop: 0.74,
    scaleMobile: 0.31,
    bezel: 'ipad',
  },
};

const ROUTES = [
  'Overview',
  'Daily log',
  'Pregnancy studio',
  'Feeding lab',
  'Sleep tracker',
  'Sleep sounds',
  'Baby catalogue',
  'Health visits',
  'Growth & profile',
  'Care planner',
  'LifeLog assistant',
  'Health reports',
  'Connected devices',
  'Privacy & access',
];

const QUICK_JUMPS = [
  ['Today', 'Overview'],
  ['Pregnancy studio', 'Pregnancy studio'],
  ['Feeding lab', 'Feeding lab'],
  ['Sleep sounds', 'Sleep sounds'],
  ['Baby catalogue', 'Baby catalogue'],
];

const MODES = [
  ['both', 'iPhone + Android', Columns2],
  ['iphone', 'iPhone 16 Pro', Smartphone],
  ['android', 'Android Pixel 9', Smartphone],
  ['ipad', 'iPad Air', Tablet],
];

export default function DeviceSimulator({ go }) {
  const [mode, setMode] = useState('both');
  const [simRoute, setSimRoute] = useState('Overview');
  const [reloadKey, setReloadKey] = useState(0);

  const activeDevices = mode === 'both'
    ? [DEVICES.iphone, DEVICES.android]
    : [DEVICES[mode] || DEVICES.iphone];

  return (
    <div className="stack">
      <section className="card stack sim-toolbar">
        <div className="spread">
          <div className="heading">
            <Tile icon={Smartphone} colour="violet" />
            <div>
              <h2>Live iPhone &amp; Android simulators</h2>
              <p className="subnote">Interact with the live encrypted LifeLog app inside native-proportioned mobile and tablet frames.</p>
            </div>
          </div>
          <div className="wrap">
            <button
              type="button"
              className="btn"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={15} />
              Reload preview
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => go('Connected devices')}
            >
              <ExternalLink size={15} />
              Install on real device
            </button>
          </div>
        </div>

        <div className="sim-controls-row">
          <div className="sim-mode-group" role="group" aria-label="Simulator device layout">
            {MODES.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mode === key}
                className={mode === key ? 'btn sim-mode-btn active' : 'btn sim-mode-btn'}
                onClick={() => setMode(key)}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>

          <label className="sim-route-select">
            Screen
            <select
              value={simRoute}
              onChange={(event) => setSimRoute(event.target.value)}
            >
              {ROUTES.map((route) => (
                <option key={route} value={route}>{route}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="sim-quick-pills" aria-label="Quick screen jumps">
          {QUICK_JUMPS.map(([label, route]) => (
            <button
              key={route}
              type="button"
              className={simRoute === route ? 'pill sim-jump active' : 'pill sim-jump'}
              onClick={() => setSimRoute(route)}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="contextline">
          Live interactive previews share your local encrypted demo session. Tap, scroll or log entries directly inside either phone.
        </p>
      </section>

      <div className="sim-stage">
        {activeDevices.map((device) => (
          <div
            key={device.key}
            className="sim-device"
            style={{
              '--sim-w': `${device.width}px`,
              '--sim-h': `${device.height}px`,
              '--sim-scale-d': device.scaleDesktop,
              '--sim-scale-m': device.scaleMobile,
            }}
          >
            <div className="sim-meta">
              <strong>{device.name}</strong>
              <span>{device.os} · {device.width}×{device.height}</span>
            </div>

            <div className={`sim-bezel bezel-${device.bezel}`}>
              <div className="sim-status-bar" aria-hidden="true">
                <span className="sim-time">9:41</span>
                {device.bezel === 'iphone' && <span className="sim-island" />}
                {device.bezel === 'android' && <span className="sim-punchhole" />}
                <span className="sim-indicators">
                  <Signal size={12} />
                  <Wifi size={12} />
                  <BatteryFull size={13} />
                </span>
              </div>

              <div className="sim-screen-clip">
                <iframe
                  key={`${device.key}-${reloadKey}`}
                  src={`/?sim=${device.key}#${encodeURIComponent(simRoute)}`}
                  title={`${device.name} live LifeLog simulator`}
                  className="sim-iframe"
                />
              </div>

              <div className="sim-home-bar" aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
