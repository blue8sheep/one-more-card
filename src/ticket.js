function makeTicket({ names, title, wish }) {
  const sheet = document.createElement('canvas');
  sheet.width = 900;
  sheet.height = 1200;
  const c = sheet.getContext('2d'),
    pi = Math.PI;
  const ink = '#214c42',
    jade = '#457361',
    gold = '#dc9841',
    orange = '#d8613e',
    paper = '#fffaf0';
  const font = (size, weight = 550, serif = false) => {
    c.font =
      weight +
      ' ' +
      size +
      'px ' +
      (serif
        ? '"Songti SC", "STSong", "Noto Serif CJK SC", serif'
        : '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif');
  };
  function label(txt, x, y, size, max, weight = 550, color = ink, serif = false) {
    font(size, weight, serif);
    const w = c.measureText(txt).width;
    if (w > max) font((size * max) / w, weight, serif);
    c.fillStyle = color;
    c.fillText(txt, x, y, max);
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    c.fill();
  }
  function line(x1, y1, x2, y2, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function spark(x, y, r, color) {
    c.save();
    c.translate(x, y);
    c.scale(0.79, 1);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -r);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
      c.rotate(pi / 2);
    }
    c.fill();
    c.restore();
  }
  function fire(x, y, r, color) {
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6,
        dx = Math.cos(a) * r,
        dy = Math.sin(a) * r,
        k = i % 2 ? 0.64 : 0.86;
      line(x + dx * 0.34, y + dy * 0.34, x + dx * k, y + dy * k, 5, color);
      dot(x + dx, y + dy, i % 2 ? 3 : 4, color);
    }
    spark(x, y, r * 0.2, gold);
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineCap = 'round';
  c.fillStyle = ink;
  c.fillRect(0, 0, 900, 1200);
  // The two cutouts and the perforation form the ticket stub.
  c.beginPath();
  c.roundRect(55, 50, 790, 1100, 43);
  c.fillStyle = paper;
  c.fill();
  c.beginPath();
  c.roundRect(76, 71, 748, 1058, 28);
  c.strokeStyle = '#e9cb98';
  c.lineWidth = 2;
  c.stroke();
  for (const x of [55, 845]) {
    dot(x, 875, 36, '#e9cb98');
    dot(x, 875, 33, ink);
  }
  c.setLineDash([8, 14]);
  line(103, 875, 797, 875, 3, '#daa866');
  c.setLineDash([]);
  line(149, 139, 277, 139, 2, gold);
  line(623, 139, 751, 139, 2, gold);
  spark(297, 139, 10, gold);
  spark(603, 139, 10, gold);
  label('新 年 礼 品 券', 450, 140, 35, 266, 650, jade);
  fire(237, 261, 62, orange);
  fire(664, 254, 76, jade);
  [
    [161, 347, 14],
    [304, 356, 20],
    [337, 215, 14],
    [548, 212, 13],
    [585, 344, 15],
    [728, 360, 20],
  ].forEach(([x, y, r]) => spark(x, y, r, gold));
  // A gift tied with a golden ribbon.
  c.save();
  c.translate(450, 304);
  c.rotate(-0.065);
  const box = (x, y, w, h, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  c.strokeStyle = gold;
  c.lineWidth = 15;
  for (const k of [1, -1]) {
    c.beginPath();
    c.moveTo(0, -43);
    c.bezierCurveTo(14 * k, -125, 110 * k, -60, 0, -43);
    c.stroke();
  }
  box(-78, -29, 156, 99, 13, orange);
  box(-78, -23, 156, 18, 2, '#be4c32');
  box(-91, -49, 182, 36, 8, '#e77a4b');
  box(-14, -49, 28, 119, 1, '#f9c766');
  spark(-46, 27, 13, '#ffe6ad');
  spark(46, 27, 13, '#ffe6ad');
  c.restore();
  label(title, 450, 461, 63, 654, 700, ink, true);
  line(322, 534, 427, 534, 2, '#e0bf8c');
  line(473, 534, 578, 534, 2, '#e0bf8c');
  spark(450, 534, 11, gold);
  // Segment by grapheme where possible, so emoji and combining marks stay together.
  const copy = String(wish).trim().replace(/\s+/gu, ' ');
  const chars =
    typeof Intl.Segmenter === 'function'
      ? Array.from(
          new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(copy),
          (part) => part.segment,
        )
      : Array.from(copy);
  let lines = [],
    size = 40;
  for (; size >= 25; size--) {
    font(size, 500);
    const width = Math.min(
      616,
      Math.max(
        340,
        c.measureText(copy).width / Math.max(1, Math.ceil(c.measureText(copy).width / 610)) +
          size * 0.72,
      ),
    );
    let row = '';
    lines = [];
    for (const ch of chars) {
      if (row && c.measureText(row + ch).width > width && !/^[，。！？、；：”’）》」]/u.test(ch)) {
        lines.push(row);
        row = '';
      }
      row += ch;
    }
    if (row) lines.push(row);
    if (lines.length <= 4) break;
  }
  const gap = Math.min(59, 204 / Math.max(1, lines.length));
  lines.forEach((s, i) => label(s, 450, 663 + (i - (lines.length - 1) / 2) * gap, size, 649, 500));
  label('想用的时候，把这张券亮给我看。', 450, 809, 29, 640, 450, '#67786b');
  label('送 券 人', 272, 947, 28, 275, 650, jade);
  label('收 券 人', 628, 947, 28, 275, 650, jade);
  label(names[0], 272, 1025, 38, 275, 650);
  label(names[1], 628, 1025, 38, 275, 650);
  c.fillStyle = orange;
  c.beginPath();
  c.moveTo(450, 1045);
  c.bezierCurveTo(382, 1002, 439, 986, 450, 1010);
  c.bezierCurveTo(461, 986, 518, 1002, 450, 1045);
  c.fill();
  for (let i = -3; i <= 3; i++) spark(450 + i * 32, 1091, i === 0 ? 11 : 6, gold);
  return sheet.toDataURL('image/png');
}

