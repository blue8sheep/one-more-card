let state = openMode(),
  names = ['炸元宵', '沙琪玛'];
const page = document.getElementById('page'),
  actions = document.getElementById('actions'),
  nav = document.querySelector('nav');
const icons = {
  change: 'M20.5 4v6h-6M3.5 20v-6h6M20.1 9a8.5 8.5 0 0 0-15-2M3.9 15a8.5 8.5 0 0 0 15 2',
  end: 'M8 5v14M16 5v14',
  back: 'M10 5l-7 7 7 7M3 12h18',
  swap: 'M3 8h18l-5-5M21 16H3l5 5',
};
icons.nextTheme = icons.change;
const btn = (go, label, kind = 'minor') =>
  '<button class="' +
  kind +
  '" data-go="' +
  go +
  '">' +
  (icons[go] && kind === 'minor'
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[go] + '"/></svg>'
    : '') +
  label +
  '</button>';
const art = (id) =>
  '<svg class="art" aria-hidden="true" viewBox="0 0 160 96"><use href="#' + id + '"/></svg>';
const avatar = (i, cl = 'avatar') =>
  '<svg class="' + cl + '" aria-hidden="true" viewBox="0 0 60 60"><use href="#player' + i + '"/></svg>';
const nameOf = (i) => names[i].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function who(i, task, cl = '') {
  return (
    '<div class="who p' +
    i +
    ' ' +
    cl +
    '">' +
    avatar(i) +
    '<span>' +
    nameOf(i) +
    '<em>' +
    task +
    '</em></span></div>'
  );
}
function roles(t, first, second, active) {
  return (
    '<div class="roles">' +
    who(t.lead, first, active === 0 ? 'turn on' : 'turn') +
    '<span class="passarrow">→</span>' +
    who(1 - t.lead, second, active === 1 ? 'turn on' : 'turn') +
    '</div>'
  );
}
function opts(list, card = {}) {
  const grid = list.length > 3;
  const items = list.map((str, i) => {
    let icon = '<span class="abc">' + String.fromCharCode(65 + i) + '</span>';
    if (card.topics) icon = '<span class="abc topic">' + card.topics[i] + '</span>';
    if (card.icons)
      icon =
        '<svg class="pickIcon" viewBox="0 0 40 40" aria-hidden="true"><use href="#pick-' +
        card.icons +
        '-' +
        i +
        '"/></svg>';
    if (card.swatches)
      icon = '<i class="swatch" aria-hidden="true" style="background:' + card.swatches[i] + '"></i>';
    const label = card.topics
      ? str.replace(/[^，]+，?/g, (part) => '<span class="phrase">' + part + '</span>')
      : str;
    return (
      '<button class="opt" data-go="choose" data-i="' +
      i +
      '">' +
      icon +
      '<span>' +
      label +
      '</span>' +
      (grid ? '' : '<span aria-hidden="true" class="arrow">›</span>') +
      '</button>'
    );
  });
  return '<div class="options' + (grid ? ' twoCol' : '') + '">' + items.join('') + '</div>';
}
function followFor(card, answer) {
  return Array.isArray(card.more) ? card.more[answer] : card.more;
}
function conversation(lead, question) {
  return (
    '<div class="more chatPrompt"><small>' +
    nameOf(lead) +
    ' 可以问 ' +
    nameOf(1 - lead) +
    '</small>' +
    question +
    '</div>'
  );
}
const more = (s, follow) =>
  s.more
    ? '<div class="more"><small>' +
      nameOf(s.lead) +
      ' 可以接着问 ' +
      nameOf(1 - s.lead) +
      '</small>' +
      follow +
      '</div>' +
      btn('more', '收起追问')
    : btn('more', '再问一句', 'action');
// Only completed turns count. Opening the recap never reveals a pending choice.
const rounds = [];
let mode = 'guess',
  recap = false,
  shop = newShop(),
  closedShop = false;
