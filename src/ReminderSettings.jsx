import React from 'react';
import {Bell,Volume2} from 'lucide-react';

export default function ReminderSettings({alerts}){
  return <section className="card stack">
    <h2>Reminder alerts</h2>
    <p className="contextline">This tab can play a sound or show a private browser alert for reminders assigned to you and shared tasks. Alerts pause when this tab closes or the device suspends it. Notifications contain no child names or care details.</p>
    <div className="wrap">
      <button className="btn" aria-pressed={alerts.sound} onClick={alerts.toggleSound}><Volume2 size={16}/>{alerts.sound?'Turn reminder sound off':'Enable reminder sound'}</button>
      <button className="btn" aria-pressed={alerts.notifications} onClick={alerts.toggleNotifications}><Bell size={16}/>{alerts.notifications?'Turn browser alerts off':'Enable browser alerts'}</button>
      <button className="btn" disabled={!alerts.sound&&!alerts.notifications} onClick={alerts.testAlert}>Test reminder delivery</button>
    </div>
    <fieldset className="quiet-hours"><legend>Quiet hours · Melbourne time</legend>
      <label className="quiet-toggle"><input type="checkbox" checked={alerts.quiet.enabled} onChange={e=>alerts.updateQuiet({enabled:e.target.checked})}/> Mute scheduled alerts during quiet hours</label>
      {alerts.quiet.enabled&&<div className="formgrid">
        <label>Quiet hours start<input type="time" required value={alerts.quiet.start} onChange={e=>e.target.value&&alerts.updateQuiet({start:e.target.value})}/></label>
        <label>Quiet hours end<input type="time" required value={alerts.quiet.end} onChange={e=>e.target.value&&alerts.updateQuiet({end:e.target.value})}/></label>
      </div>}
      {alerts.quiet.enabled&&alerts.quiet.start===alerts.quiet.end&&<p className="contextline">Choose different start and end times to mute alerts.</p>}
    </fieldset>
    {alerts.status&&<p role="status">{alerts.status}</p>}
  </section>;
}
