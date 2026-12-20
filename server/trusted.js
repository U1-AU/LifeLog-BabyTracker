import {resolve} from 'node:path';import {createApp} from './main.js';import {trustedTransport} from './transport.js';
process.umask(0o077);
const net=trustedTransport({host:process.env.LIFELOG_LAN_IP,port:Number(process.env.PORT||8443),cert:process.env.LIFELOG_TLS_CERT,key:process.env.LIFELOG_TLS_KEY,ca:process.env.LIFELOG_CLIENT_CA,allowlist:process.env.LIFELOG_DEVICE_ALLOWLIST,workerBootstrap:process.env.LIFELOG_PUSH_WORKER_BOOTSTRAP==='1'});
createApp(process.env.LIFELOG_DATA||resolve('.private'),net).server.listen(net.port,net.host,()=>console.log('Certificate-gated LifeLog listening at '+net.origin));

