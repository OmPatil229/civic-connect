import fs from 'node:fs'
import sharp from 'sharp'
const read=f=>fs.readFileSync(f,'utf8'), b64=f=>fs.readFileSync(f).toString('base64')
const faces='@font-face{font-family:DM;src:url(data:font/woff2;base64,'+b64('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2')+') format("woff2");font-weight:100 1000;font-display:swap}'
const list='map-pin map-pinned bell bookmark circle-user-round user-round compass plus minus x search check triangle-alert trash-2 droplets lightbulb waves megaphone layers-3 locate-fixed sliders-horizontal arrow-left arrow-right arrow-up-right chevron-down chevron-up chevron-right clock-3 circle-check list-filter list map radius panels-top-left briefcase-business settings-2 log-out shield-check camera image-plus circle-help info house flag messages-square send files file-text wrench hammer shield clipboard-list navigation bookmark-check users-round circle-dot circle parking-square tree-pine hospital coffee shopping-bag bus utensils graduation-cap train-front eye eye-off list-checks route dot layout-grid ellipsis-vertical map-pin-plus external-link lock-keyhole refresh-cw check-check pencil square-pen cross bell-ring bell-off calendar-days mail history image circle-alert'.split(' ')
let icons=''
for(const n of list){
 const file='node_modules/lucide-static/icons/'+n+'.svg'
 if(!fs.existsSync(file)){console.log(n);continue}
 icons+='<symbol id="i-'+n+'" viewBox="0 0 24 24">'+read(file).split(/<svg[^>]*>/)[1].split('</svg>')[0]+'</symbol>'
}
const sprite=(await sharp('src/incidents.png').webp({quality:87}).toBuffer()).toString('base64')
const licenses=['@fontsource-variable/dm-sans','lucide-static'].map(x=>read('node_modules/'+x+'/LICENSE')).join('\n')
const page=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f6f9fd">
<title>Civic Connect · Surat</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 40'%3E%3Cpath fill='%231469ed' d='M18 40Q1 23 1 17a17 17 0 0 1 34 0Q35 23 18 40Z'/%3E%3Ccircle cx='18' cy='17' r='8' fill='white'/%3E%3C/svg%3E">
<style>${faces}.photo.sample{background-image:url(data:image/webp;base64,${sprite})}
${read('src/style.css')}</style>
</head>
<body>
<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${icons}</defs></svg>
<main id="app">
 <div id="map"><canvas aria-label="Map of Surat" tabindex="0"></canvas><div id="markers"></div></div>
 <div id="tools"></div>
 <section id="panel"></section><nav id="nav" aria-label="Main"></nav>
 <div id="floating"></div>
</main>
<dialog id="modal"></dialog>
<div role="status" id="toast" hidden></div>
<script type="application/json" id="mapdata">${read('src/surat.json').replace(/</g,'\\u003c')}</script>
<script>
'use strict'
${['state','map','ui','forms'].map(x=>read('src/'+x+'.js')).join('\n')}
render()
</script>
<!--
Map data © OpenStreetMap contributors, ODbL 1.0. Vector extract from OpenFreeMap / OpenMapTiles.
The embedded mapdata extract is available under https://opendatacommons.org/licenses/odbl/1-0/
Demo photography made with the built-in image generation tool.
${read('src/image-prompt.txt')}
${licenses}
-->
</body></html>`
fs.writeFileSync('index.html',page)
console.log('Bundle',page.length)
