import https from 'node:https';
import {isIP} from 'node:net';
import {readFileSync} from 'node:fs';
export function privateAddress(ip){return isIP(ip)===4&&(/^(127\.|10\.|192\.168\.)/.test(ip)||/^172\.(1[6-9]|2\d|3[01])\./.test(ip));}
// A deployment operator supplies a reviewed CA, server identity and enrolled devices.
// Never derive network trust from headers or a client's browser identifier.
export function trustedTransport({host,port,cert,key,ca,allowlist}){
 if(!privateAddress(host)||!Number.isInteger(port)||port<1||port>65535)throw Error('Choose a single loopback or private IPv4 interface and a valid port.');
 const origin='https://'+host+':'+port;
 const options={cert:readFileSync(cert),key:readFileSync(key),ca:readFileSync(ca),requestCert:true,rejectUnauthorized:true,minVersion:'TLSv1.3'};
 return {origin,host,port,create:handler=>https.createServer(options,handler),allows:req=>{if(!req.socket.authorized)return false;const fp=req.socket.getPeerCertificate().fingerprint256;const approved=readFileSync(allowlist,'utf8').split(/\r?\n/).map(s=>s.trim().toUpperCase()).filter(Boolean);return !!fp&&approved.includes(fp);}};
}