const saved = { guess: state, ask: openMode('ask') };
const isHit = (r) => r.prediction === r.answer;
const completed = () => rounds.length === quiz.length;
function nextQuestion(q) {
  for (let offset = 1; offset <= quiz.length; offset++) {
    const i = (q + offset) % quiz.length;
    if (!rounds.some((r) => r.q === i)) return i;
  }
  return q;
}
function tab(next) {
  if (mode !== 'shop') saved[mode] = state;
  mode = next;
  recap = false;
  if (mode !== 'shop') state = saved[mode];
}
function gameAction(go, n) {
  if (['guess', 'ask', 'shop'].includes(go)) {
    tab(go);
    return;
  }
  if (go === 'switchDeck' && mode === 'guess' && state.step === 'predict' && !rounds.length) {
    switchGuessDeck(deckIndex, quiz !== coupleCards);
    state = openMode('guess', 0, 0, state.lead);
    return;
  }
  if (go === 'stats') {
    recap = rounds.length > 0;
    return;
  }
  if (go === 'return') {
    recap = false;
    return;
  }
  if (go === 'reset') {
    const start = rounds.length ? 1 - rounds.at(-1).lead : 0;
    switchGuessDeck((deckIndex + 1) % guessDecks.length);
    rounds.length = 0;
    state = openMode('guess', 0, 0, start);
    recap = false;
    return;
  }
  if (mode === 'shop') {
    if (go === 'end') {
      closedShop = true;
      return;
    }
    if (go === 'resume') {
      closedShop = false;
      return;
    }
    shop = shopAdvance(shop, go, n);
    return;
  }
  recap = false;
  if (mode === 'guess') {
    const { q, step, lead, prediction } = state;
    if (go === 'end') {
      state = {
        ...openMode(
          'guess',
          step === 'show' ? nextQuestion(q) : q,
          0,
          step === 'show' ? 1 - lead : lead,
        ),
        step: 'end',
      };
      return;
    }
    if (go === 'resume') {
      state = openMode('guess', q, 0, lead);
      return;
    }
    if (go === 'again' || go === 'change') {
      if (completed()) {
        recap = true;
        return;
      }
      state = openMode('guess', nextQuestion(q), 0, go === 'again' ? 1 - lead : lead);
      return;
    }
    state = advance(state, go, n);
    if (step === 'answer' && state.step === 'show' && !rounds.some((r) => r.q === q)) {
      rounds.push({ q, lead, prediction, answer: state.answer });
      recap = completed();
    }
    return;
  }
  state = advance(state, go, n);
}
function progress() {
  const count = rounds.length;
  if (!count) {
    if (state.step !== 'predict') return '';
    const label = quiz === coupleCards ? '换回混合题' : '换成「关于你」';
    return (
      '<div class="progress firstDeck">' +
      btn('switchDeck', '<span aria-hidden="true">♥</span>' + label, 'see') +
      '</div>'
    );
  }
  return (
    '<div class="progress"><span>已揭晓 ' +
    count +
    ' / ' +
    quiz.length +
    ' 题</span>' +
    btn('stats', '<span aria-hidden="true">♥</span> 看默契', 'see') +
    '</div>'
  );
}
function reviewEntry(r, i) {
  const card = quiz[r.q];
  return (
    '<details class="entry"' +
    (i === rounds.length - 1 ? ' open' : '') +
    '><summary><span>' +
    (i + 1) +
    '　' +
    card.subject +
    '</span><span class="' +
    (isHit(r) ? 'match' : 'new') +
    '">' +
    (isHit(r) ? '猜中了' : '新发现') +
    '</span></summary>' +
    '<p>' +
    card.question +
    '</p><div><small>' +
    nameOf(r.lead) +
    ' 猜</small>' +
    card.choices[r.prediction] +
    '</div>' +
    '<div><small>' +
    nameOf(1 - r.lead) +
    ' 选</small>' +
    card.choices[r.answer] +
    '</div>' +
    conversation(r.lead, followFor(card, r.answer)) +
    '</details>'
  );
}
function renderRecap() {
  const count = rounds.length,
    hit = rounds.filter(isHit).length,
    percent = Math.round((100 * hit) / count);
  const players = [0, 1]
    .map((id) => {
      const played = rounds.filter((r) => r.lead === id);
      return (
        '<div class="scorePlayer">' +
        avatar(id) +
        '<b>' +
        nameOf(id) +
        '</b><small>' +
        (played.length
          ? '猜中 ' + played.filter(isHit).length + ' / ' + played.length + ' 题'
          : '还没猜过') +
        '</small></div>'
      );
    })
    .join('');

  const tagline =
    hit === count
      ? count === 1
        ? '第一题就猜中了！'
        : '这几题，你们全猜中了！'
      : hit === 0
        ? '这回，答案都出乎意料。'
        : '还有 ' + (count - hit) + ' 次，答案出乎意料。';
  const intro =
    '<div class="chip">本局默契度</div><div class="score"><strong>' +
    percent +
    '</strong><span>%</span></div>' +
    '<p>一起答了 <b>' +
    count +
    '</b> 题，猜中 <b>' +
    hit +
    '</b> 题</p><p class="caption">' +
    tagline +
    '</p>' +
    '<div class="playerScores">' +
    players +
    '</div>';
  const actions =
    btn(
      'return',
      state.step === 'show' ? '回到刚揭晓的题' : state.step === 'end' ? '回到结束页' : '继续刚才那题',
      'action',
    ) + (completed() ? btn('newRound', '再开一局') : '');
  const review =
    '<h2>一起回看 <small>最近一题在前</small></h2>' + rounds.map(reviewEntry).reverse().join('');
  page.dataset.step = 'stats';
  page.innerHTML = intro + actions + review + '<p class="caption">默契度只按本局猜中比例计算。</p>';
  document.getElementById('actions').innerHTML =
    btn('return', '返回') + (state.step === 'end' ? '' : btn('end', '今天就到这'));
}

