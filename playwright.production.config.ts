import {defineConfig} from '@playwright/test';
import base from './playwright.config';
const server=base.webServer;
if(!server||Array.isArray(server))throw new Error('Se requiere un único servidor de pruebas.');
// Production forbids demo access, even on localhost. Test the private gate and public SQL artifacts; never weaken it for fixtures.
export default defineConfig({...base,testDir:'./tests/production',webServer:{...server,command:'npm run start -- --port 3107 --hostname 127.0.0.1',reuseExistingServer:false}});
