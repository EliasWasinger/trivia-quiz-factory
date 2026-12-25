// Theme skins shared by template.html (questions) and cards.html (intro, outro, thumbnails).
/* ---------- Theme skins ---------- */
window.THEMES = {
  flags: { series: 'Guess the Flag', silhouette: false, vars: {
      '--bg': 'radial-gradient(1200px 800px at 30% 40%, #13254a, #070e1f 70%)', '--ink': '#f3ead6', '--accent': '#d9b45b',
      '--onaccent': '#0b1630', '--display': "'Cinzel', serif", '--qfont': "'Playfair Display', serif", '--numfont': "'Cinzel', serif", '--pill': 'rgba(255,255,255,.05)',
      '--pillborder': 'rgba(217,180,91,.45)', '--track': 'rgba(217,180,91,.18)', '--timerbg': '#0b1630', '--radius': '6px',
      '--lradius': '50%', '--factbg': 'rgba(217,180,91,.08)', '--glow': 'none', '--sil': '#000', '--silfx': 'none' },
    frameCss: 'border:3px solid #d9b45b; outline:1px solid rgba(217,180,91,.5); outline-offset:-16px; background:linear-gradient(160deg,#0f1f40,#0a1530);',
    imgCss: 'filter: drop-shadow(0 18px 28px rgba(0,0,0,.55));',
    decor: `<svg width='1920' height='1080'><defs><pattern id='d' width='60' height='60' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'>
      <line x1='0' y1='0' x2='0' y2='60' stroke='rgba(217,180,91,.05)' stroke-width='2'/></pattern></defs><rect width='1920' height='1080' fill='url(#d)'/>
      <rect x='30' y='20' width='1860' height='1040' fill='none' stroke='rgba(217,180,91,.25)' stroke-width='1.5'/></svg>` },

  countries: { series: 'Guess the Country', silhouette: true, vars: {
      '--bg': 'radial-gradient(1400px 900px at 40% 45%, #f4e6c4, #d9c095 75%, #b89a68)', '--ink': '#3b2a1a', '--accent': '#8b2e1f',
      '--onaccent': '#f4e6c4', '--display': "'Playfair Display', serif", '--numfont': "'Playfair Display', serif",
      '--pill': 'rgba(255,248,230,.55)', '--pillborder': 'rgba(59,42,26,.35)', '--track': 'rgba(59,42,26,.15)', '--timerbg': '#f4e6c4',
      '--radius': '4px', '--lradius': '4px', '--factbg': 'rgba(255,248,230,.6)', '--glow': 'none', '--sil': '#3b2a1a', '--silfx': 'none' },
    frameCss: 'border:2px solid rgba(59,42,26,.6); background:repeating-linear-gradient(0deg,transparent 0 68px,rgba(59,42,26,.08) 68px 70px),repeating-linear-gradient(90deg,transparent 0 68px,rgba(59,42,26,.08) 68px 70px), rgba(255,248,230,.35); box-shadow: inset 0 0 60px rgba(120,80,30,.25);',
    imgCss: 'mix-blend-mode: multiply; filter: sepia(.35);',
    decor: `<svg width='1920' height='1080'><g transform='translate(1730 120)' stroke='#8b2e1f' fill='none' opacity='.35'>
      <circle r='62'/><circle r='48' stroke-dasharray='3 5'/><path d='M0-80 L10 0 L0 80 L-10 0Z' fill='#8b2e1f'/><path d='M-80 0 L0 10 L80 0 L0-10Z'/>
      <text y='-88' text-anchor='middle' fill='#8b2e1f' stroke='none' font-family='Playfair Display' font-size='22'>N</text></g></svg>` },

  food: { series: 'Guess the Dish', silhouette: false, vars: {
      '--bg': 'linear-gradient(135deg,#f7f0e3,#efe3cd)', '--ink': '#3a2a20', '--accent': '#b5652b', '--onaccent': '#fff8ee',
      '--display': "'Playfair Display', serif", '--numfont': "'Playfair Display', serif", '--pill': '#fffaf1',
      '--pillborder': 'rgba(181,101,43,.35)', '--track': 'rgba(181,101,43,.15)', '--timerbg': '#fffaf1', '--radius': '60px',
      '--lradius': '50%', '--factbg': '#fffaf1', '--glow': 'none', '--sil': '#000', '--silfx': 'none' },
    frameCss: 'background:#fffaf1; border:2px solid #b5652b; outline:1px solid rgba(181,101,43,.5); outline-offset:-14px; border-radius:18px; box-shadow:0 24px 60px rgba(90,50,20,.18);',
    imgCss: 'filter: drop-shadow(0 22px 26px rgba(60,30,10,.35));',
    seriesFont: "'Great Vibes', cursive", seriesSize: '64px', seriesCase: 'none',
    decor: `<svg width='1920' height='1080'><g fill='none' stroke='rgba(181,101,43,.25)' stroke-width='2'>
      <path d='M60 1030 Q960 1000 1860 1030'/><circle cx='1780' cy='150' r='46'/><circle cx='1780' cy='150' r='32'/></g></svg>` },

  celebs: { series: 'Guess the Star · 1950s', silhouette: true, vars: {
      '--bg': 'radial-gradient(1100px 800px at 30% 50%, #1d1a14, #0a0907 75%)', '--ink': '#f2e6c9', '--accent': '#e0c27a',
      '--onaccent': '#14110b', '--display': "'Poiret One', 'Cinzel', serif", '--numfont': "'Cinzel', serif",
      '--pill': 'rgba(224,194,122,.06)', '--pillborder': 'rgba(224,194,122,.5)', '--track': 'rgba(224,194,122,.16)', '--timerbg': '#14110b',
      '--radius': '0px', '--lradius': '0px', '--factbg': 'rgba(224,194,122,.07)', '--glow': '0 0 18px rgba(224,194,122,.35)',
      '--sil': 'linear-gradient(180deg,#f3dc9c,#b8913f)', '--silfx': 'drop-shadow(0 0 22px rgba(224,194,122,.35))' },
    frameCss: 'border:2px solid #e0c27a; background:repeating-conic-gradient(from 0deg at 50% 100%, rgba(224,194,122,.07) 0 4deg, transparent 4deg 10deg), #110f0a;',
    imgCss: '',
    frameDecor: `<svg width='1000' height='690' style='position:absolute;inset:0'><g stroke='#e0c27a' fill='none' stroke-width='2'>
      <path d='M14 90 L14 14 L90 14 M30 70 L30 30 L70 30'/><path d='M986 90 L986 14 L910 14 M970 70 L970 30 L930 30'/>
      <path d='M14 600 L14 676 L90 676 M30 620 L30 660 L70 660'/><path d='M986 600 L986 676 L910 676 M970 620 L970 660 L930 660'/></g></svg>`,
    decor: `<svg width='1920' height='1080'><g stroke='rgba(224,194,122,.22)' fill='none'><path d='M0 1060 H1920'/><path d='M0 1066 H1920'/>
      <path d='M960 0 V20 M940 0 L960 20 L980 0'/></g></svg>` },

  brands: { series: 'Guess the Brand · 1980s', silhouette: true, vars: {
      '--bg': 'linear-gradient(180deg,#120428 0%,#2a0a4a 58%,#0b0217 100%)', '--ink': '#f5eaff', '--accent': '#ff4fd8',
      '--onaccent': '#12031f', '--display': "'Orbitron', sans-serif", '--qfont': "'Inter', sans-serif", '--numfont': "'Orbitron', sans-serif",
      '--pill': 'rgba(57,230,255,.06)', '--pillborder': 'rgba(57,230,255,.55)', '--track': 'rgba(255,79,216,.18)', '--timerbg': '#12031f',
      '--radius': '14px', '--lradius': '10px', '--factbg': 'rgba(57,230,255,.07)', '--glow': '0 0 16px rgba(255,79,216,.7)',
      '--sil': '#39e6ff', '--silfx': 'drop-shadow(0 0 18px rgba(57,230,255,.8))' },
    frameCss: 'border:3px solid #39e6ff; border-radius:18px; box-shadow:0 0 30px rgba(57,230,255,.5), inset 0 0 40px rgba(57,230,255,.15); background:rgba(10,2,25,.7);',
    imgCss: '', seriesSize: '40px',
    decor: `<svg width='1920' height='1080'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffb347'/><stop offset='1' stop-color='#ff4fd8'/></linearGradient></defs>
      <circle cx='1530' cy='1010' r='130' fill='url(#s)' opacity='.3'/>
      <g stroke='rgba(255,79,216,.35)' stroke-width='2'>${Array.from({length:9},(_,i)=>`<line x1='0' x2='1920' y1='${880+i*i*3+i*8}' y2='${880+i*i*3+i*8}'/>`).join('')}
      ${Array.from({length:25},(_,i)=>`<line x1='${960+(i-12)*40}' y1='880' x2='${960+(i-12)*260}' y2='1080'/>`).join('')}</g></svg>` },
};

