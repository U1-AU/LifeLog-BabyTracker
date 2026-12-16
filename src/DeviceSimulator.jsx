import React, { useState } from 'react';
import {
  BatteryFull, BookOpen, CalendarDays, ChartNoAxesCombined, Columns2,
  ExternalLink, FileText, LayoutGrid, RefreshCw, Signal,
  Smartphone, Sparkles, Tablet, Wifi,
} from 'lucide-react';
import { Tile } from './ui.jsx';

const DEVICES = {
  iphone: {
    key: 'iphone',
    name: 'iPhone 18 Pro Max',
    os: 'iOS 27.3 · A20 Pro · Safari / PWA',
    width: 440,
    height: 956,
    scaleDesktop: 0.78,
    scaleMobile: 0.56,
    bezel: 'iphone',
  },
  galaxy: {
    key: 'galaxy',
    name: 'Samsung Galaxy S26 Ultra',
    os: 'Android 17 · Snapdragon 8 Elite Gen 5',
    width: 412,
    height: 915,
    scaleDesktop: 0.81,
    scaleMobile: 0.59,
    bezel: 'galaxy',
  },
  pixel: {
    key: 'pixel',
    name: 'Google Pixel 11 Pro XL',
    os: 'Android 17 · Tensor G6 · Chrome / PWA',
    width: 412,
    height: 915,
    scaleDesktop: 0.81,
    scaleMobile: 0.59,
    bezel: 'pixel',
  },
  ipad: {
    key: 'ipad',
    name: 'iPad Pro (M5)',
    os: 'iPadOS 27 · 13-inch M5 · Tablet PWA',
    width: 834,
    height: 1040,
    scaleDesktop: 0.72,
    scaleMobile: 0.30,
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
  ['both', 'iPhone 18 Pro Max + S26 Ultra', Columns2],
  ['showcase', '6-Screen Showcase', LayoutGrid],
  ['iphone', 'iPhone 18 Pro Max', Smartphone],
  ['galaxy', 'Galaxy S26 Ultra', Smartphone],
  ['pixel', 'Pixel 11 Pro XL', Smartphone],
  ['ipad', 'iPad Pro (M5)', Tablet],
];

const SHOWCASE_SCREENS = [
  {
    route: 'Overview',
    title: 'Home Dashboard',
    caption: 'Your child’s day at a glance, with age-based guidance.',
    icon: Sparkles,
    colour: 'violet',
  },
  {
    route: 'Growth & profile',
    title: 'Child Profile & Growth',
    caption: 'Track age, weight, height and more, with stage-aware growth charts.',
    icon: ChartNoAxesCombined,
    colour: 'peach',
  },
  {
    route: 'Daily log',
    title: 'Daily Log Timeline',
    caption: 'A clear, chronological record of feeds, symptoms, sleep and notes.',
    icon: BookOpen,
    colour: 'violet',
  },
  {
    route: 'LifeLog assistant',
    title: 'AI Assistant',
    caption: 'Get personalised, age-appropriate advice and quick actions.',
    icon: Sparkles,
    colour: 'violet',
  },
  {
    route: 'Care planner',
    title: 'Reminders & Care Planner',
    caption: 'Keep on top of feeds, medication, appointments, vaccinations and tasks.',
    icon: CalendarDays,
    colour: 'blue',
  },
  {
    route: 'Health reports',
    title: 'Health Summary / Report',
    caption: 'A complete overview for everyday care or your next doctor visit.',
    icon: FileText,
    colour: 'mint',
  },
];

function DeviceFrame({ device, route, reloadKey, scaleDesktop, scaleMobile, labelBelow }) {
  return (
    <div
      className={labelBelow ? 'sim-device sim-device-showcase' : 'sim-device'}
      style={{
        '--sim-w': `${device.width}px`,
        '--sim-h': `${device.height}px`,
        '--sim-scale-d': scaleDesktop ?? device.scaleDesktop,
        '--sim-scale-m': scaleMobile ?? device.scaleMobile,
      }}
    >
      {!labelBelow && (
        <div className="sim-meta">
          <strong>{device.name}</strong>
          <span>{device.os} · {device.width}×{device.height}</span>
        </div>
      )}

      <div className={`sim-bezel bezel-${device.bezel}`}>
        <div className="sim-status-bar" aria-hidden="true">
          <span className="sim-time">9:41</span>
          {device.bezel === 'iphone' && <span className="sim-island" />}
          {(device.bezel === 'galaxy' || device.bezel === 'pixel') && (
            <span className="sim-punchhole" />
          )}
          <span className="sim-indicators">
            <Signal size={11} />
            <Wifi size={11} />
            <BatteryFull size={12} />
          </span>
        </div>

        <div className="sim-screen-clip">
          <iframe
            key={`${device.key}-${route}-${reloadKey}`}
            src={`/mobile/?sim=${device.key}#${encodeURIComponent(route)}`}
            title={`${device.name} · ${route} live LifeLog mobile app`}
            className="sim-iframe"
          />
        </div>

        <div className="sim-home-bar" aria-hidden="true" />
      </div>

      {labelBelow && (
        <div className="sim-caption">
          <strong>{labelBelow.title}</strong>
          <small>{labelBelow.caption}</small>
        </div>
      )}
    </div>
  );
}

export default function DeviceSimulator({ go }) {
  const [mode, setMode] = useState('showcase');
  const [simRoute, setSimRoute] = useState('Overview');
  const [reloadKey, setReloadKey] = useState(0);

  const activeDevices = mode === 'both'
    ? [DEVICES.iphone, DEVICES.galaxy]
    : mode === 'showcase'
      ? []
      : [DEVICES[mode] || DEVICES.iphone];

  return (
    <div className="stack">
      <section className="card stack sim-toolbar">
        <div className="spread">
          <div className="heading">
            <Tile icon={Smartphone} colour="violet" />
            <div>
              <h2>Preview controls</h2>
            </div>
          </div>
          <div className="wrap">
            <a className="btn" href="/mobile/" target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              Open mobile app
            </a>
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

          {mode !== 'showcase' && (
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
          )}
        </div>

        {mode !== 'showcase' && (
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
        )}

        <p className="contextline">
          The previews share your current local demo session.
        </p>
      </section>

      {mode === 'showcase' ? (
        <div className="stack">
          <div className="sim-showcase-grid">
            {SHOWCASE_SCREENS.map((screen) => (
              <DeviceFrame
                key={screen.route}
                device={DEVICES.iphone}
                route={screen.route}
                reloadKey={reloadKey}
                scaleDesktop={0.35}
                scaleMobile={0.54}
                labelBelow={screen}
              />
            ))}
          </div>

        </div>
      ) : (
        <div className="sim-stage">
          {activeDevices.map((device) => (
            <DeviceFrame
              key={device.key}
              device={device}
              route={simRoute}
              reloadKey={reloadKey}
            />
          ))}
        </div>
      )}
    </div>
  );
}
