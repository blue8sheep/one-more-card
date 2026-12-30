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