// Themes that reuse a skin with their own series title.
THEMES.states = { ...THEMES.countries, series: 'Guess the US State' };
THEMES.capitals = { ...THEMES.countries, series: 'Guess the Capital', silhouette: false };

// Christmas skin: pine green, cranberry and gold, falling snow. EB Garamond covers Greek; Noto Color Emoji draws emoji clues.
THEMES.xmas = { series: 'Christmas Quiz', silhouette: false, vars: {
    '--bg': 'radial-gradient(1300px 900px at 35% 40%, #1d4a35, #0d2a1e 70%, #08190f)', '--ink': '#fbf3e4', '--accent': '#e3b448',
    '--onaccent': '#13281c', '--display': "'Playfair Display', 'EB Garamond', 'Noto Color Emoji', serif", '--qfont': "'Playfair Display', 'EB Garamond', serif",
    '--numfont': "'Playfair Display', 'EB Garamond', serif", '--pill': 'rgba(255,255,255,.07)', '--pillborder': 'rgba(227,180,72,.5)',
    '--track': 'rgba(227,180,72,.2)', '--timerbg': '#13281c', '--radius': '14px', '--lradius': '50%', '--factbg': 'rgba(176,32,44,.28)',
    '--glow': 'none', '--sil': '#000', '--silfx': 'none', '--clueink': '#5e1119', '--capink': '#8f1d2a' },
  frameCss: 'border:3px solid #e3b448; outline:2px dashed rgba(176,32,44,.9); outline-offset:-14px; border-radius:16px; background:linear-gradient(160deg,#fbf3e4,#efe2c6); box-shadow:0 26px 60px rgba(0,0,0,.45);',
  imgCss: 'filter: drop-shadow(0 16px 24px rgba(40,20,10,.35));',
  seriesFont: "'Mountains of Christmas', 'EB Garamond', serif", seriesSize: '60px', seriesCase: 'none',
  decor: `<svg width='1920' height='1080'><g fill='#fff'>${Array.from({ length: 70 }, (_, i) => {
      const x = (i * 277) % 1920, y = (i * 151) % 1080, r = 1.5 + (i % 4);
      return `<circle cx='${x}' cy='${y}' r='${r}' opacity='${(0.15 + (i % 5) * 0.08).toFixed(2)}'/>`; }).join('')}</g>
    <g transform='translate(1760 130)' fill='none' stroke='#e3b448' stroke-width='4' opacity='.7'>${[0, 60, 120].map((a) =>
      `<g transform='rotate(${a})'><line x1='0' y1='-64' x2='0' y2='64'/><path d='M-14 -46 L0 -32 L14 -46 M-14 46 L0 32 L14 46'/></g>`).join('')}</g>
    <path d='M0 1040 Q480 1000 960 1040 T1920 1040 V1080 H0Z' fill='rgba(255,255,255,.18)'/></svg>` };

