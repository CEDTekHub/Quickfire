'use strict';
// The language tab on the big screen: English, 中文 or both. Buttons only the teacher uses stay in English.
const HOST_ZH = `
Live ranking|即時排名
Boss challenge|魔王挑戰
{} power!|{} 力量！
{}/{} in|{}/{} 已答
{} correct|{} 人答對
{} votes|{} 票
{} vote|{} 票
{} answered|{} 人已答
Leaderboard|排行榜
Team leaderboard|隊伍排行榜
Final results|最終結果
Time to crown the winners|頒獎時間到！
Third place|第三名
Skip to the podium|直接看頒獎台
{} right answers|答對 {} 題
Second place|第二名
Champion|冠軍
Champions|冠軍
Your champion|本場冠軍
Your champions|本場冠軍
Who takes the crown?|誰能奪冠？
It is a tie!|平手！
The final two|最後兩強
versus|對
{} points|{} 分
Get ready|準備好
Level up|升級
Level {}|第 {} 關
Final level|最後一關
Last question|最後一題
This is it|關鍵時刻
Here it comes|魔王來了
Answer together to win it over|一起作答，贏過牠！
Surprise!|驚喜！
Everything to play for!|勝負就看這一關！
Pick a weapon|選擇武器
Team turn!|輪到我們了！
Battle!|開戰！
One question left|剩下一題
Final wager|最後賭注
You did it|你們做到了
We won!|我們贏了！
New leader|新的第一名
The end|結束
And the winner is…|冠軍是……
Questions {} to {}|第 {} 題到第 {} 題
{}× points|{} 倍分數
{}: {}× points|{}：{} 倍分數
Emerald Garden|翡翠花園
Deep Ocean|深海世界
Fire Mountain|火焰山
Storm Castle|雷電城堡
Outer Space|外太空
Second chance {} of {}|第二次機會 {}／{}
Second chance round|第二次機會
The hardest questions are back|最難的題目回來了
Everyone gets a different question|每個人的題目都不一樣
Read yours on your phone|請看自己的手機
Everyone has a different question. Read yours on your phone.|每個人的題目都不一樣，請看自己的手機。
The choices are in a different order on every phone|每支手機的選項順序都不一樣
Last answers coming in…|最後的答案送達中……
Question {} of {}|第 {} 題，共 {} 題
{} of {}|{}／{}
Double points|雙倍分數
Who takes the first points?|誰能拿下第一分？
{} and {} are tied at the top!|{} 和 {} 並列第一！
{} is only {} points behind {}!|{} 只差 {} 分就追上 {}！
Who can stop {}?|誰能阻止 {}？
{} just jumped {} places!|{} 一口氣上升 {} 名！
{} is on fire: {} in a row!|{} 火力全開：連續答對 {} 題！
{} is hunting {}!|{} 正在追趕 {}！
Instant replay|精彩重播
From behind to first place!|後來居上，衝到第一！
The biggest climb!|上升最多！
The fastest answer!|最快的答案！
The hottest streak!|最長連勝！
The biggest hit!|最強一擊！
{}: {} to {}|{}：{} → {}
{}: {} seconds|{}：{} 秒
{}: {} in a row|{}：連續 {} 題
{} hit {} for {}|{} 打中 {}：{} 分
{} used {} power and healed the team {}|{} 用了 {} 力量，團隊恢復 {}
{} used {} power and chilled the boss|{} 用了 {} 力量，讓魔王變冷
{} used {} power|{} 用了 {} 力量
Question {}|第 {} 題
Battle feed|戰況
Pick a weapon on your phone.|在手機上選擇武器。
{} still choosing|{} 人還在選
All moves are in|全部選好了
{} blocked {}'s {}|{} 擋住了 {} 的{}
{} swapped places with {}|{} 和 {} 交換了名次
{} used {} on {}|{} 對 {3} 使用了{2}
{} switched on {}|{} 啟動了{}
{} shielded the team|{} 保護了全隊
{} switched on turbo|{} 啟動了加速
Blocked|擋住了
Most power so far|目前力量最高
Most power|力量最高
{} right answers and one great team.|{} 個正確答案，超棒的團隊！
{} gives up!|{} 認輸了！
{} got away!|{} 逃走了！
It escaped with {}% health left. Want a rematch?|它帶著 {}% 的生命逃走了。再戰一次？
{} still standing|還有 {} 人存活
{} is the last one standing!|{} 是最後的勝利者！
The race so far|目前賽況
Type your answer on your phone|在手機上輸入答案
Pick a number from {} to {}|選一個 {} 到 {} 的數字
Put these in order on your phone|在手機上排出正確順序
Match the pairs on your phone|在手機上配對
Tap the right place on your phone|在手機上點正確的位置
Draw it on your phone|在手機上畫出來
Lights out!|熄燈了！
Read the question on your phone|請看手機上的題目
Who turned off the lights?|誰把燈關了？
Listen carefully…|仔細聽……
Toughest question: {} ({} of {} got it)|最難的題目：{}（{}／{} 人答對）
Best player: {}, {} points|最佳玩家：{}，{} 分
This was a rehearsal, so nothing was saved.|這是練習，不會儲存。
Award {} of {}|獎項 {}／{}
Waiting for players|等待玩家加入
{} players in|{} 位玩家已加入
{} player in|{} 位玩家已加入
Scan the code with a phone camera to join.|用手機相機掃描 QR 碼加入。
On the same Wi-Fi, go to|連上同一個 Wi-Fi，前往
From anywhere, go to|在任何地方，前往
and enter the PIN|並輸入 PIN 碼
Fastest finger|最快手指
Best comeback|最佳逆轉`;
// Every game starts in English. The tab stays where the teacher puts it until the next game.
let hostLang = ''; // '', zh or both
const keptLang = pin => { const [at, id] = (sessionStorage.getItem('hostlang') ?? '').split(':'); hostLang = at === pin ? id : ''; document.documentElement.classList.toggle('zh', !!hostLang); };
const toChinese = translator([...PHRASES.map(r => [r[0], r[Object.keys(LANGUAGES).indexOf('zh')]]), ...HOST_ZH.trim().split('\n').map(l => l.split('|'))], n => `第 ${n} 名`).translate;
// Only while a game is on the screen. The library and the menus around it are the teacher's.
say = s => (hostLang && state && !say.off ? toChinese(s) : s);
plain = s => (hostLang === 'zh' ? known[s] ?? s : s);
beside = s => (hostLang === 'zh' ? null : known[s] !== s ? known[s] : null);
const wordsNow = q => (hostLang ? { ...q?.words, ...q?.zh } : q?.words);
const langTabs = s => h('div.langtabs', { role: 'group', 'aria-label': 'Language' }, [['', 'English'], ['zh', '中文'], ['both', '雙語']].map(([id, name]) => h('button', { type: 'button', 'aria-pressed': String(hostLang === id), onclick: () => {
  hostLang = id; sessionStorage.setItem('hostlang', `${s.pin}:${id}`); document.documentElement.classList.toggle('zh', !!id);
  const now = performance.now(); if (state.remaining) state.remaining = Math.max(0, state.remaining - (now - arrived)); arrived = now;
  drawGame.redraw = true; render();
} }, raw(name))));
let arrived = 0; // when the state on screen came in
