import {execFileSync} from 'node:child_process';
import {appendFileSync,existsSync,mkdirSync,renameSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {privateAddress} from '../server/transport.js';

process.umask(0o077);
const [action,location,value]=process.argv.slice(2);
if(!location||!['init','renew','enrol'].includes(action))throw Error('Usage: private-https.mjs {init|renew} DIR PRIVATE_IP or enrol DIR DEVICE_NAME');
const dir=resolve(location);
const openssl=(...args)=>execFileSync('openssl',args,{cwd:dir,stdio:['inherit','pipe','inherit'],encoding:'utf8'});
const root='root.pem';
const allowlist='device-allowlist.txt';

if(action==='init'){
  if(!privateAddress(value))throw Error('Use a private IPv4 address.');
  mkdirSync(dir,{recursive:true,mode:0o700});
  if(existsSync(join(dir,root))||existsSync(join(dir,'root.key')))throw Error('A test CA already exists in this directory.');
  writeFileSync(join(dir,'root.cnf'),`[req]
distinguished_name = dn
x509_extensions = ca
prompt = no
[dn]
CN = LifeLog Private Test CA
[ca]
basicConstraints = critical,CA:TRUE,pathlen:0
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
`);
  openssl('req','-x509','-newkey','rsa:3072','-nodes','-sha256','-days','90','-config','root.cnf','-keyout','root.key','-out',root);
  openssl('x509','-in',root,'-outform','DER','-out','root.cer');
  writeFileSync(join(dir,allowlist),'',{flag:'wx'});
  issueServer();
}else if(action==='renew'){
  if(!existsSync(join(dir,allowlist)))throw Error('Initialize a private test CA first.');
  issueServer();
}else{
  if(!/^[a-z0-9][a-z0-9-]{0,30}$/.test(value||''))throw Error('Use a short lowercase device name.');
  if(!existsSync(join(dir,allowlist)))throw Error('Initialize a private test CA first.');
  const key=value+'.key',csr=value+'.csr',cert=value+'.pem';
  if(existsSync(join(dir,key))||existsSync(join(dir,cert)))throw Error('That device name is already enrolled.');
  openssl('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=LifeLog '+value,'-keyout',key,'-out',csr);
  writeFileSync(join(dir,'client.ext'),'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=clientAuth\n');
  openssl('x509','-req','-in',csr,'-CA',root,'-CAkey','root.key','-CAcreateserial','-days','30','-sha256','-extfile','client.ext','-out',cert);
  const fingerprint=openssl('x509','-in',cert,'-noout','-fingerprint','-sha256').trim().split('=').at(-1);
  if(!/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/i.test(fingerprint))throw Error('Unable to read the SHA-256 certificate fingerprint.');
  appendFileSync(join(dir,allowlist),fingerprint+'\n');
  console.log('Enrolled '+value);
}

function issueServer(){
  if(!privateAddress(value))throw Error('Use a private IPv4 address.');
  if(!existsSync(join(dir,'server.key')))openssl('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=LifeLog Private LAN','-keyout','server.key','-out','server.csr');
  else openssl('req','-new','-key','server.key','-subj','/CN=LifeLog Private LAN','-out','server.csr');
  writeFileSync(join(dir,'server.ext'),`basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
authorityKeyIdentifier=keyid,issuer
subjectKeyIdentifier=hash
subjectAltName=IP:${value}
`);
  openssl('x509','-req','-in','server.csr','-CA',root,'-CAkey','root.key','-CAcreateserial','-days','30','-sha256','-extfile','server.ext','-out','server-next.pem');

  renameSync(join(dir,'server-next.pem'),join(dir,'server.pem'));
  console.log('Issued a private HTTPS leaf for '+value);
}