// Photo and word themes. Animals: deep jungle green and amber. Fruits: the light kitchen skin. Vowels: the flag skin in ink blue.
THEMES.animals = { series: 'Guess the Animal', silhouette: false, vars: {
    '--bg': 'radial-gradient(1300px 900px at 35% 40%, #1f4a3a, #0c2620 70%, #071712)', '--ink': '#f6f1e2', '--accent': '#f2a93b', '--onaccent': '#0c2620',
    '--display': "'Playfair Display', serif", '--numfont': "'Playfair Display', serif", '--pill': 'rgba(255,255,255,.07)', '--pillborder': 'rgba(242,169,59,.5)',
    '--track': 'rgba(242,169,59,.2)', '--timerbg': '#0c2620', '--radius': '18px', '--lradius': '50%', '--factbg': 'rgba(242,169,59,.12)', '--glow': 'none', '--sil': '#000', '--silfx': 'none' },
  frameCss: 'border:3px solid #f2a93b; border-radius:20px; background:#0a1f19; box-shadow:0 26px 60px rgba(0,0,0,.45);', imgCss: '',
  decor: `<svg width='1920' height='1080'><g fill='rgba(255,255,255,.035)'>${Array.from({ length: 14 }, (_, i) => `<path transform='translate(${(i * 389) % 1920} ${(i * 211) % 1080}) rotate(${i * 47}) scale(${1 + (i % 3) * .5})' d='M0 0 C40 -50 120 -50 170 0 C120 50 40 50 0 0Z'/>`).join('')}</g></svg>` };
THEMES.fruits = { ...THEMES.food, series: 'Guess the Fruit', imgCss: '' };
THEMES.vowels = { ...THEMES.flags, series: 'Country Without Vowels', vars: { ...THEMES.flags.vars, '--clueink': '#d9b45b' } };
// New Year: midnight blue and gold, with fireworks. Same country silhouettes as the "countries" theme.
THEMES.newyear = { ...THEMES.flags, series: 'New Year Quiz', silhouette: true,
  vars: { ...THEMES.flags.vars, '--bg': 'radial-gradient(1300px 1000px at 50% 30%, #2a2160, #0c0a24 75%)', '--accent': '#f4cd6a', '--onaccent': '#17123a',
    '--timerbg': '#17123a', '--track': 'rgba(244,205,106,.2)', '--pillborder': 'rgba(244,205,106,.5)', '--factbg': 'rgba(244,205,106,.1)', '--sil': '#f4cd6a',
    '--qfont': "'Playfair Display', 'Noto Color Emoji', serif", '--display': "'Playfair Display', serif", '--capink': '#f4cd6a' },
  frameCss: 'border:3px solid #f4cd6a; border-radius:16px; background:#17123a; box-shadow:0 26px 60px rgba(0,0,0,.45);', imgCss: '',
  decor: `<svg width='1920' height='1080'>${[[1225, 62, 52, '#f4cd6a'], [700, 960, 120, '#ff7aa8'], [1190, 940, 85, '#7fd6ff']].map(([x, y, r, c]) =>
    `<g transform='translate(${x} ${y})' stroke='${c}' stroke-width='3' stroke-linecap='round' opacity='.5'>${Array.from({ length: 16 }, (_, i) =>
      `<path transform='rotate(${i * 22.5})' d='M0 -${r * .35} V-${r * (i % 2 ? .75 : 1)}'/>`).join('')}</g>`).join('')}</svg>` };
