import {localRecognition,speakLocal,endVoice} from '../../privateVoice.js';
import AssistantIdeas from '../../AssistantIdeas.jsx';
import ConcernSupport from '../../ConcernSupport.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Bell, ChartNoAxesCombined, Mic, MicOff, Milk, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { clock, kinds } from '../../domain.js';
import { BrandMark } from '../../Identity.jsx';
import { answer } from '../../assistant.js';

export default function MobileAssistant({ p, entries, reminders, openEntry, openRem, add, go, canEdit, state, setModal }) {
  const [chat, setChat] = useState([]);
  const [q, setQ] = useState('');
  const [listening, setListening] = useState(false);
  const [speakReply, setSpeakReply] = useState(false);
  const end = useRef(null);
  const [voiceNote,setVoiceNote]=useState('');
  useEffect(()=>()=>endVoice(recRef),[p.id]);
  const recRef = useRef(null);

  function submit(question) {
    if (!question.trim()) return;
    const reply = answer(question, p, entries, reminders, chat,state.handoffSeen?.[p.id]);
    setChat((prev) => [...prev, { q: question, ...reply }].slice(-20));
    setQ('');
    if(speakReply&&!speakLocal(reply.text))setVoiceNote('No local English voice available. The answer is shown below.');
  }

  function toggleVoice() {
    if (listening) { try { recRef.current?.stop(); } catch {} setListening(false); return; }
    const rec=localRecognition();
    if(!rec){setVoiceNote('Local dictation is unavailable. Please type your question.');return;}
    setVoiceNote('');
    rec.lang = document.documentElement.lang || 'en-AU';
    rec.interimResults = false;
    rec.onresult = (e) => { const t = e.results?.[0]?.[0]?.transcript || ''; if (t) submit(t); setListening(false); };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec; setListening(true);
    try { rec.start(); } catch { setListening(false); }
  }

  useEffect(() => {
    if (chat.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [chat]);

  return (
    <div className="m-screen-stack">
      <div className="m-ai-intro">
        <BrandMark/>
        <h1 className="m-screen-title">Your parenting assistant</h1>
        <p className="m-subcopy">Private voice &amp; session-memory support — clears on lock.</p>
        <div className="m-filter-row center">
          <button type="button" className="m-filter-chip" aria-pressed={listening} onClick={toggleVoice}>
            {listening ? <MicOff size={13} /> : <Mic size={13} />} {listening ? 'Stop' : 'Voice ask'}
          </button>
          <button type="button" className="m-filter-chip" aria-pressed={speakReply} onClick={() => setSpeakReply(v => !v)}>
            {speakReply ? <Volume2 size={13} /> : <VolumeX size={13} />} {speakReply ? 'Voice on' : 'Read aloud'}
          </button>
        </div>
      </div>

      <ConcernSupport key={p.id}/>

      <div className="m-filter-row center" role="group" aria-label="Suggested questions">
        {['Summarise today’s log', 'When was the last feed?', 'What was the latest weight?', 'I feel overwhelmed'].map((prompt) => (
          <button key={prompt} type="button" className="m-filter-chip" onClick={() => submit(prompt)}>
            {prompt}
          </button>
        ))}
      </div>

      <div className="m-ai-feed" aria-live="polite">
        {chat.length ? chat.map((message, i) => {
          const records = (message.recordIds || [])
            .map((rid) => entries.find((row) => row.id === rid))
            .filter(Boolean);
          const reminder = reminders.find((row) => row.id === message.reminderId);
          return (
            <React.Fragment key={i}>
              <p className="m-q-bubble">{message.q}</p>
              <div className="m-a-bubble">
                {message.basis && <small><Sparkles size={12} aria-hidden="true" /> {message.basis}</small>}
                <p>{message.text}</p>
          {canEdit&&message.draft&&<button className="btn" onClick={()=>setModal(message.draft)}>Review bottle</button>}
                {message.url && (
                  <a href={message.url} target="_blank" rel="noreferrer">
                    {message.sourceName || 'Read Australian guidance'} ↗
                  </a>
                )}
                {records.map((row) => (
                  <button key={row.id} type="button" className="link" onClick={() => openEntry(row)}>
                    {kinds[row.type].title} · {clock(row.at)} <ArrowRight size={13} />
                  </button>
                ))}
                {reminder && (
                  <button type="button" className="link" onClick={() => openRem(reminder)}>
                    Open {reminder.title} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </React.Fragment>
          );
        }) : (
          <div className="m-a-bubble">
            <small><Sparkles size={12} aria-hidden="true" /> Age-appropriate guidance</small>
            <p>Ask about {p.name.split(' ')[0]}’s latest feeds, sleep patterns, GP check-up preparation, or overwhelmed parent support. For health advice call healthdirect on 1800 022 222 or PANDA on 1300 726 306.</p>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="m-stat-pair">
        <button type="button" className="m-action-card" onClick={() => (canEdit ? add('feed') : go('Feeding lab'))}>
          <span className="m-action-dot violet" aria-hidden="true"><Milk size={14} /></span>
          Log Feed
        </button>
        <button type="button" className="m-action-card" onClick={() => (canEdit ? add('symptom') : go('Daily log'))}>
          <span className="m-action-dot rose" aria-hidden="true"><Activity size={14} /></span>
          Log Symptom
        </button>
        <button type="button" className="m-action-card" onClick={() => go('Care planner')}>
          <span className="m-action-dot peach" aria-hidden="true"><Bell size={14} /></span>
          Set Reminder
        </button>
        <button type="button" className="m-action-card" onClick={() => go('Health reports')}>
          <span className="m-action-dot blue" aria-hidden="true"><ChartNoAxesCombined size={14} /></span>
          View Report
        </button>
      </div>

      {voiceNote&&<p role="status" className="contextline">{voiceNote}</p>}
        <form className="m-ask-bar" onSubmit={(e) => { e.preventDefault(); submit(q); }}>
        <input
          aria-label="Assistant question"
          value={q}
          maxLength={400}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about care records or parenting…"
        />
        <button type="submit" className="m-send-btn" aria-label="Send question" disabled={!q.trim()}>
          <Send size={15} />
        </button>
      </form>
      <AssistantIdeas state={state}/>
    </div>
  );
}