function purse() {
  return (
    '<div class="purse"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="#b97820" stroke-width="1.5" fill="#ffd063"/><circle cx="12" cy="12" r="7" stroke="#ed9c2b" fill="#ffe5a0"/><path d="M12 6 15.5 12 12 18 8.5 12Z" fill="#c67a1f"/></svg>两人共用 <b>' +
    budget +
    '</b> 枚金币</div>'
  );
}
function shopIcon(i) {
  return (
    '<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + shop.theme.shelf[i].icon + '"/></svg>'
  );
}
function rowButton(id, go, label, content, on = false) {
  const toggle = ['toggle'].includes(go);
  return (
    '<button class="' +
    label +
    '" data-go="' +
    go +
    '" data-i="' +
    id +
    '"' +
    (toggle ? ' aria-pressed="' + on + '"' : '') +
    '>' +
    content +
    '</button>'
  );
}
function listings(ids, go = 'toggle') {
  return (
    '<div class="goods">' +
    ids
      .map((i) => {
        const item = shop.theme.shelf[i],
          selected = go === 'toggle' && shop.cart.includes(i);
        return rowButton(
          i,
          go,
          'good',
          shopIcon(i) +
            '<span>' +
            item.label +
            '</span><b>' +
            item.cost +
            ' 枚</b><em aria-hidden="true">' +
            (go === 'buy' ? '›' : selected ? '−' : '+') +
            '</em>',
          selected,
        );
      })
      .join('') +
    '</div>'
  );
}
function browse(go = 'toggle') {
  const { racks } = shop.theme;
  const { ids } = racks[shop.aisle];
  if (shop.theme.short) return listings(ids, go);
  const tabs = racks
    .map(({ name, ids: items }, n) => {
      const picked = go === 'toggle' && items.some((i) => shop.cart.includes(i));
      return (
        '<button data-go="aisle" data-i="' +
        n +
        '" aria-pressed="' +
        (n === shop.aisle) +
        '"' +
        (picked ? ' class="picked" aria-label="' + name + '，有已选商品"' : '') +
        '>' +
        name +
        '</button>'
      );
    })
    .join('');
  const elsewhere = shop.step === 'sale' ? shop.cart.filter((i) => !ids.includes(i)) : [];
  return (
    '<div class="aisles" role="group" aria-label="换个货架">' +
    tabs +
    '</div>' +
    listings(ids, go) +
    (elsewhere.length
      ? '<div class="subline">其他货架已选 <small>点 − 放回</small></div>' + listings(elsewhere)
      : '')
  );
}
function basket(action) {
  const { subtotal, due, left, discount, shortfall } = bill(shop);
  const block = !shop.cart.length ? '先挑一件' : shortfall ? '请减商品' : '';
  const next = action === 'unlock' ? '打开隐藏货架' : '选礼品券';
  let label = '还剩 ' + left + ' 枚',
    detail = '已用 ' + due + ' / ' + balance + ' 枚',
    style = '';
  if (shortfall) {
    label = '再减 ' + shortfall + ' 枚就行';
    detail = '共 ' + subtotal + ' 枚，最多抹 ' + allowance + ' 枚';
    style = ' red';
  } else if (discount) {
    label = '抹掉 ' + discount + ' 枚，都拿走！';
    detail = '原价 ' + subtotal + ' 枚，实收 ' + due + ' 枚';
    style = ' deal';
  }
  return (
    '<div class="ledger' +
    style +
    '">' +
    (discount
      ? '<svg class="shopCat" aria-hidden="true" viewBox="0 0 48 48"><use href="#shopCat"/></svg>'
      : '') +
    '<div><b>' +
    label +
    '</b><small>' +
    detail +
    '</small></div>' +
    '<button data-go="' +
    action +
    '" ' +
    (block ? 'disabled' : '') +
    '>' +
    (block || '下一题 →<small>' + next + '</small>') +
    '</button></div>'
  );
}
function lane(i) {
  const caps = ['加购', '逛隐藏货架', '选券'];
  return (
    '<div class="lane" aria-label="共三题">' +
    caps
      .map(
        (c, j) =>
          '<span class="' +
          (j === i ? 'now' : j < i ? 'past' : '') +
          '"><i>' +
          (j < i ? '✓' : j + 1) +
          '</i>' +
          c +
          '</span>',
      )
      .join('') +
    '</div>'
  );
}
function secretItem(i) {
  const item = shop.theme.shelf[i],
    added = shop.cart.includes(i);
  if (shop.theme.short) {
    const parent = shop.theme.shelf[i - shop.theme.regular.length];
    return rowButton(
      i,
      'toggle',
      'good extra',
      shopIcon(i) +
        '<span><small>' +
        parent.label +
        ' · 解锁</small>' +
        item.label +
        '</span><b>' +
        item.cost +
        ' 枚</b><em aria-hidden="true">' +
        (added ? '−' : '+') +
        '</em>',
      added,
    );
  }
  return rowButton(
    i,
    'toggle',
    'special',
    shopIcon(i) +
      '<span><small>由「' +
      shop.theme.shelf[i - shop.theme.regular.length].label +
      '」解锁</small><b>' +
      item.label +
      '</b><span>' +
      item.story +
      '</span><strong>' +
      item.cost +
      ' 枚　' +
      (added ? '已加入，点这里放回' : '＋ 加入购物车') +
      '</strong></span>',
    added,
  );
}
function sale() {
  const pair = [shop.first, 1 - shop.first]
    .map(
      (i) =>
        '<div class="pickrow">' +
        avatar(i) +
        '<span><b>' +
        nameOf(i) +
        ' 挑了 </b>' +
        shop.theme.shelf[shop.picks[i]].label +
        '</span></div>',
    )
    .join('');
  if (shop.theme.short) {
    return (
      lane(0) +
      '<h1>' +
      shop.theme.sale +
      '</h1>' +
      '<div class="redpacket"><b>红包 ＋' +
      bonus +
      ' 枚</b><span>两人共用 ' +
      balance +
      ' 枚金币</span></div>' +
      pair +
      (shop.picks[0] === shop.picks[1] ? '<p class="mini">选到同一件，只算一次。</p>' : '') +
      basket('unlock') +
      browse()
    );
  }
  return (
    lane(0) +
    '<h1>' +
    shop.theme.sale +
    '</h1>' +
    '<div class="redpacket"><b>新年红包 ＋3</b><span>已到账，共 ' +
    balance +
    ' 枚金币</span></div>' +
    pair +
    '<p class="mini">' +
    (shop.picks[0] === shop.picks[1] ? '挑中同一件，只算一次。' : '两个人一起选。') +
    '点 ＋ 加购，点 − 放回。</p>' +
    basket('unlock') +
    browse() +
    '<p class="mini">每留一件，下一题就多一件隐藏商品。</p>'
  );
}
function secret() {
  const have = shop.theme.regular.filter((i) => shop.cart.includes(i));
  if (shop.theme.short) {
    return (
      lane(1) +
      '<h1>' +
      shop.theme.secret +
      '</h1>' +
      basket('checkout') +
      '<div class="goods">' +
      shop.unlock.map(secretItem).join('') +
      '</div>' +
      '<div class="subline">原购物车 <small>点 − 放回</small></div>' +
      (have.length ? listings(have) : '') +
      '<details id="shelf"><summary>再看看普通商品</summary>' +
      browse() +
      '</details>'
    );
  }
  return (
    lane(1) +
    '<h1>' +
    shop.theme.secret +
    '</h1>' +
    '<p class="mini">想要就点一下，也可以直接去下一题。</p>' +
    basket('checkout') +
    '<div class="secretList">' +
    shop.unlock.map(secretItem).join('') +
    '</div>' +
    '<div class="subline">原购物车 <small>点 − 放回，隐藏商品还在</small></div>' +
    (have.length ? listings(have) : '<p class="mini">原来的商品都已放回。</p>') +
    '<details id="shelf"><summary>再看看普通货架</summary>' +
    browse() +
    '</details>' +
    '<p class="micro">回第一题会恢复当时的购物车，重新解锁。</p>'
  );
}
function direction() {
  return (
    '<div class="sendTo"><b>' +
    nameOf(shop.giver) +
    '</b><span>送给</span><b>' +
    nameOf(1 - shop.giver) +
    '</b>' +
    btn('reverseGift', '⇄ 对调', 'flipGift') +
    '</div>'
  );
}
const pairArt = ['炸元宵', '沙琪玛'];
function pairIllustration(id) {
  if (id === 'avatar') {
    return (
      '<span class="pairPortraits" aria-hidden="true">' +
      pairArt.map((_, i) => '<img src="' + portraitUrl(i) + '" alt="">').join('') +
      '</span>'
    );
  }
  return (
    '<svg class="pairRings" viewBox="0 0 120 86" aria-hidden="true">' +
    [0, 1]
      .map(
        (i) =>
          '<g transform="translate(' +
          (i ? '86 7) rotate(12)' : '33 4) rotate(-13)') +
          '">' +
          '<g fill="none" stroke="#ae7638" stroke-width="3.2"><circle cy="12" r="10"/><path d="M0 22v12"/></g>' +
          '<circle cy="12" r="10" fill="none" stroke="#ffdc88" stroke-width="1.3"/>' +
          '<circle cy="55" r="24" fill="#d2ac71"/><circle cy="53" r="24" fill="#fffdf5"/>' +
          '<use href="#player' +
          i +
          '" x="-21" y="32" width="42" height="42"/>' +
          '<rect x="-3" y="25" width="6" height="9" rx="3" fill="#ffda89" stroke="#b48241" stroke-width="1.5"/></g>',
      )
      .join('') +
    '<use href="#sp" x="58" y="16"/><use href="#sp" x="9" y="38"/></svg>'
  );
}
function wishes() {
  const choices = Object.entries(pairGifts)
    .map(([id, gift]) =>
      rowButton(
        id,
        'pairGift',
        'pairChoice',
        pairIllustration(id) + '<b>' + gift.title + '</b><span>' + gift.caption + '</span>',
      ),
    )
    .join('');
  const other = shop.cart
    .map((i) => {
      const item = shop.theme.shelf[i];
      const label = shop.theme.short ? '' : '<small>' + item.label + '</small>';
      return rowButton(
        i,
        'star',
        'special wish',
        shopIcon(i) +
          '<span>' +
          label +
          '<b>' +
          item.title +
          '</b><span>' +
          item.wish +
          '</span></span>',
      );
    })
    .join('');
  return (
    lane(2) +
    '<h1>二选一，送哪张券？</h1>' +
    direction() +
    '<div class="pairChoices">' +
    choices +
    '</div>' +
    '<details id="otherGifts"><summary>看其他券（' +
    shop.cart.length +
    '）</summary>' +
    '<div class="secretList">' +
    other +
    '</div></details>'
  );
}
function avatarDownloads() {
  if (shop.chosen !== 'avatar') return '';
  return (
    '<section class="pairDownloads"><b>一人一张，刚好一对</b>' +
    '<div>' +
    pairArt
      .map((name, i) => {
        const src = portraitUrl(i);
        const ext = src.startsWith('data:image/png') ? '.png' : '.svg';
        return (
          '<a href="' +
          src +
          '" download="' +
          name +
          '头像' +
          ext +
          '">' +
          '<img src="' +
          src +
          '" alt="' +
          name +
          '头像">保存' +
          name +
          '</a>'
        );
      })
      .join('') +
    '</div><p>也可以长按图片保存</p></section>'
  );
}
function ticketData() {
  const gift = chosenGift(shop);
  return {
    names: [names[shop.giver], names[1 - shop.giver]],
    title: gift.title,
    wish: (shop.drafts[shop.chosen] || '').trim() || gift.wish,
  };
}
function sealed() {
  const gift = chosenGift(shop);
  return (
    art('postoffice') +
    '<div class="chip">你们的新年礼品券</div><h1>' +
    gift.title +
    '</h1>' +
    direction() +
    '<label class="letter">券上的话可以改。<textarea id="wishText" rows="3" maxlength="42" placeholder="留空使用原来的赠言"></textarea></label>' +
    btn('count', '一起倒数 5 秒', 'action') +
    btn('unwrap', '跳过倒数，直接拆礼物')
  );
}
function counting() {
  return (
    '<div class="countBackground">' +
    art('midnight') +
    '<div class="chip">跨年倒计时</div><strong id="digits">' +
    shop.tick +
    '</strong><p>和身边的人，一起倒数吧。</p></div>' +
    btn('unwrap', '直接拆开', 'action')
  );
}
function ticket() {
  const { subtotal, discount, due, left } = bill(shop);
  return (
    '<div class="chip">新年快乐</div><h1>礼物到了，' +
    nameOf(1 - shop.giver) +
    '！</h1>' +
    avatarDownloads() +
    '<img class="ticketImage" src="' +
    makeTicket(ticketData()) +
    '" alt="新年礼品券 · ' +
    chosenGift(shop).title +
    '">' +
    '<a download="新年礼品券.png" class="action" id="saveTicket">保存礼品券图片</a><p class="micro">也可以长按图片保存</p>' +
    '<details class="bill"><summary>购物小票 · 实付 ' +
    due +
    ' 枚，还剩 ' +
    left +
    ' 枚</summary>' +
    shop.cart
      .map((i) => '<p>' + shop.theme.shelf[i].label + '<b>' + shop.theme.shelf[i].cost + ' 枚</b></p>')
      .join('') +
    (discount
      ? '<p>商品合计<b>' +
        subtotal +
        ' 枚</b></p><p class="markdown">猫店长抹零<b>−' +
        discount +
        ' 枚</b></p>'
      : '') +
    '<p>实付<b>' +
    due +
    ' 枚</b></p><p>' +
    budget +
    ' 枚金币 ＋ ' +
    bonus +
    ' 枚红包<b>共 ' +
    balance +
    ' 枚</b></p></details>' +
    '<div class="redo">' +
    btn('replay', '再倒数一次') +
    btn('revise', '换张券') +
    '</div>'
  );
}
function renderShop(keepScroll = false) {
  const { step, first, theme } = shop,
    one = nameOf(first),
    two = nameOf(1 - first);
  const expanded = keepScroll && document.getElementById('shelf')?.open;
  let text = '',
    foot = btn('end', '先歇一下');
  page.dataset.step = closedShop ? 'end' : step;
  page.toggleAttribute('data-brief', !!theme.short && !closedShop);
  if (closedShop) {
    text =
      art('kiosk') +
      '<h1>小卖部休息中</h1><p>购物车留着呢，回来就能接着逛。</p>' +
      btn('resume', '接着逛', 'action');
    foot = '';
  } else if (step === 'intro') {
    text =
      art(theme.art) +
      '<div class="chip">跨年限定 · ' +
      theme.name +
      '</div><h1>' +
      (theme.intro || theme.question) +
      '</h1>' +
      purse() +
      '<div class="guide"><div><b>各挑一件</b><span>' +
      one +
      '先挑，藏好再交给' +
      two +
      '。</span></div>' +
      '<div><b>一起改购物车</b><span>每留一件，解锁一件隐藏商品。</span></div>' +
      '<div><b>送一张新年礼品券</b><span>选一张券，倒数拆礼物。</span></div></div>' +
      btn('startShop', one + '，开始挑', 'action');
    foot = btn('nextTheme', '换个主题') + btn('shopSwap', '换人先挑');
  } else if (step === 'pass') {
    text =
      avatar(1 - first, 'handoffIcon') +
      '<p>' +
      one +
      '已经挑好了</p><h1>把手机交给' +
      two +
      '</h1><p>两人都选好，再一起看购物车。</p>' +
      btn('ready', '我是' + two + '，开始逛', 'action');
  } else if (step === 'buy1' || step === 'buy2') {
    const f = step === 'buy1';
    text =
      art(theme.art) +
      roles({ lead: first }, f ? '先挑一件' : '已挑好', f ? '稍后挑' : '挑一件', f ? 0 : 1) +
      '<h1>' +
      theme.question +
      '</h1>' +
      purse() +
      browse('buy');
    if (f) foot = btn('nextTheme', '换个主题') + btn('shopSwap', '换人先挑') + foot;
  } else if (step === 'sale') text = sale();
  else if (step === 'secret') {
    text = secret();
    foot = btn('revise', '回第一题') + foot;
  } else if (step === 'wish') {
    text = wishes();
    foot = btn('revise', '回购物车') + foot;
  } else if (step === 'sealed') {
    text = sealed();
    foot = btn('revise', '换张券') + foot;
  } else if (step === 'counting') {
    text = counting();
    foot = '';
  } else if (step === 'ticket') {
    text = ticket();
    foot = btn('restart', '再逛一局 · ' + themeAt(shop.round + 1).name + ' →', 'nextShop');
  }
  page.innerHTML = text;
  actions.innerHTML = foot;
  if (expanded && document.getElementById('shelf')) document.getElementById('shelf').open = true;
  if (closedShop) return;
  if (step === 'sealed') {
    const input = document.getElementById('wishText');
    input.value = shop.drafts[shop.chosen] ?? chosenGift(shop).wish;
    input.oninput = () => (shop = { ...shop, drafts: { ...shop.drafts, [shop.chosen]: input.value } });
  }
  if (step === 'ticket') {
    document.getElementById('saveTicket').href = document.querySelector('.ticketImage').src;
    if (shop.chosen === 'avatar') enablePortraitDownloads();
  }
  if (step === 'counting')
    countdown = setInterval(() => {
      shop = shopAdvance(shop, 'tick');
      if (shop.step === 'ticket') paint();
      else document.getElementById('digits').textContent = shop.tick;
    }, 1000);
}

