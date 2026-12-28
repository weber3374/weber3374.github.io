// 支援頁的常見問題搜尋。只在這個頁面裡比對，輸入的文字不會送到任何地方。
(function () {
  var cjk = /[\u3400-\u9fff]/;
  var stop = /^(a|an|the|i|my|me|is|are|am|do|does|did|how|what|why|when|where|can|cant|to|of|in|on|for|it|and|or)$/;

  var filler = /為什麼|怎麼辦|怎麼|如何|請問|可以|[的了嗎呢？?]/g;

  function clean(text) {
    return text.normalize('NFKC').toLowerCase().replace(/[’']/g, '');
  }

  // 中英文連在一起時分開比對，例如「換iphone」
  function words(text) {
    var all = clean(text).replace(filler, ' ').match(/[\u3400-\u9fff]+|[a-z0-9•-]+/g) || [];
    var useful = all.filter(function (word) { return !stop.test(word); });
    return useful.length ? useful : all;
  }

  // 0 到 1：中文整句對不上時，看相鄰兩字有多少對得上，所以「邀請打不開」也找得到
  function score(word, text) {
    if (text.indexOf(word) >= 0) return 1;
    if (!cjk.test(word)) {
      return word.length > 3 && text.indexOf(word.replace(/(ing|ed|s)$/, '')) >= 0 ? 0.9 : 0;
    }
    if (word.length < 3) return 0;
    var hits = 0;
    for (var i = 0; i < word.length - 1; i++) {
      if (text.indexOf(word.substr(i, 2)) >= 0) hits++;
    }
    return hits / (word.length - 1);
  }

  function average(query, text) {
    if (!query.length) return 0;
    return query.reduce(function (sum, word) { return sum + score(word, text); }, 0) / query.length;
  }

  document.querySelectorAll('.faq').forEach(function (faq) {
    var find = faq.querySelector('.find');
    var input = find.querySelector('input');
    var clear = find.querySelector('button');
    var found = find.querySelector('.found');
    var none = find.querySelector('.none');
    var parts = Array.from(faq.querySelectorAll('.part'));
    var items = Array.from(faq.querySelectorAll('details')).map(function (el) {
      var title = clean(el.querySelector('summary').textContent + ' ' + el.dataset.k);
      return { el: el, title: title, all: title + ' ' + clean(el.querySelector('.answer').textContent) };
    });

    function search() {
      var query = words(input.value);
      var active = input.value.trim().length > 0;
      var ranked = items.map(function (item) {
        var inAll = average(query, item.all);
        // 題目和關鍵字對得上的比較重要，答案裡順便提到的排後面
        return { item: item, inAll: inAll, total: inAll + 2 * average(query, item.title) };
      });
      var best = Math.max.apply(null, ranked.map(function (r) { return r.inAll > 0.5 ? r.total : 0; }));
      ranked.forEach(function (r) { r.ok = !active || (r.inAll > 0.5 && r.total >= best * 0.65); });
      var shown = ranked.filter(function (r) { return r.ok; });
      ranked.forEach(function (r) {
        r.item.el.hidden = !r.ok;
        r.item.el.open = active && r.ok && shown.length === 1;
      });
      parts.forEach(function (part) { part.hidden = !part.querySelector('details:not([hidden])'); });
      clear.hidden = !input.value;
      none.hidden = !active || shown.length > 0;
      found.textContent = active && shown.length ? faq.dataset.count.replace('{n}', shown.length) : '';
    }

    input.addEventListener('input', search);
    clear.addEventListener('click', function () { input.value = ''; search(); input.focus(); });
    find.hidden = false;
    search();
  });
})();
