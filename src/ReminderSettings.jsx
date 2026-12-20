import React from 'react';
import {Bell,Smartphone,Volume2} from 'lucide-react';
import {usePushAlerts} from './usePushAlerts.js';
import {reminderTones} from './reminderSounds.js';

export default function ReminderSettings({alerts,csrf}){
  const push=usePushAlerts(csrf);
  return <section className="card stack">
    <h2>Reminder alerts</h2>
    <p className="contextline">This tab can play a sound or show a private browser alert for reminders assigned to you and shared tasks. Alerts pause when this tab closes or the device suspends it. Notifications contain no child names or care details.</p>
    <div className="wrap">
      <button className="btn" aria-pressed={alerts.sound} onClick={alerts.toggleSound}><Volume2 size={16}/>{alerts.sound?'Turn reminder sound off':'Enable reminder sound'}</button>
      <button className="btn" aria-pressed={alerts.notifications} onClick={alerts.toggleNotifications}><Bell size={16}/>{alerts.notifications?'Turn browser alerts off':'Enable browser alerts'}</button>
      <button className="btn" disabled={!alerts.sound&&!alerts.notifications} onClick={alerts.testAlert}>Test reminder delivery</button>
    </div>
    <fieldset className="reminder-tone-card">
      <legend>Reminder sound</legend>
      <div className="reminder-tone-controls">
        <label>Tone<select aria-label="Reminder tone" value={alerts.soundSettings.tone} onChange={event=>alerts.updateSound({tone:event.target.value})}>
          {Object.entries(reminderTones).map(([id,{label}])=><option value={id} key={id}>{label}</option>)}
        </select></label>
        <label>Volume · {alerts.soundSettings.volume}%<input aria-label="Reminder volume" className="range" type="range"
          min="0" max="100" value={alerts.soundSettings.volume} onChange={event=>alerts.updateSound({volume:+event.target.value})}/></label>
        <button type="button" className="btn" onClick={alerts.previewTone}><Volume2 size={16}/>Preview tone</button>
      </div>
      <p className="contextline">Your tone plays while LifeLog is open. Background push uses your device’s notification settings.</p>
    </fieldset>
    <fieldset className="quiet-hours"><legend>Quiet hours · Melbourne time</legend>
      <label className="quiet-toggle"><input type="checkbox" checked={alerts.quiet.enabled} onChange={e=>alerts.updateQuiet({enabled:e.target.checked})}/> Mute scheduled alerts during quiet hours</label>
      {alerts.quiet.enabled&&<div className="formgrid">
        <label>Quiet hours start<input type="time" required value={alerts.quiet.start} onChange={e=>e.target.value&&alerts.updateQuiet({start:e.target.value})}/></label>
        <label>Quiet hours end<input type="time" required value={alerts.quiet.end} onChange={e=>e.target.value&&alerts.updateQuiet({end:e.target.value})}/></label>
      </div>}
      {alerts.quiet.enabled&&alerts.quiet.start===alerts.quiet.end&&<p className="contextline">Choose different start and end times to mute alerts.</p>}
    </fieldset>
    {alerts.status&&<p role="status">{alerts.status}</p>}
    <section className="push-alert-settings stack" aria-labelledby="push-alert-title">
      <h3 id="push-alert-title">Push notifications</h3>
      <p className="contextline">Receive a generic reminder when LifeLog is closed. The workspace server must stay online. Delivery ends when you lock the workspace or the session expires.</p>
      {push.config&&<dl className="push-device-status">
        <div><dt>This device</dt><dd>{push.config.active?'Registered':push.readiness?'Action needed':'Push is off'}</dd></div>
        <div><dt>Last confirmed test</dt><dd>{push.confirmedAt?new Date(push.confirmedAt).toLocaleString():'No test confirmed yet'}</dd></div>
      </dl>}
      {push.readiness&&<p className="contextline">{push.readiness}</p>}
      {push.config?.publicKey&&(push.config.active||push.manager&&!push.readiness)?<div className="wrap">
        <button type="button" className="btn" disabled={push.busy} aria-pressed={push.config.active}
          onClick={()=>push.config.active?push.disable():push.enable(alerts.quiet)}>
          <Smartphone size={16}/>{push.config.active?'Turn push off':'Enable push notifications'}
        </button>
        {push.needsReset&&<button type="button" className="btn" disabled={push.busy} onClick={push.disable}>Reset browser push link</button>}
        {push.config.active&&<>
          <button type="button" className="btn" disabled={push.busy||Boolean(push.readiness)} onClick={push.test}>Send test notification</button>
          <button type="button" className="btn" disabled={push.busy||Boolean(push.readiness)} onClick={push.backgroundTest}>Test with LifeLog closed</button>
          <button type="button" className="btn" onClick={push.refreshBackground}>Check background test</button>
          <button type="button" className="btn" disabled={push.busy} onClick={()=>push.saveQuiet(alerts.quiet)}>Apply quiet hours to push</button>
        </>}
      </div>:push.config&&<p className="contextline">{!push.config.publicKey?'Push delivery needs server setup. You can still use the alerts above.':
        push.readiness||push.status?'':'Preparing browser push…'}</p>}
      {push.backgroundResult&&<p className="contextline" role="status">{push.backgroundResult}</p>}
      {push.status&&<p className="push-delivery-status" role="status">{push.status}</p>}
    </section>
  </section>;
}
