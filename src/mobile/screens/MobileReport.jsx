import VisitBrief from '../../VisitBrief.jsx';
import React, { useState } from 'react';
import { Activity, ChartNoAxesCombined, ChevronRight, Download, FileText, Flag, Milk, ShieldCheck } from 'lucide-react';
import { localDay, profileInfo, shiftDay } from '../../domain.js';
import { reportRows } from '../../Report.jsx';

export default function MobileReport({ p, entries }) {
  const [period, setPeriod] = useState('7');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const firstName = p.name.split(' ')[0];

  const es = entries.filter((e) => period === 'all' || localDay(e.at) >= shiftDay(localDay(), 1 - Number(period)));
  const rows = reportRows(es);
  const feeds = es.filter((e) => e.type === 'feed');
  const avgFeed = feeds.length
    ? Math.round(feeds.reduce((sum, f) => sum + (f.value || 0), 0) / feeds.length)
    : 0;
  const symptoms = es.filter((e) => e.type === 'symptom');
  const milestones = es.filter((e) => e.type === 'milestone');
  const weight = es.find((e) => e.type === 'weight') || entries.find((e) => e.type === 'weight');
  const height = es.find((e) => e.type === 'height') || entries.find((e) => e.type === 'height');

  async function exportPdf() {
    setBusy(true);
    setErr('');
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      doc.setTitle('LifeLog fictional care report');
      let page;
      let y;
      function newPage() {
        page = doc.addPage([595, 842]);
        y = 790;
        page.drawText('LifeLog  /  Private Family Care', { font: bold, size: 13, x: 42, y, color: rgb(0.43, 0.28, 0.65) });
        y -= 30;
      }
      function line(text, f = font, size = 10) {
        if (y < 56) newPage();
        page.drawText(text, { x: 42, y, size, font: f });
        y -= size + 6;
      }
      newPage();
      line(`${firstName}’s Health Summary`, bold, 20);
      line(`${p.name} · ${profileInfo(p).age} · ${rows.length} entries`);
      y -= 10;
      for (const [at, type, detail, by] of rows) {
        line(`${at}  /  ${type}`, bold);
        line(`${detail} (${by})`);
      }
      const pdf = await doc.save();
      const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'LifeLog-care-report.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setErr('Print report to save a PDF in this browser.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">{firstName}’s Health Summary</h1>
        <button type="button" className="iconbtn" aria-label="Export health report PDF" disabled={busy} onClick={exportPdf}>
          <Download size={17} />
        </button>
      </div>

      <VisitBrief key={p.id} p={p} entries={entries}/>

      <div className="m-filter-row center" role="group" aria-label="Report period">
        {[['7', 'This week'], ['30', 'This month'], ['all', 'All time']].map(([val, label]) => (
          <button
            key={val}
            type="button"
            aria-pressed={period === val}
            className={period === val ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => setPeriod(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="m-card-list">
        <div className="m-sum-card">
          <span className="m-tile-ic violet" aria-hidden="true"><Milk size={17} /></span>
          <div className="m-sum-copy">
            <strong>Feeding</strong>
            <small>{feeds.length ? `Avg. ${avgFeed} mL per feed · ${feeds.length} feeds` : 'No bottle feeds in period'}</small>
          </div>
          <div className="m-mini-bars" aria-hidden="true">
            <i style={{ height: '55%' }} /><i style={{ height: '75%' }} /><i style={{ height: '90%' }} /><i style={{ height: '68%' }} />
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic mint" aria-hidden="true"><ChartNoAxesCombined size={17} /></span>
          <div className="m-sum-copy">
            <strong>Growth</strong>
            <small>{weight ? `${weight.value} kg` : '—'}{height ? ` · ${height.value} cm` : ''}</small>
          </div>
          <div className="m-mini-bars mint" aria-hidden="true">
            <i style={{ height: '50%' }} /><i style={{ height: '65%' }} /><i style={{ height: '80%' }} /><i style={{ height: '95%' }} />
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic rose" aria-hidden="true"><Activity size={17} /></span>
          <div className="m-sum-copy">
            <strong>Symptoms</strong>
            <small>{symptoms.length ? `${symptoms.length} observed` : 'No symptoms logged for this period'}</small>
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic peach" aria-hidden="true"><Flag size={17} /></span>
          <div className="m-sum-copy">
            <strong>Milestones</strong>
            <small>{milestones.length ? `${milestones.length} recorded moments` : `Stage: ${profileInfo(p).stage} · Age-aligned`}</small>
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>
      </div>

      <section className="m-doctor-card">
        <div className="m-sum-card compact">
          <span className="m-tile-ic violet" aria-hidden="true"><FileText size={17} /></span>
          <div className="m-sum-copy">
            <strong>Doctor-ready report</strong>
            <small>A clear, chronological summary of feeds, growth, symptoms and more ({rows.length} entries).</small>
          </div>
        </div>
        <button type="button" className="m-primary-cta" disabled={busy} onClick={exportPdf}>
          <Download size={16} />
          Export Report (PDF)
        </button>
        {err && <p role="alert" className="error">{err}</p>}
      </section>

      <div className="privacy-reassurance-card">
        <span className="guidance-ic" aria-hidden="true"><ShieldCheck size={17} /></span>
        <div>
          <strong>No child photos stored</strong>
          <small>Your family’s data stays private and secure.</small>
        </div>
      </div>
    </div>
  );
}
