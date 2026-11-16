// Sirve dist/ en local:
//   node scripts/serve.mjs [puerto]

import {startServer} from './static-server.mjs';

const port = Number(process.argv[2]) || Number(process.env.PORT) || 8080;
const {url} = await startServer(port);
console.log(`ScratchJr web en ${url}`);
