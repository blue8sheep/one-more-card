const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Load the browser scripts in order, with a fresh set of globals per test.
function game() {
  const context = vm.createContext({});
  for (const filename of ['cards.js', 'products.js', 'game.js']) {
    const source = readFileSync(join(__dirname, '..', 'src', filename), 'utf8');
    vm.runInContext(source, context, { filename });
  }
  return vm.runInContext(
    `({
    topics, sets, guessDecks, coupleCards, openMode, advance, switchGuessDeck,
    shopThemes, newShop, shopAdvance, chosenGift, bill, budget, bonus, allowance
  })`,
    context,
  );
}

test('每组有过去、想法和未来三道不同的题，每道题都能追问', () => {
  const { sets, topics } = game();
  assert.deepEqual([...topics], ['过去', '想法', '未来']);
  assert.ok(sets.length > 0);
  const seen = new Set();
  for (const group of sets) {
    assert.equal(group.length, topics.length);
    for (const [question, follow] of group) {
      assert.match(question, /.+？$/);
      assert.match(follow, /.+？$/);
      assert.ok(!seen.has(question), question);
      seen.add(question);
    }
  }
});

test('好奇心换组保留提问者，同题反问收起追问，下一组轮换角色', () => {
  const { sets, openMode, advance } = game();
  for (const [s, cards] of sets.entries()) {
    for (const lead of [0, 1]) {
      const pick = openMode('ask', 0, s, lead);
      const next = (s + 1) % sets.length;
      assert.deepEqual(advance(pick, 'change'), openMode('ask', 0, next, lead));
      for (const i of cards.keys()) {
        const read = advance(pick, 'choose', i);
        assert.equal(read.step, 'read');
        assert.equal(read.picked, i);
        assert.deepEqual(advance(read, 'back'), pick);
        const more = advance(read, 'more');
        assert.equal(more.more, true);
        const reverse = advance(more, 'same');
        assert.equal(reverse.lead, 1 - lead);
        assert.equal(reverse.more, false);
        assert.deepEqual(advance(reverse, 'same'), read);
        assert.deepEqual(advance(read, 'again'), openMode('ask', 0, next, 1 - lead));
      }
    }
  }
});

test('每套互猜题都要先交接再作答，揭晓时保留双方选择', () => {
  const { guessDecks, coupleCards, switchGuessDeck, openMode, advance } = game();
  for (const [index, deck] of [...guessDecks, coupleCards].entries()) {
    switchGuessDeck(index % guessDecks.length, deck === coupleCards);
    assert.equal(deck.length, 6);
    for (const [q, { choices, more }] of deck.entries()) {
      assert.ok([3, 6].includes(choices.length));
      assert.equal(new Set(choices).size, choices.length);
      if (Array.isArray(more)) assert.equal(more.length, choices.length);
      for (const prompt of [more].flat()) assert.match(prompt, /\S/);
      for (const lead of [0, 1]) {
        const start = openMode('guess', q, 0, lead);
        assert.equal(advance(start, 'choose', choices.length), start);
        for (const i of choices.keys()) {
          const pass = advance(start, 'choose', i);
          assert.equal(pass.step, 'pass');
          assert.equal(advance(pass, 'choose', 0), pass);
          const ready = advance(pass, 'ready');
          assert.equal(ready.step, 'answer');
          for (const j of choices.keys()) {
            const result = advance(ready, 'choose', j);
            assert.equal(result.step, 'show');
            assert.equal(result.prediction, i);
            assert.equal(result.answer, j);
          }
        }
      }
    }
  }
});

test('每批货架都能去重、解锁对应商品、送券并换人再逛', () => {
  const { shopThemes, newShop, shopAdvance: act } = game();
  for (const [theme, batches] of shopThemes.entries()) {
    for (const [batch, { regular, shelf }] of batches.entries()) {
      assert.ok(regular.length > 0);
      assert.equal(shelf.length, 2 * regular.length);
      for (const item of shelf) {
        assert.ok(item.label && item.title && item.wish && item.icon);
        assert.ok(Number.isInteger(item.cost) && item.cost > 0);
      }
      const round = batch * shopThemes.length + theme;
      const start = act(newShop(0, round), 'startShop');
      assert.equal(start.theme.shelf, shelf);
      for (const id of regular) {
        const hidden = id + regular.length;
        const pass = act(start, 'buy', id);
        const sale = act(act(pass, 'ready'), 'buy', id);
        assert.deepEqual([...sale.cart], [id]);
        assert.equal(act(sale, 'toggle', hidden), sale);
        const secret = act(sale, 'unlock');
        assert.deepEqual([...secret.unlock], [hidden]);
        const wish = act(act(secret, 'toggle', hidden), 'checkout');
        const ticket = act(act(wish, 'star', hidden), 'unwrap');
        assert.equal(ticket.step, 'ticket');
        assert.equal(ticket.chosen, hidden);
        assert.deepEqual(act(ticket, 'restart'), newShop(1, round + 1, 'buy1'));
      }
    }
  }
});

test('每个主题结账后都能选情侣券、对调或改送购物车里的券，账单不变', () => {
  const { shopThemes, newShop, shopAdvance: act, chosenGift, bill } = game();
  for (const round of shopThemes.keys()) {
    const start = act(newShop(0, round), 'startShop');
    const pass = act(start, 'buy', 0);
    const sale = act(act(pass, 'ready'), 'buy', 1);
    const secret = act(sale, 'unlock');
    assert.equal(act(secret, 'pairGift', 'avatar'), secret);
    let wish = act(secret, 'checkout');
    assert.equal(act(wish, 'pairGift', 'unknown'), wish);
    const before = bill(wish);
    for (const [id, title] of Object.entries({ avatar: '情侣头像券', trinket: '情侣小物券' })) {
      const sealed = act(wish, 'pairGift', id);
      assert.equal(sealed.step, 'sealed');
      assert.equal(sealed.chosen, id);
      const ticket = act(act(sealed, 'reverseGift'), 'unwrap');
      assert.equal(ticket.step, 'ticket');
      assert.equal(ticket.giver, 1 - wish.giver);
      assert.equal(chosenGift(ticket).title, title);
      assert.match(chosenGift(ticket).wish, /\S/);
      assert.deepEqual([...ticket.cart], [0, 1]);
      assert.deepEqual(bill(ticket), before);
      assert.deepEqual(act(ticket, 'restart'), newShop(1, round + 1, 'buy1'));
      wish = act(ticket, 'revise');
    }
    const original = act(wish, 'star', 0);
    assert.equal(original.step, 'sealed');
    assert.equal(chosenGift(original).title, wish.theme.shelf[0].title);
  }
});

test('预算 10 加红包 3，超出一两枚自动抹零，超出三枚必须减商品', () => {
  const { bill, shopAdvance, budget, bonus, allowance } = game();
  assert.deepEqual([budget, bonus, allowance], [10, 3, 2]);
  for (const cost of [12, 13, 14, 15, 16]) {
    const sale = { step: 'sale', cart: [0], theme: { shelf: [{ cost }] } };
    const { discount, due, shortfall } = bill(sale);
    assert.equal(discount, cost === 14 || cost === 15 ? cost - 13 : 0);
    assert.equal(due, cost - discount);
    assert.equal(shortfall, cost === 16 ? 1 : 0);
    if (shortfall) assert.equal(shopAdvance(sale, 'unlock'), sale);
  }
});