function paint(keepScroll = false) {
  if (!keepScroll) window.scrollTo(0, 0);
  if (mode !== 'shop') page.removeAttribute('data-brief');
  nav.style.display = (mode === 'shop' ? closedShop : state.step === 'end' && !recap) ? 'none' : 'flex';
  nav.querySelectorAll('button').forEach((v) => {
    v.setAttribute('aria-pressed', v.dataset.go === mode);
    v.disabled = v.dataset.go === mode;
  });
  clearInterval(countdown);
  if (mode === 'shop') return renderShop(keepScroll);
  if (recap) return renderRecap();
  const t = state,
    r = quiz[t.q],
    cards = sets[t.s],
    a = nameOf(t.lead),
    b = nameOf(1 - t.lead);
  let text = '',
    left = btn('change', t.mode === 'guess' ? '换一道' : '换一组');
  if (mode === 'guess' && rounds.length >= quiz.length - 1) left = '';
  switch (t.step) {
    case 'predict':
      text =
        art(r.art) +
        roles(t, '先猜', '待回答', 0) +
        '<h1>' +
        r.question +
        '</h1>' +
        opts(r.choices, r) +
        '<div class="note">' +
        a +
        '，猜猜' +
        b +
        '会选哪一项。</div>';
      left += btn('swap', '换人');
      break;
    case 'pass':
      text =
        avatar(1 - t.lead, 'handoffIcon') +
        '<p>' +
        a +
        '的猜测已藏好</p><h1>把手机交给' +
        b +
        '</h1><p>接下来由' +
        b +
        '选自己的答案。</p>' +
        btn('ready', '我是' + b + '，看题', 'action');
      break;
    case 'answer':
      text =
        art(r.art) +
        roles(t, '已猜好', '现在答', 1) +
        '<h1>' +
        r.question +
        '</h1>' +
        opts(r.choices, r) +
        '<div class="note">' +
        b +
        '，按自己的想法选，点完一起揭晓。</div>';
      break;
    case 'show': {
      const match = t.prediction === t.answer;
      text =
        '<div class="chip">一起揭晓</div><h1>' +
        (match ? '这次，想到一块儿了！' : '原来你会选这个！') +
        '</h1><div class="results"><div class="line">' +
        who(t.lead, '猜的是') +
        '<b>' +
        r.choices[t.prediction] +
        '</b></div><div class="line">' +
        who(1 - t.lead, '选的是') +
        '<b>' +
        r.choices[t.answer] +
        '</b></div></div>' +
        conversation(t.lead, followFor(r, t.answer));
      left = completed() ? btn('newRound', '再开一局') : btn('again', '下一题，' + b + '猜');
      break;
    }
    case 'pick':
      text =
        art('letters') +
        roles(t, '挑题', '待回答', 0) +
        '<h1>想问' +
        b +
        '哪一句？</h1>' +
        opts(
          cards.map((v) => v[0]),
          { topics },
        ) +
        '<div class="note">挑一句聊聊，没选中就换一组。</div>';
      left += btn('swap', '换人');
      break;
    case 'read':
      text =
        art('letters') +
        roles(t, '提问', '回答', 1) +
        '<h1>' +
        cards[t.picked][0] +
        '</h1><p>随口说一句就好。</p>' +
        more(t, cards[t.picked][1]) +
        btn('same', '这题也问问' + a, 'askBack');
      left = btn('back', '重新挑') + btn('again', '下一组，换人问');
      break;
    case 'end':
      text =
        '<div class="end">' +
        art('tea') +
        '<div class="chip">' +
        a +
        ' 和 ' +
        b +
        '</div><h1>今天就聊到这儿。</h1><p>谢谢你陪我聊一会儿。</p>' +
        (mode === 'ask'
          ? btn('again', '再玩一题', 'action')
          : completed()
            ? btn('newRound', '再开一局', 'action')
            : btn('resume', '接着猜', 'action')) +
        '</div>';
      break;
  }
  page.dataset.step = t.step;
  page.innerHTML = text + (mode === 'guess' ? progress() : '');
  actions.innerHTML = t.step === 'end' ? '' : left + btn('end', '今天就到这');
}
let unlockAt = 0;
document.querySelector('main').addEventListener('click', (ev) => {
  const v = ev.target.closest('[data-go]');
  if (!v || v.disabled) return;
  const go = v.dataset.go;
  if (
    [
      'choose',
      'ready',
      'buy',
      'startShop',
      'unlock',
      'checkout',
      'restart',
      'count',
      'star',
      'pairGift',
      'unwrap',
    ].includes(go) &&
    performance.now() < unlockAt
  )
    return;
  if (go === 'newRound') {
    document.getElementById('confirmReset').showModal();
    return;
  }
  const local = go === 'toggle' || go === 'aisle';
  gameAction(go, go === 'pairGift' ? v.dataset.i : Number(v.dataset.i));
  paint(local);
  unlockAt = local ? 0 : performance.now() + 280;
});
document.getElementById('resetGame').onclick = () => {
  document.getElementById('confirmReset').close();
  gameAction('reset');
  paint();
};
document.getElementById('help').onclick = () => document.getElementById('rules').showModal();
const editor = document.getElementById('names'),
  fields = [...editor.querySelectorAll('input')];
document.getElementById('players').onclick = () => {
  fields.forEach((field, i) => (field.value = names[i]));
  document.getElementById('error').textContent = '';
  editor.showModal();
};
document.getElementById('cancelEdit').onclick = () => editor.close();
editor.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  const freshNames = fields.map((f) => f.value.trim());
  if (!freshNames.every(Boolean) || freshNames[0] === freshNames[1]) {
    document.getElementById('error').textContent = '给两位玩家各取一个不同的名字吧。';
    return;
  }
  names = freshNames;
  editor.close();
  paint();
};
function openGameLink() {
  if (location.hash === '#shop') tab('shop');
  if (location.hash === '#ask' || !location.hash) tab('ask');
  if (location.hash === '#guess') tab('guess');
  if (location.hash === '#couple') {
    tab('guess');
    if (state.step === 'predict' && !rounds.length && quiz !== coupleCards) gameAction('switchDeck');
  }
  paint();
}
window.addEventListener('hashchange', openGameLink);
openGameLink();
