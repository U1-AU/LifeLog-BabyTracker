import React from 'react';
import { Download, Monitor } from 'lucide-react';
import { WorkspaceDirectory } from '../../WorkspaceDirectory.jsx';

export default function MobileMore({ go, simDevice }) {
  return (
    <div className="m-screen-stack mobile-directory">
      <h1 className="m-screen-title">Workspace menu</h1>
      <WorkspaceDirectory go={go} compact/>

      <a className="btn m-full-btn" href="./LifeLog-Presentation.mp4" download="LifeLog-Presentation.mp4">
        <Download size={15} />
        Download Demo Video (MP4)
      </a>

      {!simDevice && (
        <a className="btn m-full-btn" href="/">
          <Monitor size={15} />
          Switch to PC / Browser Version
        </a>
      )}
    </div>
  );
}
