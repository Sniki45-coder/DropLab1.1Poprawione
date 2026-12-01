import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const bridge=readFileSync(new URL('./cloud_bridge.mjs',import.meta.url),'utf8');
const portal=readFileSync(new URL('./portal.mjs',import.meta.url),'utf8');

// '/' serves the landing page. 'profile' serves the authenticated project dashboard.
assert.match(portal,/const allowedViews=new Set\(\['home','pricing','profile','contact'\]\)/);
assert.match(portal,/if\(!user\)return show\('authPanel'\);\s*show\('dashboard'\);await refresh\(\)/);

// Inspect the exact finished-project button handler.
const start=html.indexOf("$('#dl-finish-projects').addEventListener('click'");
const end=html.indexOf("$('#dl-finish-new').addEventListener('click'",start);
assert(start>=0&&end>start,'No finished-project return handler found');
const handler=html.slice(start,end);
assert.match(handler,/location\.assign\('\/\?view=profile'\)/);
assert.doesNotMatch(handler,/location\.assign\('\/'\)/);
assert.match(handler,/await confirmFinishedProjectSaved\(status\)/);

assert.match(html,/href="\/\?view=profile">← Moje projekty/);
assert.match(bridge,/back\.href='\/\?view=profile';back\.textContent='← Moje projekty'/);
assert.doesNotMatch(bridge,/back\.href='\/'/);
assert.doesNotMatch(html,/if\(window\.DLCloud\)\{location\.assign\('\/'\);return;/);
assert.match(html,/location\.assign\('\/\?view=profile&new=1'\)/);

console.log('PASS v5.21.1: All My projects paths open authenticated profile; new-project modal route preserved');
