// 月の形よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立天文台 暦計算室「暦Wiki」「こよみ用語解説」（下の SRC）で確かめたことだけ（2026-11-17 に読んだ）。
// 時刻は「平均で、およそ」の値（月の出入り・南中は日や季節で前後する）。見え方は日本（北半球）で、南を向いて見たときのもの。
// 扱うのは月の満ち欠け・見える時刻と方角・昔の呼び名だけ。惑星（太陽系くらべ）・星座（星座つなぎ）・季節の暦（二十四節気）・日食と月食は入れない。
// 1問は、空の場面を見て答えを選ぶ。正解したら2段目「なぜそうなる？」を選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const W = "https://eco.mtk.nao.ac.jp/koyomi/wiki/";

  // 出典（画面の「なぜ」に出す）。どれも国立天文台 暦計算室
  const SRC = {
    rei: ["国立天文台 暦計算室「月齢」", W + "B7EEA4CECBFEA4C1B7E7A4B12FB7EECEF0.html"],
    faq: ["国立天文台 暦計算室「こよみ用語解説：月」", "https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html"],
    shuki: ["国立天文台 暦計算室「月の満ち欠けの周期」", W + "B7EEA4CECBFEA4C1B7E7A4B12FBCFEB4FC.html"],
    deiri: ["国立天文台 暦計算室「月の出入りと満ち欠け」", W + "B7EEA4CEBDD0C6FEA4EAA4C8C6EEC3E62FB7EEA4CEBDD0C6FEA4EAA4C8CBFEA4C1B7E7A4B1.html"],
    taiin: ["国立天文台 暦計算室「平均太陰日」", W + "B7EEA4CEBDD0C6FEA4EAA4C8C6EEC3E62FCABFB6D1C2C0B1A2C6FC.html"],
    namae: ["国立天文台 暦計算室「いろいろな月たち」", W + "B7EEA4CECBFEA4C1B7E7A4B12FA4A4A4EDA4A4A4EDA4CAB7EEA4BFA4C1.html"],
    meigetsu: ["国立天文台 暦計算室「名月必ずしも満月ならず」", W + "C3E6BDA9A4CECCBEB7EEA4C8A4CF2FCCBEB7EEC9ACA4BAA4B7A4E2CBFEB7EEA4CAA4E9A4BA.html"],
  };

  // 2段目「なぜそうなる？」の5つの理由。どの問題も、その種類で決まる
  const GROUPS = {
    hikari: { name: "月は太陽の光を受けて光る", sub: "光っている側に太陽がある" },
    ichi: { name: "太陽と月の位置で形が決まる", sub: "はなれるほど太く、反対側で満月" },
    jiten: { name: "地球が回るので、空を動いて見える", sub: "東からのぼり、南を通って西へ" },
    okureru: { name: "月は毎日おくれて南に来る", sub: "1日に平均約50分" },
    koyomi: { name: "昔の暦の日にちで名がついた", sub: "新月の日を1日とする暦" },
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = ["月の観察カード", "理科の授業", "夜空の写真", "天体観察の会"];

  // 選び肢の組（どれも答えを1つ含む5つ。やさしいは答え＋2つ、ふつう・むずかしいは答え＋3つ）
  const TIME = ["朝6時ごろ", "正午（昼12時）ごろ", "夕方6時ごろ", "真夜中（夜0時）ごろ", "夜9時ごろ"];
  const DIR = ["東の空", "南の空", "西の空", "北の空", "地平線の下（見えない）"];
  const SHAPE = ["新月", "三日月", "上弦の月", "満月", "下弦の月"];
  const SIDE = ["右側（西側）", "左側（東側）", "上側", "下側", "月のうしろ側"];
  const DAY = ["15日", "16日", "17日", "18日", "19日", "20日"];
  const NAME = ["十六夜（いざよい）", "立待月（たちまちづき）", "居待月（いまちづき）", "寝待月（ねまちづき）", "更待月（ふけまちづき）"];

  // 月の絵（SVG）。e は太陽から東へはなれた角度（0 新月・90 上弦・180 満月・270 下弦）。南を向いて見た形（日本）。
  // 光っている所は明るい色、かげの所は暗い色。東は左、西は右。
  function moonSvg(e, label) {
    const r = 70, cx = 160, cy = 95, a = ((e % 360) + 360) % 360, rx = Math.abs(Math.cos(a * Math.PI / 180)) * r, f = (n) => n.toFixed(1);
    let lit;
    if (a < 180) lit = `M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} A${f(rx)},${r} 0 0 ${a < 90 ? 0 : 1} ${cx},${cy - r}Z`;
    else lit = `M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} A${f(rx)},${r} 0 0 ${a > 270 ? 1 : 0} ${cx},${cy - r}Z`;
    return `<svg viewBox="0 0 320 190" role="img" aria-label="${label}"><rect width="320" height="190" fill="#14213d"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#3a4766"/><path d="${lit}" fill="#f6e7a1"/><text x="18" y="180" fill="#e8ecf5" font-size="15">東（左）</text><text x="302" y="180" fill="#e8ecf5" font-size="15" text-anchor="end">西（右）</text></svg>`;
  }
  const SAY = { 35: "右側が細く光る月の絵", 90: "右半分が光る月の絵", 180: "全体が光る月の絵", 270: "左半分が光る月の絵", 145: "右側から大きく光り、左が少し欠けた月の絵" };

  // 問題を作る。pool：選び肢の組、sit：場面の言い方、e：月の絵（無ければ絵なし）
  function ask(ans, pool, sit, e) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), mi = ri(R, 0, MEDIA.length - 1);
      const others = pool.filter((o) => o !== ans), n = lv === 0 ? 2 : 3, ds = pickN(R, others, n);
      const p = { type: "act", media: MEDIA[mi], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${mi}` };
      if (e != null) p.svg = moonSvg(e, SAY[e]);
      return p;
    };
  }

  const KINDS = [
    // ---- やさしい ----
    { id: "mika", lv: 0, grp: "koyomi", ans: "三日月", name: "三日月の名前", src: ["namae"],
      look: "新月から数えて3日めごろの、細い月です。",
      key: "昔の暦で3日の月を「三日月」とよびます。",
      why: "三日月は、昔の暦（新月の日を1日とする）で3日の月です。夕方、西の空に見えます。",
      make: ask("三日月", SHAPE, ["夕方の西の空に、右側が細く光る月が見えた。この月の名前は？", "新月から3日ほどたった、細い月。何とよぶ？", "日がしずんだあと、西の低い空に細い月。この月は？"], 35) },
    { id: "mangetsu", lv: 0, grp: "ichi", ans: "満月", name: "満月の名前", src: ["faq", "deiri"],
      look: "月が、太陽と反対の側にあるときの形です。",
      key: "月と太陽の向きが180度ちがうとき（望）、まるく光ります。",
      why: "月と太陽の黄経の差が180度のときを望といい、月は全体が光って見えます（満月）。",
      make: ask("満月", SHAPE, ["全体がまるく光る月が見えた。この月の名前は？", "夕方、東からまるい月がのぼってきた。この月は？", "月が太陽と反対の側にあるときの形は？"], 180) },
    { id: "manrise", lv: 0, grp: "ichi", ans: "夕方6時ごろ", name: "満月がのぼる時刻", src: ["deiri"],
      look: "満月は、太陽と反対の側にあります。",
      key: "満月は、太陽がしずむころに東からのぼります。",
      why: "満月は太陽と反対の側にあるので、日の入りのころに東からのぼり、日の出のころ西にしずみます。",
      make: ask("夕方6時ごろ", TIME, ["満月が東の空からのぼってくるのは何時ごろ？", "満月の夜。月の出はおよそ何時ごろ？", "まるい満月が東の地平線から出てくるのは？"]) },
    { id: "mikawhere", lv: 0, grp: "ichi", ans: "西の空", name: "三日月が見える方角", src: ["namae"],
      look: "三日月は、太陽からあまりはなれていません。",
      key: "三日月は、夕方、西の空に見えます。",
      why: "三日月は太陽から少しだけ東にはなれた月です。日がしずんだあと、太陽を追うように西の空に見えます。",
      make: ask("西の空", DIR, ["夕方、三日月が見えるのはどの方角の空？", "日がしずんですぐ。三日月をさがすなら、どの空？", "三日月を見たい。夕方、どの方角を見る？"]) },
    { id: "hikarimigi", lv: 0, grp: "hikari", ans: "右側（西側）", name: "光る側と太陽（右）", src: ["deiri"],
      look: "月は、自分では光っていません。",
      key: "月は太陽の光を受けて光るので、光る側に太陽があります。",
      why: "月は太陽の光を反射して光ります。右側（西側）が光っているなら、太陽は右側（西側）にあります。",
      make: ask("右側（西側）", SIDE, ["右半分が光る月が南の空に見えた。太陽があるのはどちら側？", "この半月を光らせている太陽は、月から見てどちら？", "南の空の半月。光が来ている側（太陽の側）はどちら？"], 90) },
    { id: "nanchu", lv: 0, grp: "okureru", ans: "約50分おそい", name: "毎日おくれる月", src: ["taiin"],
      look: "月は毎日、地球のまわりを少しずつ進みます。",
      key: "月が南に来る時刻は、毎日平均約50分ずつおそくなります。",
      why: "月の南中の時刻は、毎日平均約50分ずつおそくなります（1日と50分で1平均太陰日）。",
      make: ask("約50分おそい", ["約50分おそい", "約50分早い", "同じ時刻", "約12時間おそい", "約5分おそい"], ["今夜8時に南に見えた月。あしたの夜、南に来るのは今夜とくらべて？", "月が南の空に来る時刻は、1日でどう変わる？", "きのうより、きょうの月が南に来る時刻は？"]) },
    // ---- ふつう ----
    { id: "jogen", lv: 1, grp: "ichi", ans: "上弦の月", name: "上弦の月の名前", src: ["faq"],
      look: "新月と満月のちょうど間で、右半分が光ります。",
      key: "太陽から東へ90度はなれた月が上弦です。",
      why: "月と太陽の黄経の差が90度のときが上弦です。夕方、南の空に、右半分が光る半月が見えます。",
      make: ask("上弦の月", SHAPE, ["夕方6時、南の空に右半分が光る月。この月の名前は？", "新月から1週間ほどたった半月。何とよぶ？", "満月の前の半月（右が光る）は何という？"], 90) },
    { id: "kagen", lv: 1, grp: "ichi", ans: "下弦の月", name: "下弦の月の名前", src: ["faq"],
      look: "満月と次の新月のちょうど間で、左半分が光ります。",
      key: "太陽から東へ270度（西へ90度）はなれた月が下弦です。",
      why: "月と太陽の黄経の差が270度のときが下弦です。明け方、南の空に、左半分が光る半月が見えます。",
      make: ask("下弦の月", SHAPE, ["明け方6時、南の空に左半分が光る月。この月の名前は？", "満月から1週間ほどたった半月。何とよぶ？", "満月のあとの半月（左が光る）は何という？"], 270) },
    { id: "jogenso", lv: 1, grp: "ichi", ans: "夕方6時ごろ", name: "上弦の月が南に来る時刻", src: ["deiri"],
      look: "上弦は、太陽から東へ90度。太陽より6時間おくれて動きます。",
      key: "上弦の月は、夕方に南の空に見えます。",
      why: "上弦の月は、昼ごろのぼり、夕方に南の空に来て、夜にしずみます。",
      make: ask("夕方6時ごろ", TIME, ["上弦の月が南の空にくるのは何時ごろ？", "右半分が光る上弦の月。南に見えるのはいつごろ？", "上弦の月がいちばん高く（南に）見える時刻は？"]) },
    { id: "kagenso", lv: 1, grp: "ichi", ans: "朝6時ごろ", name: "下弦の月が南に来る時刻", src: ["deiri"],
      look: "下弦は、満月よりさらに6時間おくれて動きます。",
      key: "下弦の月は、明け方に南の空に見えます。",
      why: "下弦の月は、夜中ごろのぼり、日の出のころ南の空に来て、昼ごろしずみます。",
      make: ask("朝6時ごろ", TIME, ["下弦の月が南の空にくるのは何時ごろ？", "左半分が光る下弦の月。南に見えるのはいつごろ？", "下弦の月がいちばん高く（南に）見える時刻は？"]) },
    { id: "manmid", lv: 1, grp: "jiten", ans: "南の空", name: "真夜中の満月の方角", src: ["deiri"],
      look: "満月は夕方東からのぼり、明け方西にしずみます。",
      key: "東からのぼった月は、南を通って西へ動いて見えます。",
      why: "地球が1日に1回まわるので、月も東からのぼり、南の空を通って西へしずむように見えます。満月は真夜中ごろ南に来ます。",
      make: ask("南の空", DIR, ["真夜中0時ごろ、満月はどの方角に見える？", "満月の夜。夜中の0時ごろ、月をさがすならどの空？", "夕方東からのぼった満月。真夜中にはどの空にある？"]) },
    { id: "hikarihidari", lv: 1, grp: "hikari", ans: "左側（東側）", name: "光る側と太陽（左）", src: ["deiri"],
      look: "明け方、太陽は東からのぼってきます。",
      key: "月の光っている側に太陽があります。",
      why: "月は太陽の光を反射して光ります。左側（東側）が光る下弦の月なら、太陽は左側（東側）にあります。",
      make: ask("左側（東側）", SIDE, ["明け方、南の空に左半分が光る月。太陽があるのはどちら側？", "この半月を光らせている太陽は、月から見てどちら？", "左が光る半月。光が来ている側（太陽の側）はどちら？"], 270) },
    { id: "shuki", lv: 1, grp: "ichi", ans: "約29.5日", name: "満ち欠けの周期", src: ["shuki"],
      look: "新月→上弦→満月→下弦→新月で1回りです。",
      key: "満ち欠けの1回り（朔望月）は平均で約29.5日です。",
      why: "月の満ち欠けの周期（朔望月）は平均で約29.5日です。実際は29.3〜29.8日ほどで少しずつ変わります。",
      make: ask("約29.5日", ["約7日", "約15日", "約29.5日", "約60日", "約365日"], ["新月から次の新月まで、平均で約何日？", "月の満ち欠けが1回りするのは、平均で約何日？", "満月から次の満月まで、平均で約何日？"]) },
    { id: "isshukan", lv: 1, grp: "ichi", ans: "下弦の月", name: "満月の1週間後", src: ["faq", "shuki"],
      look: "29.5日を4つに分けると、1つは約1週間です。",
      key: "満月（180度）から約1週間で、270度の下弦になります。",
      why: "満ち欠けは約29.5日で1回りなので、満月から約1週間で下弦、さらに約1週間で新月になります。",
      make: ask("下弦の月", SHAPE, ["満月から約1週間たつと、月はどの形？", "今夜は満月。1週間後の月の形は？", "満月のあと、半分欠けた形になった。この月は？"]) },
    { id: "jogenrise", lv: 1, grp: "ichi", ans: "正午（昼12時）ごろ", name: "上弦の月がのぼる時刻", src: ["deiri"],
      look: "上弦の月は、夕方に南に来ます。南に来る6時間前は？",
      key: "上弦の月は、昼ごろ東からのぼります。",
      why: "上弦の月は、昼ごろ東からのぼり、夕方に南に来て、夜中ごろ西にしずみます。昼の空に白く見えることもあります。",
      make: ask("正午（昼12時）ごろ", TIME, ["上弦の月が東の空からのぼるのは何時ごろ？", "昼の東の空に半月が出てきた。上弦の月の出はおよそ何時？", "上弦の月の月の出は、およそ何時ごろ？"]) },
    // ---- むずかしい ----
    { id: "izayoi", lv: 2, grp: "koyomi", ans: "16日", name: "十六夜", src: ["namae"],
      look: "「十五夜」の次の夜の月です。",
      key: "十六夜（いざよい）は、昔の暦で16日の月です。",
      why: "十六夜（いざよい）は昔の暦で16日の月です。月の出をためらう（いざよう）ように、十五夜よりおくれて出ます。",
      make: ask("16日", DAY.slice(0, 5), ["十六夜（いざよい）の月は、昔の暦で何日の月？", "「いざよい」とよばれる月。昔の暦の何日の月？", "昔の暦で、十六夜は何日の夜の月？"]) },
    { id: "tachimachi", lv: 2, grp: "koyomi", ans: "立待月（たちまちづき）", name: "立待月", src: ["namae"],
      look: "立って待っていれば、のぼってくる月です。",
      key: "昔の暦で17日の月を立待月とよびます。",
      why: "昔の暦で17日の月は立待月。月の出を、立って待つうちに出てくる月という意味です。",
      make: ask("立待月（たちまちづき）", NAME, ["昔の暦で17日の月の呼び名は？", "十六夜の次の夜（17日）の月。何とよぶ？", "立って待つうちに出てくる17日の月の名前は？"]) },
    { id: "imachi", lv: 2, grp: "koyomi", ans: "居待月（いまちづき）", name: "居待月", src: ["namae"],
      look: "立っては待てないので、すわって待つ月です。",
      key: "昔の暦で18日の月を居待月とよびます。",
      why: "昔の暦で18日の月は居待月。月の出がさらにおそいので、すわって（居て）待つ月という意味です。",
      make: ask("居待月（いまちづき）", NAME, ["昔の暦で18日の月の呼び名は？", "立待月の次の夜（18日）の月。何とよぶ？", "すわって待つうちに出てくる18日の月の名前は？"]) },
    { id: "nemachi", lv: 2, grp: "koyomi", ans: "寝待月（ねまちづき）", name: "寝待月", src: ["namae"],
      look: "すわって待つより、もっとおそく出る月です。",
      key: "昔の暦で19日の月を寝待月（臥待月）とよびます。",
      why: "昔の暦で19日の月は寝待月（臥待月）。月の出がおそいので、寝て待つ月という意味です。",
      make: ask("寝待月（ねまちづき）", NAME, ["昔の暦で19日の月の呼び名は？", "居待月の次の夜（19日）の月。何とよぶ？", "横になって待つうちに出てくる19日の月の名前は？"]) },
    { id: "fukemachi", lv: 2, grp: "koyomi", ans: "更待月（ふけまちづき）", name: "更待月", src: ["namae"],
      look: "夜がふけるまで待つ月です。",
      key: "昔の暦で20日の月を更待月とよびます。",
      why: "昔の暦で20日の月は更待月（ふけまちづき）。夜がふけるころにやっと出てくる月という意味です。",
      make: ask("更待月（ふけまちづき）", NAME, ["昔の暦で20日の月の呼び名は？", "寝待月の次の夜（20日）の月。何とよぶ？", "夜がふけるまで待って出てくる20日の月の名前は？"]) },
    { id: "jugoya", lv: 2, grp: "koyomi", ans: "満月でない年もある", name: "十五夜と満月", src: ["meigetsu"],
      look: "十五夜は暦の日にち。満月は月と太陽の角度で決まります。",
      key: "十五夜と満月（望）は、同じ日になるとは限りません。",
      why: "十五夜は昔の暦の15日の月で、満月（望）とは決め方がちがいます。2026年の中秋の名月は9月25日、満月は9月27日でした。",
      make: ask("満月でない年もある", ["満月でない年もある", "いつも満月", "いつも半月", "いつも新月", "いつも三日月"], ["中秋の名月（十五夜）の月は、いつも満月？", "十五夜の月と満月の関係で、正しいのは？", "お月見の十五夜。その夜の月について正しいのは？"]) },
    { id: "ariake", lv: 2, grp: "koyomi", ans: "有明月", name: "有明月", src: ["namae"],
      look: "「有明」は、夜が明けるころのことです。",
      key: "夜が明けても沈まずに残っている月を有明月とよびます。",
      why: "有明月は、夜が明けても沈まずに空に残っている月です。十六夜よりあとの月がそうなります。",
      make: ask("有明月", ["有明月", "三日月", "宵月", "十三夜", "上弦の月"], ["夜が明けても、西の空に残っている月の呼び名は？", "朝になってもしずまずに見える月。何とよぶ？", "夜明けの空に残る、十六夜よりあとの月の名前は？"]) },
    { id: "kagenrise", lv: 2, grp: "jiten", ans: "真夜中（夜0時）ごろ", name: "下弦の月がのぼる時刻", src: ["deiri"],
      look: "下弦の月は、明け方に南に来ます。南に来る6時間前は？",
      key: "東からのぼって南に来るまで、平均で約6時間かかります。",
      why: "地球がまわるので、月は東からのぼって約6時間で南に来ます。下弦の月は夜中ごろのぼり、明け方に南に来ます。",
      make: ask("真夜中（夜0時）ごろ", TIME, ["下弦の月が東の空からのぼるのは何時ごろ？", "左半分が光る下弦の月。月の出はおよそ何時？", "下弦の月の月の出は、およそ何時ごろ？"]) },
    { id: "jogenset", lv: 2, grp: "jiten", ans: "真夜中（夜0時）ごろ", name: "上弦の月がしずむ時刻", src: ["deiri"],
      look: "上弦の月は夕方に南。南から西にしずむまで約6時間です。",
      key: "南に来てから西にしずむまで、平均で約6時間かかります。",
      why: "地球がまわるので、月は南に来てから約6時間で西にしずみます。上弦の月は夕方に南に来て、夜中ごろしずみます。",
      make: ask("真夜中（夜0時）ごろ", TIME, ["上弦の月が西の空にしずむのは何時ごろ？", "夕方、南にあった上弦の月。しずむのはおよそ何時？", "上弦の月の月の入りは、およそ何時ごろ？"]) },
    { id: "manset", lv: 2, grp: "jiten", ans: "西の空", name: "明け方の満月の方角", src: ["deiri"],
      look: "満月は夕方東から出て、真夜中に南を通ります。",
      key: "月は東→南→西と動いて見えます。",
      why: "地球がまわるので、月は東からのぼり、南を通って西にしずむように見えます。満月は日の出のころ西にしずみます。",
      make: ask("西の空", DIR, ["満月の夜が明けるころ。満月はどの方角の空にある？", "朝6時ごろ、しずみかけた満月が見えるのはどの空？", "夕方東からのぼった満月。明け方にはどの空にある？"]) },
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "mika|2026-11-17:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, src: k.src.map((s) => SRC[s]), ...p };
  }
  // 同じ問題かを見分ける鍵（種類・言い方・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から：上級の種類は前の日と重ならないよう回して選ぶ（2026-12-22 上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしい中心・今日の5問のむずかしいとは別の種類）
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const POOLS = { TIME, DIR, SHAPE, SIDE, DAY, NAME };
  const TKK = { KINDS, BY, GROUPS, LV, SRC, POOLS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN, moonSvg };
  if (typeof module !== "undefined" && module.exports) module.exports = TKK; else root.TKK = TKK;
})(typeof self !== "undefined" ? self : this);