let countdown = null;

// Use the same drawings as the player badges. Keeping the image in the page
// lets a downloaded copy of the game export the portraits offline.
const portraits = [];
function portraitUrl(i) {
  if (portraits[i]) return portraits[i];
  const player = document.getElementById('player' + i).cloneNode(true);
  player.querySelector('circle').remove();
  const character = player.innerHTML;
  const star = (x, y, s) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')" d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7" fill="#fffdf5"/>';
  const main = i ? '#a4d9c8' : '#ffcab1',
    fade = i ? '#def2df' : '#ffe8c5';
  const mark = i ? '#489780' : '#c66c53';
  const img = `<svg viewBox="0 0 128 128" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="bg" x1="0" x2="0.3" y1="0" y2="1"><stop stop-color="${main}"/><stop offset="1" stop-color="${fade}"/></linearGradient>
  <pattern id="plaid" width="21" height="21" x="2" y="2" patternUnits="userSpaceOnUse">
    <rect width="9" height="21" fill="#fff" opacity=".19"/><rect width="21" height="9" fill="#fff" opacity=".19"/>
  </pattern>
  <filter id="edge" x="-20%" y="-20%" width="150%" height="150%">
   <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="outline"/>
   <feFlood flood-color="#fffcf2"/><feComposite in2="outline" operator="in" result="sticker"/>
   <feMerge><feMergeNode in="sticker"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
 </defs>
 <rect width="128" height="128" fill="url(#bg)"/>
 <rect width="128" height="128" fill="url(#plaid)"/>
 <ellipse cx="64" cy="105" rx="30" ry="4" fill="${mark}" opacity=".17"/>
 <g transform="translate(64 ${i ? 64 : 63}) rotate(${i ? -8 : 8}) scale(${i ? 1.83 : 1.8}) translate(-30 -30)" filter="url(#edge)">${character}</g>
 <g transform="${i ? 'translate(128 0) scale(-1 1)' : ''}">
   <g transform="translate(90 27) rotate(15)" stroke-linejoin="round">
    <path d="M0 9C-8 4 -13 -3 -8 -7Q-4 -10 0 -5Q5 -10 9 -6Q14 -1 0 9Z" fill="#ee725f" stroke="#fff9ee" stroke-width="1.8"/>
    <path d="M-6 -4L-5 -5" stroke="#ffc1a0" stroke-width="2.6" stroke-linecap="round"/>
   </g>
   ${star(21, 42, 1.03)}${star(104, 86, 0.96)}${star(98, 95, 0.48)}${star(73, 19, 0.65)}
   <circle cx="16" cy="52" r="1.9" fill="#fffdf5"/><circle cx="109" cy="46" r="2.6" fill="#fffdf5"/>
 </g>
 </svg>`;
  portraits[i] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(img);
  return portraits[i];
}

function enablePortraitDownloads() {
  document.querySelectorAll('.pairDownloads a').forEach((link, i) => {
    const img = link.querySelector('img');
    if (img.src.startsWith('data:image/png')) return;
    const exportImage = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1024;
      canvas.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
      portraits[i] = canvas.toDataURL('image/png');
      link.href = img.src = portraits[i];
      link.download = img.alt + '.png';
    };
    if (img.complete && img.naturalWidth) exportImage();
    else img.addEventListener('load', exportImage, { once: true });
  });
}
