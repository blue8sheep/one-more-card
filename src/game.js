let deckIndex = 0,
  quiz = guessDecks[0];
function switchGuessDeck(index, couples = false) {
  deckIndex = index;
  quiz = couples ? coupleCards : guessDecks[index];
}

// Product ids are local to one theme. The matching surprise sits one shelf further on.
function makeTheme({ aisles, ...copy }, index) {
  const pairs = aisles.flatMap((a) => a.pairs);
  const shelf = [...pairs.map(([base]) => base), ...pairs.map(([, hidden]) => hidden)].map(
    ([label, cost, icon, title, wish, story]) => ({ label, cost, icon, title, wish, story }),
  );
  let nextId = 0;
  const racks = aisles.map(({ name, pairs }) => ({ name, ids: pairs.map(() => nextId++) }));
  return { ...copy, index, shelf, racks, regular: racks.flatMap((r) => r.ids) };
}
const shopThemes = [
  {
    name: '人生彩蛋',
    art: 'kiosk',
    intro: '给新的一年买点快乐',
    question: '你最想买哪一件？',
    sale: '多了 3 枚，还想买什么？',
    secret: '柜台下还有这些，换不换？',
    aisles: originalAisles,
  },
  {
    name: '突然放假',
    art: 'morning',
    question: '放假想干嘛？',
    sale: '还想做什么？',
    secret: '再加点什么？',
    stock: holidays,
  },
  {
    name: '读心耳机',
    art: 'letters',
    question: '最想听哪件事？',
    sale: '还想问哪句？',
    secret: '想追问哪句？',
    stock: questions,
  },
  {
    name: '换个剧本',
    art: 'movie',
    question: '想怎么认识我？',
    sale: '再挑个相遇场景？',
    secret: '接下来发生什么？',
    stock: meetings,
  },
].map(({ stock, ...theme }, index) => {
  if (!stock) return [makeTheme(theme, index)];
  // Offer just four pairs at a time. Everyone sees the same four for the whole round.
  const batches = [];
  for (let i = 0; i < stock.length; i += 4) {
    batches.push(
      makeTheme({ ...theme, short: true, aisles: [{ pairs: stock.slice(i, i + 4) }] }, index),
    );
  }
  return batches;
});
function themeAt(round) {
  const batches = shopThemes[round % shopThemes.length];
  return batches[Math.floor(round / shopThemes.length) % batches.length];
}
// 结账后可直接选的礼物，使用文字标识，与购物车里的数字商品编号分开。
const pairGifts = {
  avatar: {
    title: '情侣头像券',
    caption: '换上成对的头像',
    wish: '咱俩一起换上情侣头像。你先挑一张，另一张归我。',
  },
  trinket: {
    title: '情侣小物券',
    caption: '一对钥匙扣',
    wish: '下次逛街，我陪你挑一对钥匙扣，一人一个。',
  },
};

function chosenGift(s) {
  return pairGifts[s.chosen] ?? s.theme.shelf[s.chosen];
}

const budget = 10,
  bonus = 3,
  allowance = 2;
