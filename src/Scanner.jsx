import React, {useEffect, useRef, useState} from 'react';
import {ScanBarcode} from 'lucide-react';
import {createLabelReader, productByBarcode, readLabel} from './scanReading.js';

export default function Scanner({enabled, onRead, onLabel}) {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState('');
  const videoRef = useRef();
  const callbacks = useRef();
  callbacks.current = {onRead,onLabel};

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    let stream, timer, worker, candidate, pendingBarcode, cancelled = false;
    const stop = () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(deadline);
      stream?.getTracks().forEach(track => track.stop());
      worker?.terminate().catch(()=>{});
      worker = null;
      video.srcObject = null;
      canvas.width = canvas.height = 0;
    };
    const finish = (message) => { stop(); setStatus(message); setActive(false); };
    const deadline = setTimeout(() => {
      if (pendingBarcode) callbacks.current.onRead(pendingBarcode);
      finish(pendingBarcode?'Barcode read. The item is outside the matched catalogue.':'No clear reading. Enter a barcode or label manually.');
    }, 45000);
    const hidden = () => {
      if (document.hidden) finish('Scan stopped when this page was hidden.');
    };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', stop);
    async function start() {
      try {
        const {BrowserMultiFormatReader} = await import('@zxing/browser');
        if (cancelled) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video:{facingMode:{ideal:'environment'},width:{ideal:960}}, audio:false,
        });
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return; }
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setStatus('Align the formula name, barcode or mL markings in the centre.');
        const reader = new BrowserMultiFormatReader();
        function capture(crop) {
          const width = video.videoWidth, height = video.videoHeight;
          if (!width || !height) return false;
          canvas.width = Math.min(width, 1100);
          canvas.height = Math.max(1, Math.round(canvas.width * height / width * crop));
          ctx.drawImage(video, 0, height * (1-crop)/2, width, height * crop, 0, 0, canvas.width, canvas.height);
          return true;
        }
        let initialise, nextText = 0;
        async function read() {
          if (cancelled) return;
          if (capture(.55)) {
            let digits;
            try { digits = reader.decodeFromCanvas(canvas).getText(); } catch { /* No readable barcode in this frame. */ }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (/^\d{8,14}$/.test(digits || '')) {
              if (productByBarcode(digits)) {
                finish('Product recognised.');
                callbacks.current.onRead(digits);
                return;
              }
              pendingBarcode = digits;
            }
            initialise ??= createLabelReader().then(async ready=>{
              if (cancelled) await ready.terminate();
              else worker = ready;
            }).catch(()=>{if(!cancelled) setStatus('Label reader unavailable. Barcode scanning is still active.');});
            if (worker && performance.now() >= nextText && capture(.82)) {
              try {
                const {data} = await worker.recognize(canvas);
                if (cancelled) return;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                const result = readLabel(data.text, data.confidence);
                const signature = result && JSON.stringify([result.kind,result.product?.id,result.marks]);
                if (signature && candidate === signature) {
                  finish('Label read. Review the detected details below.');
                  callbacks.current.onLabel(result);
                  return;
                }
                candidate = signature;
              } catch {
                if (cancelled) return;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
              }
              nextText = performance.now() + 500;
            }
          }
          timer = setTimeout(read, 250);
        }
        read();
      } catch {
        if (!cancelled) finish('Camera unavailable. Enter the barcode below.');
      }
    }
    start();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', stop);
    };
  }, [active]);

  const supported = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  if (!enabled) return <p className="contextline">Live scanning requires an explicitly enabled local demo. Barcode entry is available below.</p>;
  if (!supported) return <p className="contextline">Live scanning is unavailable in this browser. Enter the barcode below.</p>;
  return <div className="stack">
    {active && <div className="scanstage"><video ref={videoRef} className="scanpreview" muted playsInline aria-label="Live product preview"/><span aria-hidden="true"/></div>}
    <button className="btn" type="button" onClick={() => {setStatus(active?'Scan stopped.':'Opening camera…');setActive(!active);}}>
      <ScanBarcode size={16}/>{active?'Stop scan':'Start live product scan'}
    </button>
    {status && <p role="status" className="contextline">{status}</p>}
  </div>;
}
