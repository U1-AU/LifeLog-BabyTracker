import {X509Certificate} from 'node:crypto';
import https from 'node:https';
import {isIP} from 'node:net';
import {readFileSync} from 'node:fs';
export function privateAddress(ip){return isIP(ip)===4&&(/^(127\.|10\.|192\.168\.)/.test(ip)||/^172\.(1[6-9]|2\d|3[01])\./.test(ip));}
// A deployment operator supplies a reviewed CA, server identity and enrolled devices.
// Never derive network trust from headers or a client's browser identifier.
export function trustedTransport({host,port,cert,key,ca,allowlist,workerBootstrap=false}){
 if(!privateAddress(host)||!Number.isInteger(port)||port<1||port>65535)throw Error('Choose a single loopback or private IPv4 interface and a valid port.');
 const origin='https://'+host+':'+port;
 const certificate=readFileSync(cert);
 const leaf=new X509Certificate(certificate);
 const now=Date.now();
 if(!leaf.checkIP(host)||Date.parse(leaf.validFrom)>now||Date.parse(leaf.validTo)<=now){
   throw Error('The LifeLog certificate must be current and match the private IPv4 address. Renew the server leaf before restarting.');
 }
 const options={cert:certificate,key:readFileSync(key),ca:readFileSync(ca),requestCert:true,rejectUnauthorized:!workerBootstrap,minVersion:'TLSv1.3'};
 return {origin,host,port,create:handler=>https.createServer(options,handler),allows:req=>{
   // Background browsers can fetch this static script before they can select a client identity.
   if(workerBootstrap&&(req.method==='GET'||req.method==='HEAD')&&req.url==='/sw.js')return true;
   if(!req.socket.authorized)return false;const fp=req.socket.getPeerCertificate().fingerprint256;const approved=readFileSync(allowlist,'utf8').split(/\r?\n/).map(s=>s.trim().toUpperCase()).filter(Boolean);return !!fp&&approved.includes(fp);}};
}