const balance = budget + bonus;
function newShop(first = 0, round = 0, step = 'intro') {
  return {
    step,
    round,
    theme: themeAt(round),
    aisle: 0,
    first,
    giver: first,
    picks: [null, null],
    cart: [],
    unlock: [],
    chosen: null,
    drafts: {},
    tick: 5,
  };
}
function bill(s) {
  // Only the current basket counts. The two stops share a single adjustment.
  const subtotal = s.cart.reduce((sum, i) => sum + s.theme.shelf[i].cost, 0);
  const over = Math.max(0, subtotal - balance);
  const discount = over <= allowance ? over : 0;
  const due = subtotal - discount;
  return {
    subtotal,
    discount,
    due,
    left: Math.max(0, balance - due),
    shortfall: Math.max(0, over - allowance),
  };
}
function shopAdvance(s, go, n) {
  const { step, first, cart } = s;
  const { regular, racks } = s.theme;
  const change = (step, patch = {}) => ({ ...s, step, ...patch });
  if (
    go === 'aisle' &&
    ['buy1', 'buy2', 'sale', 'secret'].includes(step) &&
    Number.isInteger(n) &&
    racks[n]
  )
    return { ...s, aisle: n };
  if ((step === 'intro' || step === 'buy1') && go === 'nextTheme')
    return newShop(first, s.round + 1, step);
  if (step === 'intro' && go === 'startShop') return change('buy1');
  if ((step === 'intro' || step === 'buy1') && go === 'shopSwap')
    return { ...s, first: 1 - first, giver: 1 - first };
  if ((step === 'buy1' || step === 'buy2') && go === 'buy' && regular.includes(n)) {
    const picks = [...s.picks];
    picks[step === 'buy1' ? first : 1 - first] = n;
    if (step === 'buy1') return change('pass', { picks, aisle: 0 });
    return change('sale', { picks, aisle: 0, cart: [...new Set(picks)] });
  }
  if (step === 'pass' && go === 'ready') return change('buy2');
  if (
    ['sale', 'secret'].includes(step) &&
    go === 'toggle' &&
    (regular.includes(n) || s.unlock.includes(n))
  ) {
    const next = cart.includes(n) ? cart.filter((i) => i !== n) : [...cart, n];
    return { ...s, cart: next, chosen: next.includes(s.chosen) ? s.chosen : null };
  }
  if (step === 'sale' && go === 'unlock' && cart.length && !bill(s).shortfall) {
    const unlock = cart.map((i) => i + regular.length);
    return change('secret', { unlock, aisle: 0 });
  }
  if (step === 'secret' && go === 'revise')
    return change('sale', { cart: s.unlock.map((i) => i - regular.length), chosen: null });
  if (step === 'secret' && go === 'checkout' && cart.length && !bill(s).shortfall) return change('wish');
  if ((step === 'wish' || step === 'sealed') && go === 'reverseGift')
    return { ...s, giver: 1 - s.giver };
  if (step === 'wish' && go === 'revise') return change('secret');
  if (step === 'wish' && go === 'pairGift' && Object.hasOwn(pairGifts, n))
    return change('sealed', { chosen: n });
  if (step === 'wish' && go === 'star' && cart.includes(n)) return change('sealed', { chosen: n });

  if (step === 'sealed' && go === 'revise') return change('wish');
  if (step === 'sealed' && go === 'count') return change('counting', { tick: 5 });
  if (step === 'counting' && go === 'tick')
    return s.tick > 1 ? change('counting', { tick: s.tick - 1 }) : change('ticket');
  if ((step === 'counting' || step === 'sealed') && go === 'unwrap') return change('ticket');
  if (step === 'ticket' && go === 'replay') return change('counting', { tick: 5 });
  if (step === 'ticket' && go === 'revise') return change('wish');
  if (step === 'ticket' && go === 'restart') return newShop(1 - first, s.round + 1, 'buy1');
  return s;
}

function openMode(mode = 'guess', q = 0, s = 0, lead = 0) {
  return { mode, q, s, lead, step: mode === 'guess' ? 'predict' : 'pick', more: false };
}
function advance(st, go, n) {
  const { q, s, mode, step, lead } = st;
  const fresh = (m = mode, who = lead) => openMode(m, q, s, who);
  if (go === 'end') return { ...fresh(), step: 'end' };
  if (go === 'ask' || go === 'guess') return fresh(go);
  if (go === 'swap') return fresh(mode, 1 - lead);
  if (go === 'change' || go === 'again') {
    const next = go === 'again' ? 1 - lead : lead;
    return mode === 'guess'
      ? openMode(mode, (q + 1) % quiz.length, s, next)
      : openMode(mode, q, (s + 1) % sets.length, next);
  }
  if (go === 'ready' && step === 'pass') return { ...st, step: 'answer' };
  if (go === 'back' && step === 'read') return fresh();
  if (go === 'same' && step === 'read') return { ...st, lead: 1 - lead, more: false };
  if (go === 'more' && step === 'read') return { ...st, more: !st.more };
  if (go === 'choose') {
    const count = mode === 'guess' ? quiz[q].choices.length : sets[s].length;
    if (!Number.isInteger(n) || n < 0 || n >= count) return st;
    if (step === 'predict') return { ...st, step: 'pass', prediction: n };
    if (step === 'answer') return { ...st, step: 'show', answer: n };
    if (step === 'pick') return { ...st, step: 'read', picked: n };
  }
  return st;
}
