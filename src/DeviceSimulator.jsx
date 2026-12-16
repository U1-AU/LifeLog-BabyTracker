import React, { useState } from 'react';
import {
  Baby, BatteryFull, BookOpen, CalendarDays, ChartNoAxesCombined, Columns2,
  ExternalLink, FileText, LayoutGrid, RefreshCw, ShieldCheck, Signal,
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

const STAGE_TRACK = [
  ['Newborn', '(0–1 m)'],
  ['Baby', '(1–12 m)'],
  ['Toddler', '(1–3 y)'],
  ['Child', '(4–12 y)'],
  ['Teen', '(13–18 y)'],
];

const PILLARS = [
  [BookOpen, 'violet', 'Track everything', 'Age, weight, height, feeding, symptoms, milestones and reminders in one place.'],
  [Sparkles, 'mint', 'Age-aligned insights', 'Guidance and dashboards that automatically update as your child grows.'],
  [ChartNoAxesCombined, 'blue', 'Growth & weight monitoring', 'Follow your child’s growth with clear charts and dated measurements.'],
  [ShieldCheck, 'violet', 'Private by design', 'Your family’s data is encrypted and never shared or sold.'],
  [FileText, 'peach', 'Doctor-ready reports', 'Export a clear, shareable summary for healthcare visits.'],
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
  const [mode, setMode] = useState(() => (
    typeof window !== 'undefined' && window.innerWidth >= 1100 ? 'showcase' : 'both'
  ));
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
              <h2>Live 2026 flagship device simulators</h2>
              <p className="subnote">Runs the dedicated Mobile App build (/mobile/) live inside iPhone 18 Pro Max, Galaxy S26 Ultra, Pixel 11 Pro XL and iPad Pro (M5).</p>
            </div>
          </div>
          <div className="wrap">
            <a className="btn" href="/mobile/" target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              Open Mobile Build (/mobile/)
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
          Live interactive previews share your local encrypted demo session. Tap, scroll or log entries directly inside any device.
        </p>
      </section>

      {mode === 'showcase' ? (
        <div className="stack">
          <section className="card sim-showcase-banner">
            <div className="sim-showcase-brand">
              <img src="/icon.svg" width="52" height="52" alt="" />
              <div>
                <strong>LifeLog</strong>
                <small>Private family care</small>
              </div>
            </div>
            <div className="sim-showcase-copy">
              <h3>The all-in-one parenting app that grows with your child</h3>
              <p>Track care, growth and development — with age-aligned guidance and private, family-first design.</p>
            </div>
            <div className="sim-stage-track" aria-label="Child growth stages supported by LifeLog">
              <div className="sim-stage-note"><Sparkles size={13} aria-hidden="true" /> Automatically adapts to your child’s age and stage</div>
              <div className="sim-stage-steps">
                {STAGE_TRACK.map(([name, range]) => (
                  <div className="sim-stage-node" key={name}>
                    <span className="sim-stage-dot" aria-hidden="true"><Baby size={14} /></span>
                    <strong>{name}</strong>
                    <small>{range}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="sim-showcase-grid">
            {SHOWCASE_SCREENS.map((screen) => (
              <DeviceFrame
                key={screen.route}
                device={DEVICES.iphone}
                route={screen.route}
                reloadKey={reloadKey}
                scaleDesktop={0.37}
                scaleMobile={0.54}
                labelBelow={screen}
              />
            ))}
          </div>

          <section className="card sim-pillars" aria-label="Key LifeLog pillars">
            {PILLARS.map(([Icon, colour, title, copy]) => (
              <div className="sim-pillar-item" key={title}>
                <Tile icon={Icon} colour={colour} size={17} />
                <div>
                  <strong>{title}</strong>
                  <small>{copy}</small>
                </div>
              </div>
            ))}
          </section>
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
