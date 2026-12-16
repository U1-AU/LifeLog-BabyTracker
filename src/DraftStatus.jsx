import React,{useState} from 'react';
import {RefreshCw} from 'lucide-react';

export function DraftStatus({workspace}) {
  const {state,pendingCount,syncError,syncOffline,discardDrafts,legacyDrafts,dismissLegacyDrafts}=workspace;
  const [confirm,setConfirm]=useState(false);
  if(!pendingCount&&!legacyDrafts)return null;
  return <aside className="draft-status card" aria-label="Offline drafts">
    {legacyDrafts&&<div className="spread">
      <p role="status">This update cleared unprotected offline drafts from the previous version. Check your timeline for entries that still need to be recorded.</p>
      <button className="btn" type="button" onClick={dismissLegacyDrafts}>Dismiss</button>
    </div>}
    {pendingCount>0&&<>
      <div className="spread">
        <strong role="status">Saved offline · {pendingCount} pending {pendingCount===1?'entry':'entries'}</strong>
        <button className="btn" type="button" onClick={()=>syncOffline(state.csrf)}><RefreshCw size={14}/>Sync now</button>
      </div>
      <p className="contextline">{syncError||'Keep this tab open. Drafts are held in memory until they sync.'}</p>
      {syncError&&(confirm?<div className="wrap">
        <button className="btn" type="button" onClick={()=>setConfirm(false)}>Keep drafts</button>
        <button className="btn" type="button" onClick={()=>{discardDrafts();setConfirm(false);}}>Discard all pending entries</button>
      </div>:<button className="link" type="button" onClick={()=>setConfirm(true)}>Discard pending drafts…</button>)}
    </>}
  </aside>;
}
