'use strict';
// Every menu, button and message on the phone, in the languages that come built in. Each line is:
// English | Spanish | French | Traditional Chinese | Filipino | Japanese. {} stands for a number or name.
const LANGUAGES = { en: 'English', es: 'Español', fr: 'Français', zh: '繁體中文', fil: 'Filipino', ja: '日本語' };
const PHRASES = `
Look at the big screen!|¡Mira la pantalla grande!|Regarde le grand écran !|看大螢幕！|Tumingin sa malaking screen!|大きな画面を見てね！
Who takes the crown?|¿Quién se lleva la corona?|Qui prendra la couronne ?|誰能奪冠？|Sino ang makakakuha ng korona?|王冠はだれの手に？
Can't reach the game. Check your Wi-Fi.|No se puede conectar con el juego. Revisa tu wifi.|Impossible de joindre le jeu. Vérifie ton Wi-Fi.|無法連上遊戲，請檢查 Wi-Fi。|Hindi maabot ang laro. Tingnan ang Wi-Fi mo.|ゲームに接続できません。Wi-Fiを確認してください。
Reconnecting…|Reconectando…|Reconnexion…|重新連線中…|Kumokonekta ulit…|再接続中…
© 2026 CedTEKHub. About, privacy and copyright|© 2026 CedTEKHub. Acerca de, privacidad y derechos|© 2026 CedTEKHub. À propos, confidentialité et droits|© 2026 CedTEKHub．關於、隱私與版權|© 2026 CedTEKHub. Tungkol, privacy at copyright|© 2026 CedTEKHub. このゲーム・プライバシー・著作権
Star|Estrella|Étoile|星星|Bituin|星
Moon|Luna|Lune|月亮|Buwan|月
Bolt|Rayo|Éclair|閃電|Kidlat|稲妻
Heart|Corazón|Cœur|愛心|Puso|ハート
Party popper|Lanzaconfeti|Canon à confettis|彩帶炮|Party popper|クラッカー
Pop points off a rival and keep half|Quítale puntos a un rival y quédate con la mitad|Fais perdre des points à un rival et gardes-en la moitié|打掉對手的分數，並拿走一半|Bawasan ng puntos ang kalaban at kunin ang kalahati|ライバルの点を吹き飛ばし、半分をもらう
Swap|Intercambio|Échange|交換|Palit|入れかえ
Trade places with someone up to 3 ahead|Cambia de puesto con alguien hasta 3 por delante|Échange ta place avec quelqu'un jusqu'à 3 rangs devant|和前面三名以內的人交換名次|Makipagpalit ng puwesto sa hanggang 3 nasa unahan|3つ上までの人と順位を入れかえる
Meteor|Meteoro|Météore|隕石|Bulalakaw|隕石
Smash the top three rivals at once|Golpea a los tres primeros a la vez|Frappe les trois premiers d'un coup|一次打擊前三名對手|Tamaan ang tatlong nangunguna nang sabay|上位3人をまとめて攻撃
Freeze ray|Rayo helado|Rayon glaçant|冰凍光線|Sinag na yelo|冷凍光線
Lock a rival's answers for 4 seconds|Bloquea las respuestas de un rival 4 segundos|Bloque les réponses d'un rival pendant 4 secondes|凍住對手的作答 4 秒|I-lock ang sagot ng kalaban nang 4 na segundo|ライバルの回答を4秒間ロック
Fog|Niebla|Brouillard|迷霧|Ulap|霧
Blur a rival's next question|Nubla la próxima pregunta de un rival|Brouille la prochaine question d'un rival|讓對手的下一題變模糊|Palabuin ang susunod na tanong ng kalaban|ライバルの次の問題をぼかす
Leech|Sanguijuela|Sangsue|吸分器|Linta|吸い取り
Steal half a rival's next points|Roba la mitad de los próximos puntos de un rival|Vole la moitié des prochains points d'un rival|偷走對手下一次得分的一半|Nakawin ang kalahati ng susunod na puntos ng kalaban|ライバルの次の得点を半分うばう
Shield|Escudo|Bouclier|護盾|Kalasag|シールド
Blocks the next hit or obstacle|Bloquea el próximo golpe u obstáculo|Bloque le prochain coup ou obstacle|擋下下一次攻擊或障礙|Hinaharang ang susunod na tama o balakid|次の攻撃や障害物を防ぐ
Turbo|Turbo|Turbo|加速|Turbo|ターボ
Your next right answer is worth 1.5×|Tu próxima respuesta correcta vale 1,5×|Ta prochaine bonne réponse vaut 1,5×|下一次答對得 1.5 倍分數|1.5× ang halaga ng susunod mong tamang sagot|次の正解が1.5倍
Your shield cleared an obstacle|Tu escudo despejó un obstáculo|Ton bouclier a écarté un obstacle|你的護盾清除了障礙|Inalis ng kalasag mo ang balakid|シールドが障害物を防いだ
You hit a wall and stopped|Chocaste con un muro y paraste|Tu as heurté un mur|你撞牆停下來了|Nabangga ka sa pader at huminto|壁にぶつかって止まった
Mud slowed you down|El barro te frenó|La boue t'a ralenti|泥巴讓你變慢了|Pinabagal ka ng putik|泥で遅くなった
You slipped back on oil|Resbalaste con aceite|Tu as glissé sur de l'huile|你踩到油往後滑|Nadulas ka pabalik sa langis|オイルですべって後退した
Boost pad! You shot ahead|¡Impulso! Saliste disparado|Accélérateur ! Tu files devant|加速板！你衝到前面|Boost! Humarurot ka|ブースト！一気に前進
You bumped into an asteroid and stopped|Chocaste con un asteroide y paraste|Tu as percuté un astéroïde|你撞上小行星停下來了|Nabangga ka sa asteroid at huminto|小惑星にぶつかって止まった
Thick stardust slowed you down|El polvo de estrellas te frenó|La poussière d'étoiles t'a ralenti|濃密的星塵讓你變慢|Pinabagal ka ng alikabok ng bituin|星くずで遅くなった
A black hole dragged you back|Un agujero negro te arrastró hacia atrás|Un trou noir t'a tiré en arrière|黑洞把你往後拉|Hinila ka pabalik ng black hole|ブラックホールに引き戻された
Star power! You shot ahead|¡Poder estelar! Saliste disparado|Pouvoir des étoiles ! Tu files devant|星星力量！你衝到前面|Lakas ng bituin! Humarurot ka|スターパワー！一気に前進
A fallen tree stopped you|Un árbol caído te detuvo|Un arbre tombé t'a arrêté|倒下的樹擋住你|Hinarang ka ng natumbang puno|倒れた木に止められた
You waded slowly past a crocodile|Pasaste despacio junto a un cocodrilo|Tu es passé lentement devant un crocodile|你慢慢繞過一隻鱷魚|Dahan-dahan kang dumaan sa buwaya|ワニの横をそっと通った
A monkey ran off with a weapon, or some of your points|Un mono se llevó un arma o algunos puntos|Un singe a filé avec une arme ou des points|猴子搶走了武器或一些分數|Tinangay ng unggoy ang sandata o ilang puntos mo|サルに武器か点を取られた
You swung ahead on a vine|Avanzaste en una liana|Tu as avancé sur une liane|你抓著藤蔓盪到前面|Umugoy ka pasulong sa baging|つるで前に飛んだ
A coral reef stopped you|Un arrecife te detuvo|Un récif t'a arrêté|珊瑚礁擋住你|Hinarang ka ng bahura|サンゴ礁に止められた
An octopus held you back|Un pulpo te retuvo|Une pieuvre t'a retenu|章魚拖住你|Pinigilan ka ng pugita|タコにつかまった
The current pushed you back|La corriente te empujó hacia atrás|Le courant t'a repoussé|水流把你往後推|Itinulak ka pabalik ng agos|海流に押し戻された
The current swept you forward|La corriente te llevó adelante|Le courant t'a porté en avant|水流把你往前帶|Dinala ka pasulong ng agos|海流に乗って前進した
A dolphin gave you a ride|Un delfín te llevó|Un dauphin t'a transporté|海豚載了你一程|Pinasakay ka ng lumba-lumba|イルカに乗せてもらった
Double points|Puntos dobles|Points doublés|雙倍分數|Dobleng puntos|得点2倍
Everything is worth twice as much|Todo vale el doble|Tout vaut le double|全部分數加倍|Doble ang halaga ng lahat|すべてが2倍
Lightning round|Ronda relámpago|Manche éclair|閃電回合|Mabilisang round|スピードラウンド
Half the time|La mitad del tiempo|Deux fois moins de temps|時間減半|Kalahating oras|時間が半分
Half the time, 1.5× the points|La mitad del tiempo, 1,5× puntos|Moitié du temps, 1,5× les points|時間減半，分數 1.5 倍|Kalahating oras, 1.5× puntos|時間は半分、得点は1.5倍
Comeback|Remontada|Remontée|逆轉|Pagbawi|逆転チャンス
The bottom half scores double|La mitad de abajo puntúa doble|La moitié du bas marque double|後半段的玩家得雙倍分|Doble ang puntos ng nasa ibaba|下位半分は得点2倍
Jackpot|Premio gordo|Jackpot|大獎|Jackpot|ジャックポット
The first right answer wins 500 extra|La primera respuesta correcta gana 500 extra|La première bonne réponse gagne 500 de plus|第一個答對的人多得 500 分|500 dagdag sa unang tamang sagot|最初の正解者に500点
Shields for all|Escudos para todos|Boucliers pour tous|全員護盾|Kalasag para sa lahat|全員にシールド
Everyone gets protection|Todos reciben protección|Tout le monde est protégé|每個人都有保護|May proteksiyon ang lahat|全員が守られる
Weapon drop|Lluvia de armas|Largage d'armes|武器空投|Libreng sandata|武器プレゼント
Everyone gets a free weapon|Todos reciben un arma gratis|Tout le monde reçoit une arme|每個人得到一件武器|May libreng sandata ang lahat|全員が武器をもらえる
Second chance|Segunda oportunidad|Seconde chance|第二次機會|Pangalawang pagkakataon|セカンドチャンス
A right answer wins back a life|Una respuesta correcta recupera una vida|Une bonne réponse rend une vie|答對可以贏回一條命|Babalik ang isang buhay sa tamang sagot|正解でライフが1つ戻る
The team shield goes up|Sube el escudo del equipo|Le bouclier d'équipe augmente|團隊護盾升起|Tumaas ang kalasag ng koponan|チームのシールドが上がる
First game|Primera partida|Première partie|第一場|Unang laro|初ゲーム
Finish a game|Termina una partida|Termine une partie|玩完一場遊戲|Tapusin ang isang laro|ゲームを最後まで遊ぶ
Winner|Ganador|Gagnant|贏家|Panalo|勝者
Win a game|Gana una partida|Gagne une partie|贏一場遊戲|Manalo sa isang laro|1回勝つ
Perfect|Perfecto|Parfait|完美|Perpekto|パーフェクト
Get every question right, at least 5|Acierta todas, al menos 5|Réussis toutes les questions, au moins 5|全部答對，至少 5 題|Tama lahat, hindi bababa sa 5|全問正解（5問以上）
On fire|En racha|En feu|火力全開|Nag-aapoy|絶好調
Get 5 right in a row|Acierta 5 seguidas|Réussis-en 5 de suite|連續答對 5 題|5 sunod-sunod na tama|5問連続正解
Boss beater|Cazajefes|Tombeur de boss|打敗魔王|Tumalo sa boss|ボスたおし
Help beat a boss|Ayuda a vencer a un jefe|Aide à battre un boss|幫忙打敗魔王|Tumulong talunin ang boss|ボスをたおすのを助ける
Survivor|Superviviente|Survivant|生存者|Nakaligtas|生き残り
Be the last one standing|Sé el último en pie|Sois le dernier debout|成為最後留下的人|Maging huling natitira|最後の1人になる
All in|Todo o nada|Tapis|全押|Todo-taya|オールイン
Bet everything and win|Apuéstalo todo y gana|Mise tout et gagne|全部押上並贏|Itaya lahat at manalo|全部かけて勝つ
Regular|Habitual|Habitué|常客|Suki|常連
Play {} games|Juega {} partidas|Joue {} parties|玩 {} 場遊戲|Maglaro nang {} beses|{}回遊ぶ
Win {} games|Gana {} partidas|Gagne {} parties|贏 {} 場遊戲|Manalo nang {} beses|{}回勝つ
Get {} right|Acierta {}|Réussis-en {}|答對 {} 題|{} tamang sagot|{}問正解
Brainbox|Cerebrito|Cerveau|小聰明|Matalino|頭脳派
Champion|Campeón|Champion|冠軍|Kampeon|チャンピオン
Veteran|Veterano|Vétéran|老手|Beterano|ベテラン
Genius|Genio|Génie|天才|Henyo|天才
Out|Fuera|Éliminé|出局|Talo na|アウト
{} lives left|Quedan {} vidas|{} vies restantes|剩 {} 條命|{} buhay ang natitira|残りライフ{}
1 life left|Queda 1 vida|1 vie restante|剩 1 條命|1 buhay na lang|残りライフ1
Close|Cerrar|Fermer|關閉|Isara|閉じる
Rookie|Novato|Débutant|新手|Baguhan|ルーキー
Fighter|Luchador|Combattant|戰士|Mandirigma|ファイター
Hero|Héroe|Héros|英雄|Bayani|ヒーロー
Legend|Leyenda|Légende|傳奇|Alamat|レジェンド
Big wobble|Gran bamboleo|Grande secousse|搖搖晃晃|Malaking uga|ぐらぐら
You have less time to answer|Tienes menos tiempo para responder|Tu as moins de temps pour répondre|作答時間變短|Mas kaunti ang oras mo|回答時間が短くなる
Ink cloud|Nube de tinta|Nuage d'encre|墨汁雲|Ulap ng tinta|すみの雲
Ink is covering part of the question|La tinta tapa parte de la pregunta|L'encre cache une partie de la question|墨汁遮住部分題目|May tintang tumatakip sa tanong|問題の一部がすみで見えない
Hot sneeze|Estornudo caliente|Éternuement chaud|熱熱的噴嚏|Mainit na bahing|あつあつくしゃみ
Its next move slips past shields|Su próximo movimiento pasa los escudos|Son prochain coup passe les boucliers|下一個動作會穿過護盾|Lulusot sa kalasag ang susunod na galaw|次の動きはシールドを通りぬける
Deep freeze|Congelación total|Grand gel|急凍|Matinding lamig|大寒波
Every phone starts frozen|Todos los móviles empiezan congelados|Tous les téléphones commencent gelés|每支手機都先被冰凍|Naka-freeze ang lahat ng phone sa simula|全員のスマホが凍った状態で始まる
Lights out|Apagón|Extinction des feux|熄燈|Patay-ilaw|停電
The big screen goes dark. Read the question on your phone|La pantalla grande se apaga. Lee la pregunta en tu móvil|Le grand écran s'éteint. Lis la question sur ton téléphone|大螢幕變黑，請在手機上看題目|Didilim ang malaking screen. Basahin ang tanong sa phone mo|大画面が暗くなる。問題はスマホで読もう
Team health|Salud del equipo|Santé de l'équipe|團隊生命值|Buhay ng koponan|チームの体力
❄️ Boss frozen!|❄️ ¡Jefe congelado!|❄️ Boss gelé !|❄️ 魔王被冰凍了！|❄️ Nagyelo ang boss!|❄️ ボスが凍った！
🛡️ Shield {}|🛡️ Escudo {}|🛡️ Bouclier {}|🛡️ 護盾 {}|🛡️ Kalasag {}|🛡️ シールド {}
❄️ Freezing {}%|❄️ Congelando {}%|❄️ Gel {}%|❄️ 冰凍 {}%|❄️ Nagyeyelo {}%|❄️ 凍結 {}%
Pop confetti at the boss|Lanza confeti al jefe|Lance des confettis sur le boss|向魔王噴彩帶|Sabuyan ng confetti ang boss|ボスに紙ふぶきを飛ばす
A big surprise for the boss|Una gran sorpresa para el jefe|Une grosse surprise pour le boss|給魔王一個大驚喜|Malaking sorpresa para sa boss|ボスに大きなサプライズ
Help freeze the boss so it misses its turn|Ayuda a congelar al jefe para que pierda su turno|Aide à geler le boss pour qu'il passe son tour|幫忙冰凍魔王，讓牠跳過一回合|Tulungang i-freeze ang boss para lumaktaw ito|ボスを凍らせて1回休みにする
Cheer up the boss and heal the team|Anima al jefe y cura al equipo|Remonte le moral du boss et soigne l'équipe|逗魔王開心，並治療團隊|Pasayahin ang boss at pagalingin ang koponan|ボスを元気づけてチームを回復
Protect the team from the next move|Protege al equipo del próximo movimiento|Protège l'équipe du prochain coup|保護團隊擋下下一個動作|Protektahan ang koponan sa susunod na galaw|次の動きからチームを守る
Your next right answer is 1.5× stronger|Tu próxima respuesta correcta es 1,5× más fuerte|Ta prochaine bonne réponse est 1,5× plus forte|下一次答對的力量 1.5 倍|1.5× ang lakas ng susunod mong tamang sagot|次の正解の力が1.5倍
You did it!|¡Lo lograsteis!|Vous avez réussi !|你們做到了！|Nagawa ninyo!|やったね！
You won over {} together.|Os ganasteis a {} juntos.|Vous avez conquis {} ensemble.|你們一起贏過了 {}。|Napaamo ninyo si {} nang magkakasama.|みんなで{}に勝った。
{} is waiting|{} está esperando|{} attend|{} 正在等待|Naghihintay si {}|{}が待っている
A quiet turn this time.|Esta vez, un turno tranquilo.|Un tour calme cette fois.|這回合很平靜。|Tahimik ang turn na ito.|今回は静かな番。
Perfect round!|¡Ronda perfecta!|Manche parfaite !|完美回合！|Perpektong round!|パーフェクトラウンド！
Everyone got it right, so {} skipped its turn.|Todos acertaron, así que {} perdió su turno.|Tout le monde a eu juste, donc {} passe son tour.|大家都答對，{} 這回合暫停。|Tama ang lahat, kaya hindi nakagalaw si {}.|全員正解で{}は1回休み。
Frozen solid!|¡Congelado!|Complètement gelé !|完全凍住！|Nagyelo!|カチコチ！
{} missed its turn.|{} perdió su turno.|{} a passé son tour.|{} 跳過一回合。|Lumaktaw si {}.|{}は動けなかった。
Whoops!|¡Uy!|Oups !|哎呀！|Naku!|おっと！
You're back up with {} health, but {} healed {}.|Volvéis con {} de salud, pero {} se curó {}.|Vous repartez avec {} de santé, mais {} a récupéré {}.|你們以 {} 生命值復活，但 {} 恢復了 {}。|Bumangon kayo na may {} buhay, pero gumaling si {} nang {}.|体力{}で復活したが、{}は{}回復した。
Blocked!|¡Bloqueado!|Bloqué !|擋住了！|Naharang!|ブロック！
Your shields stopped all of {}'s move.|Vuestros escudos pararon todo el movimiento de {}.|Vos boucliers ont arrêté tout le coup de {}.|護盾完全擋下了 {} 的動作。|Nasangga ng kalasag ang buong galaw ni {}.|シールドが{}の動きをすべて防いだ。
{} takes a turn!|¡Le toca a {}!|Au tour de {} !|輪到 {} 了！|Si {} naman!|{}の番！
Your team lost {} health. Shields blocked {}.|Tu equipo perdió {} de salud. Los escudos bloquearon {}.|Ton équipe a perdu {} de santé. Les boucliers ont bloqué {}.|團隊失去 {} 生命值，護盾擋下 {}。|Nabawasan ng {} ang buhay ng koponan. {} ang nasangga.|チームの体力が{}減った。シールドが{}防いだ。
Your team lost {} health.|Tu equipo perdió {} de salud.|Ton équipe a perdu {} de santé.|團隊失去 {} 生命值。|Nabawasan ng {} ang buhay ng koponan.|チームの体力が{}減った。
None|Nada|Rien|無|Wala|なし
Party hat|Gorro de fiesta|Chapeau de fête|派對帽|Sombrerong pang-party|パーティー帽
Crown|Corona|Couronne|皇冠|Korona|王冠
Sunglasses|Gafas de sol|Lunettes de soleil|太陽眼鏡|Salamin|サングラス
Headphones|Auriculares|Casque audio|耳機|Headphones|ヘッドホン
Bow|Lazo|Nœud|蝴蝶結|Laso|リボン
Flowers|Flores|Fleurs|花朵|Bulaklak|花
Halo|Aureola|Auréole|光環|Halo|天使の輪
Wizard hat|Sombrero de mago|Chapeau de magicien|巫師帽|Sombrero ng salamangkero|魔法の帽子
Rainbow|Arcoíris|Arc-en-ciel|彩虹|Bahaghari|虹
Pirate hat|Sombrero pirata|Chapeau de pirate|海盜帽|Sombrero ng pirata|海賊帽
Unicorn horn|Cuerno de unicornio|Corne de licorne|獨角獸角|Sungay ng unicorn|ユニコーンの角
Chef hat|Gorro de chef|Toque de chef|廚師帽|Sombrero ng kusinero|コック帽
Space helmet|Casco espacial|Casque spatial|太空頭盔|Helmet pangkalawakan|宇宙ヘルメット
Ninja mask|Máscara ninja|Masque de ninja|忍者面罩|Maskara ng ninja|忍者マスク
Golden dragon|Dragón dorado|Dragon d'or|黃金龍|Gintong dragon|黄金のドラゴン
cat|gato|chat|貓|pusa|ネコ
fox|zorro|renard|狐狸|soro|キツネ
panda|panda|panda|熊貓|panda|パンダ
bear|oso|ours|熊|oso|クマ
rabbit|conejo|lapin|兔子|kuneho|ウサギ
owl|búho|hibou|貓頭鷹|kuwago|フクロウ
frog|rana|grenouille|青蛙|palaka|カエル
penguin|pingüino|manchot|企鵝|penguin|ペンギン
lion|león|lion|獅子|leon|ライオン
octopus|pulpo|pieuvre|章魚|pugita|タコ
robot|robot|robot|機器人|robot|ロボット
ghost|fantasma|fantôme|幽靈|multo|おばけ
Black|Negro|Noir|黑色|Itim|黒
Red|Rojo|Rouge|紅色|Pula|赤
Orange|Naranja|Orange|橘色|Kahel|オレンジ
Yellow|Amarillo|Jaune|黃色|Dilaw|黄
Green|Verde|Vert|綠色|Berde|緑
Blue|Azul|Bleu|藍色|Asul|青
Purple|Morado|Violet|紫色|Lila|紫
White|Blanco|Blanc|白色|Puti|白
Drawing board|Pizarra|Planche à dessin|畫板|Guhitan|お絵かきボード
Drawing {}|Dibujo {}|Dessin {}|畫作 {}|Guhit {}|絵 {}
Drawing|Dibujo|Dessin|畫作|Guhit|絵
Colours|Colores|Couleurs|顏色|Mga kulay|色
Pen size|Grosor|Épaisseur|筆的粗細|Kapal ng pluma|ペンの太さ
Thin|Fino|Fin|細|Manipis|細い
Medium|Medio|Moyen|中|Katamtaman|ふつう
Thick|Grueso|Épais|粗|Makapal|太い
Send my drawing|Enviar mi dibujo|Envoyer mon dessin|送出我的畫|Ipadala ang guhit ko|絵を送る
Undo|Deshacer|Annuler|復原|I-undo|元に戻す
Clear|Borrar|Effacer|清除|Burahin|全部消す
The board is full. Undo something first.|La pizarra está llena. Deshaz algo primero.|La planche est pleine. Annule quelque chose d'abord.|畫板滿了，請先復原一些。|Puno na ang guhitan. Mag-undo muna.|ボードがいっぱいです。先に何か元に戻してください。
Fastest finger|El más rápido|Le plus rapide|最快手指|Pinakamabilis|最速
Best comeback|Mejor remontada|Plus belle remontée|最佳逆轉|Pinakamagandang pagbawi|ベスト逆転
Longest streak|Mejor racha|Plus longue série|最長連勝|Pinakamahabang sunod-sunod|最長連続正解
Sharpshooter|Tirador|Tireur d'élite|神射手|Asintado|名射手
Most blasted|El más atacado|Le plus touché|最常被打|Pinakamadalas tamaan|いちばん撃たれた人
Quickest on the buzzer|El más rápido con el pulsador|Le plus rapide au buzzer|搶答最快|Pinakamabilis sa buzzer|早押し王
Crowd favourite|Favorito del público|Chouchou du public|人氣王|Paborito ng lahat|人気者
Brainiest|El más listo|Le plus malin|最聰明|Pinakamatalino|いちばんの頭脳
Hop|Salto|Saut|跳跳|Talon|ジャンプ
Spin|Giro|Tour|旋轉|Ikot|スピン
Wiggle|Meneo|Trémoussement|扭扭|Kembot|ゆらゆら
Backflip|Voltereta|Salto arrière|後空翻|Tambling|バク転
Disco|Disco|Disco|迪斯可|Disco|ディスコ
Rocket|Cohete|Fusée|火箭|Rocket|ロケット
Royal wave|Saludo real|Salut royal|皇家揮手|Kaway ng hari|王様のあいさつ
React {}|Reaccionar {}|Réagir {}|表情 {}|Mag-react {}|リアクション {}
Reading help|Ayuda de lectura|Aide à la lecture|閱讀輔助|Tulong sa pagbasa|読みやすさ
Language|Idioma|Langue|語言|Wika|言語
Read questions aloud|Leer las preguntas en voz alta|Lire les questions à voix haute|朗讀題目|Basahin nang malakas ang mga tanong|問題を読み上げる
Your phone reads each question and its answers.|Tu móvil lee cada pregunta y sus respuestas.|Ton téléphone lit chaque question et ses réponses.|手機會朗讀每一題和答案選項。|Babasahin ng phone mo ang tanong at mga sagot.|スマホが問題と選択肢を読み上げます。
Bigger text|Texto más grande|Texte plus grand|放大文字|Mas malaking letra|文字を大きく
Makes everything on this phone larger.|Hace todo más grande en este móvil.|Agrandit tout sur ce téléphone.|放大這支手機上的所有內容。|Palalakihin ang lahat sa phone na ito.|このスマホの表示をすべて大きくします。
You have extra time on every question.|Tienes tiempo extra en cada pregunta.|Tu as du temps en plus à chaque question.|你每一題都有額外時間。|May dagdag kang oras sa bawat tanong.|すべての問題で時間が長くなっています。
Need longer to answer? The host can give you extra time.|¿Necesitas más tiempo? El anfitrión puede dártelo.|Besoin de plus de temps ? L'hôte peut t'en donner.|需要更多時間嗎？主持人可以幫你加時。|Kailangan ng mas mahabang oras? Mabibigyan ka ng host.|時間が足りないときは、ホストに延長を頼めます。
Player code|Código de jugador|Code joueur|玩家代碼|Player code|プレイヤーコード
Use this code|Usar este código|Utiliser ce code|使用這個代碼|Gamitin ang code|このコードを使う
Back|Atrás|Retour|返回|Bumalik|戻る
{} more for star level {}|Faltan {} para el nivel de estrella {}|Encore {} pour le niveau étoile {}|再 {} 就到星級 {}|{} pa para sa star level {}|スターレベル{1}まであと{0}
{} in {} with {} points|{} en {} con {} puntos|{} de {} avec {} points|{1}：{0}，{2} 分|{} sa {} na may {} puntos|{1}で{0}、{2}点
Not in {} yet. Play a game to join.|Aún no estás en {}. Juega para entrar.|Pas encore dans {}. Joue une partie pour y entrer.|還沒加入 {}，玩一場就能加入。|Wala ka pa sa {}. Maglaro para sumali.|まだ{}に参加していません。ゲームで遊ぶと参加できます。
{} game, {} of {} right|{} partida, {} de {} correctas|{} partie, {} sur {} justes|{} 場遊戲，答對 {} / {}|{} laro, {} sa {} ang tama|{0}ゲーム、{2}問中{1}問正解
{} games, {} of {} right|{} partidas, {} de {} correctas|{} parties, {} sur {} justes|{} 場遊戲，答對 {} / {}|{} laro, {} sa {} ang tama|{0}ゲーム、{2}問中{1}問正解
Open the shop|Abrir la tienda|Ouvrir la boutique|打開商店|Buksan ang tindahan|ショップを開く
Earned|Conseguido|Obtenu|已獲得|Nakuha na|獲得済み
Your player code|Tu código de jugador|Ton code joueur|你的玩家代碼|Ang player code mo|あなたのプレイヤーコード
Write this down. Type it on another phone to carry on there. Keep it private.|Apúntalo. Escríbelo en otro móvil para seguir allí. No lo compartas.|Note-le. Saisis-le sur un autre téléphone pour continuer. Garde-le secret.|請抄下來。在另一支手機輸入就能繼續。請保密。|Isulat ito. I-type sa ibang phone para magpatuloy doon. Huwag ipaalam sa iba.|書きとめておこう。別のスマホで入力すると続きから遊べます。人に見せないでね。
Forget on this phone|Olvidar en este móvil|Oublier sur ce téléphone|從這支手機移除|Kalimutan sa phone na ito|このスマホから消す
Forget your progress on this phone? You will need your player code to get it back.|¿Olvidar tu progreso en este móvil? Necesitarás tu código para recuperarlo.|Oublier ta progression sur ce téléphone ? Il faudra ton code joueur pour la retrouver.|要從這支手機移除進度嗎？之後需要玩家代碼才能找回。|Kalimutan ang progreso mo rito? Kakailanganin mo ang player code para mabalik.|このスマホの記録を消しますか？元に戻すにはプレイヤーコードが必要です。
Play a game with "Save my progress" ticked, or type a player code you already have.|Juega con "Guardar mi progreso" marcado o escribe un código que ya tengas.|Joue avec « Garder ma progression » coché, ou saisis un code que tu as déjà.|勾選「儲存我的進度」玩一場，或輸入已有的玩家代碼。|Maglaro nang may check ang "I-save ang progreso ko", o i-type ang player code mo.|「記録を保存」にチェックを入れて遊ぶか、持っているコードを入力してください。
My progress|Mi progreso|Ma progression|我的進度|Ang progreso ko|自分の記録
You reached star level {}!|¡Alcanzaste el nivel de estrella {}!|Niveau étoile {} atteint !|你達到星級 {}！|Naabot mo ang star level {}!|スターレベル{}になった！
⭐ Star level {}|⭐ Nivel de estrella {}|⭐ Niveau étoile {}|⭐ 星級 {}|⭐ Star level {}|⭐ スターレベル{}
+{} points, {} in the season|+{} puntos, {} en la temporada|+{} points, {} de la saison|+{} 分，本季{}|+{} puntos, {} sa season|+{}点、シーズン{}
earned for the shop|ganadas para la tienda|gagnées pour la boutique|可在商店使用|para sa tindahan|ショップで使えるコイン
You unlocked a new avatar extra: {}|Desbloqueaste un nuevo accesorio: {}|Nouvel accessoire débloqué : {}|解鎖新的頭像配件：{}|May bago kang accessory: {}|新しいアイテムを解放：{}
New badge:|Nueva insignia:|Nouveau badge :|新徽章：|Bagong badge:|新しいバッジ：
Practise {} missed questions|Practica {} preguntas falladas|Revoir {} questions ratées|練習 {} 題答錯的題目|Sanayin ang {} maling tanong|まちがえた{}問を練習
Practise {} missed question|Practica {} pregunta fallada|Revoir {} question ratée|練習 {} 題答錯的題目|Sanayin ang {} maling tanong|まちがえた{}問を練習
Stop|Parar|Arrêter|停止|Itigil|やめる
{} of {} learned|{} de {} aprendidas|{} sur {} apprises|已學會 {} / {}|{} sa {} ang natutunan|{1}問中{0}問おぼえた
You know them all now!|¡Ya te las sabes todas!|Tu les sais toutes !|你全部都會了！|Alam mo na lahat!|もう全部わかるね！
You got all {} right.|Acertaste las {}.|Tu as eu les {} justes.|{} 題全部答對。|Tama lahat ng {}.|{}問すべて正解。
Done|Listo|Terminé|完成|Tapos|完了
Correct!|¡Correcto!|Correct !|答對了！|Tama!|正解！
Not quite|Casi|Pas tout à fait|差一點|Hindi pa|おしい
Answer:|Respuesta:|Réponse :|答案：|Sagot:|答え：
We'll come back to this one.|Volveremos a esta.|On y reviendra.|等一下會再問這題。|Babalikan natin ito.|あとでもう一度出ます。
Next|Siguiente|Suivant|下一題|Susunod|次へ
Homework|Deberes|Devoirs|作業|Takdang-aralin|宿題
Homework code|Código de los deberes|Code du devoir|作業代碼|Code ng takdang-aralin|宿題コード
Do homework|Hacer los deberes|Faire un devoir|寫作業|Gawin ang takdang-aralin|宿題をする
Open|Abrir|Ouvrir|開啟|Buksan|開く
1 question|1 pregunta|1 question|1 題|1 tanong|1問
{} questions|{} preguntas|{} questions|{} 題|{} tanong|{}問
The deadline has passed.|El plazo ha terminado.|La date limite est passée.|已過截止時間。|Lampas na sa deadline.|締め切りを過ぎました。
Finish by {}|Termina antes del {}|À finir avant le {}|截止時間：{}|Tapusin bago ang {}|締め切り：{}
There's no clock. Take your time.|No hay reloj. Tómate tu tiempo.|Pas de chrono. Prends ton temps.|沒有計時，慢慢來。|Walang orasan. Huwag magmadali.|時間制限なし。ゆっくりどうぞ。
Start|Empezar|Commencer|開始|Simulan|始める
All done!|¡Todo listo!|C'est fini !|全部完成！|Tapos na lahat!|全部おわり！
Your answers are in.|Tus respuestas están enviadas.|Tes réponses sont envoyées.|你的答案已送出。|Naipasa na ang mga sagot mo.|回答を受け付けました。
You answered {} of {}.|Respondiste {} de {}.|Tu as répondu à {} sur {}.|你回答了 {} / {} 題。|Nasagot mo ang {} sa {}.|{1}問中{0}問に回答しました。
{} of {}|{} de {}|{} sur {}|{} / {}|{} sa {}|{} / {}
BUZZ!|¡YA!|BUZZ !|搶答！|BUZZ!|早押し！
You buzzed first! Answer now.|¡Pulsaste primero! Responde ya.|Tu as buzzé en premier ! Réponds.|你最先搶答！快回答。|Nauna kang nag-buzz! Sumagot na.|一番に押した！答えよう。
is answering…|está respondiendo…|répond…|正在回答…|ay sumasagot…|が回答中…
You had your go on this one.|Ya tuviste tu turno en esta.|Tu as déjà tenté celle-ci.|這題你已經答過了。|Nasubukan mo na ito.|この問題はもう答えました。
Be ready. If they miss, you can buzz.|Prepárate. Si falla, puedes pulsar.|Tiens-toi prêt. En cas d'erreur, tu peux buzzer.|準備好，如果答錯，你就能搶答。|Maghanda. Kung magkamali siya, puwede kang mag-buzz.|準備しよう。まちがえたら押せます。
On to the next one|Vamos a la siguiente|Passons à la suivante|繼續下一題|Sa susunod naman|次の問題へ
Vote sent|Voto enviado|Vote envoyé|已投票|Naipadala ang boto|投票しました
Tap your favourite|Toca tu favorito|Touche ton préféré|點選你最喜歡的|Pindutin ang paborito mo|好きな絵をタップ
Your drawing|Tu dibujo|Ton dessin|你的畫|Guhit mo|あなたの絵
Yours|Tuyo|À toi|你的|Sa iyo|あなたの
Where next?|¿Adónde vamos?|Où aller ?|接下來去哪？|Saan susunod?|次はどこへ？
The path with most votes wins.|Gana el camino con más votos.|Le chemin avec le plus de votes gagne.|得票最多的路線獲勝。|Panalo ang daang may pinakamaraming boto.|票が多い道に進みます。
Vote sent. Waiting for your team.|Voto enviado. Esperando a tu equipo.|Vote envoyé. On attend ton équipe.|已投票，等待隊友。|Naipadala ang boto. Hinihintay ang koponan mo.|投票しました。チームを待っています。
Easy: a third of your team must be right|Fácil: un tercio de tu equipo debe acertar|Facile : un tiers de l'équipe doit avoir juste|簡單：隊伍三分之一要答對|Madali: ikatlong bahagi ng koponan dapat tama|かんたん：チームの3分の1が正解
Medium: half your team must be right|Media: la mitad de tu equipo debe acertar|Moyen : la moitié de l'équipe doit avoir juste|中等：隊伍一半要答對|Katamtaman: kalahati ng koponan dapat tama|ふつう：チームの半分が正解
Hard: three quarters must be right|Difícil: tres cuartos deben acertar|Difficile : les trois quarts doivent avoir juste|困難：四分之三要答對|Mahirap: tatlong-kapat dapat tama|むずかしい：4分の3が正解
Too far away|Demasiado lejos|Trop loin|太遠了|Masyadong malayo|遠すぎる
💰 Your team found {} treasure!|💰 ¡Tu equipo encontró un tesoro de {}!|💰 Ton équipe a trouvé {} de trésor !|💰 你的隊伍找到 {} 寶藏！|💰 Nakahanap ng {} kayamanan ang koponan mo!|💰 チームが{}の宝を見つけた！
🔒 {} of {} right, so the chest stays shut|🔒 {} de {} aciertos: el cofre sigue cerrado|🔒 {} sur {} justes : le coffre reste fermé|🔒 {} / {} 答對，寶箱打不開|🔒 {} sa {} ang tama, kaya sarado pa ang baul|🔒 {1}人中{0}人正解。宝箱は開かない
is the champion!|¡gana el torneo!|remporte le tournoi !|是冠軍！|ang kampeon!|がチャンピオン！
The grand final|La gran final|La grande finale|總決賽|Ang grand final|決勝戦
Grand final|Gran final|Grande finale|總決賽|Grand final|決勝戦
Watch the big screen and cheer them on.|Mira la pantalla grande y anímalos.|Regarde le grand écran et encourage-les.|看大螢幕幫他們加油。|Manood sa malaking screen at mag-cheer.|大画面を見て応援しよう。
You finished {} with {} points|Quedaste {} con {} puntos|Tu as fini {} avec {} points|你得到{}，{} 分|{} ka na may {} puntos|{}、{}点でした
Bring a weapon from your bag?|¿Llevas un arma de tu bolsa?|Prendre une arme de ton sac ?|要帶上背包裡的武器嗎？|Magdala ng sandata mula sa bag mo?|バッグの武器を持っていく？
Shop|Tienda|Boutique|商店|Tindahan|ショップ
Earn coins by playing. Right answers earn the most.|Gana monedas jugando. Los aciertos dan más.|Gagne des pièces en jouant. Les bonnes réponses rapportent le plus.|玩遊戲賺金幣，答對賺最多。|Kumita ng barya sa paglalaro. Pinakamalaki sa tamang sagot.|遊んでコインを集めよう。正解がいちばん多くもらえます。
Outfits|Accesorios|Tenues|造型|Mga suot|衣装
Dances|Bailes|Danses|舞蹈|Mga sayaw|ダンス
Weapons|Armas|Armes|武器|Mga sandata|武器
Wear these when you join your next game.|Póntelos al entrar en tu próxima partida.|Porte-les en rejoignant ta prochaine partie.|加入下一場遊戲時可以穿戴。|Isuot sa susunod mong laro.|次のゲームに参加するときに着られます。
Your avatar dances when you win something.|Tu avatar baila cuando ganas algo.|Ton avatar danse quand tu gagnes.|贏得獎項時，你的頭像會跳舞。|Sasayaw ang avatar mo kapag nanalo ka.|何かに勝つとアバターが踊ります。
Bring one weapon into a battle, race or boss game.|Lleva un arma a una batalla, carrera o jefe.|Emporte une arme en bataille, course ou boss.|可帶一件武器進入對戰、賽跑或魔王戰。|Magdala ng isang sandata sa battle, race o boss.|バトル、レース、ボス戦に1つ持っていけます。
It's yours!|¡Es tuyo!|C'est à toi !|是你的了！|Sa iyo na!|手に入れた！
Using this|En uso|Utilisé|使用中|Ginagamit|使用中
Use this|Usar|Utiliser|使用|Gamitin|使う
You have {}|Tienes {}|Tu en as {}|你有 {} 個|Mayroon kang {}|{}個持っている
Not enough coins yet.|Aún no tienes monedas suficientes.|Pas encore assez de pièces.|金幣還不夠。|Kulang pa ang barya mo.|コインが足りません。
You already have that.|Ya lo tienes.|Tu l'as déjà.|你已經有了。|Mayroon ka na niyan.|もう持っています。
Rejoin as|Volver como|Revenir en tant que|重新加入：|Bumalik bilang|もう一度参加：
Game PIN|PIN del juego|PIN du jeu|遊戲 PIN 碼|PIN ng laro|ゲームPIN
The live quiz game for any room. One big screen, everyone on their phone, and a ranking that never sits still.|El juego de preguntas en vivo para cualquier sala. Una pantalla grande, todos con su móvil y una clasificación que no para.|Le quiz en direct pour toutes les salles. Un grand écran, chacun son téléphone et un classement qui bouge sans arrêt.|適合任何場合的即時問答遊戲。一個大螢幕，人人用手機，排名隨時在變。|Ang live quiz para sa kahit anong kuwarto. Isang malaking screen, lahat naka-phone, at ranking na laging gumagalaw.|どこでも遊べるライブクイズ。大画面ひとつと、みんなのスマホで、順位は動きつづける。
Join|Entrar|Rejoindre|加入|Sumali|参加
Host a game|Organizar una partida|Animer une partie|主持遊戲|Mag-host ng laro|ゲームを開く
Nickname|Apodo|Pseudo|暱稱|Palayaw|ニックネーム
Save my progress|Guardar mi progreso|Garder ma progression|儲存我的進度|I-save ang progreso ko|記録を保存
Save my progress (⭐ {})|Guardar mi progreso (⭐ {})|Garder ma progression (⭐ {})|儲存我的進度（⭐ {}）|I-save ang progreso ko (⭐ {})|記録を保存（⭐ {}）
level {}|nivel {}|niveau {}|等級 {}|level {}|レベル{}
Reach star level {}|Alcanza el nivel de estrella {}|Atteins le niveau étoile {}|達到星級 {}|Abutin ang star level {}|スターレベル{}で解放
Colour {}|Color {}|Couleur {}|顏色 {}|Kulay {}|色 {}
Animations are off, because this device asks for less movement.|Las animaciones están desactivadas porque este dispositivo pide menos movimiento.|Les animations sont désactivées, car cet appareil demande moins de mouvement.|這個裝置要求減少動態效果，所以動畫已關閉。|Naka-off ang animation dahil humihiling ng mas kaunting galaw ang device na ito.|この端末は動きを減らす設定なので、アニメーションはオフです。
Turn on animations|Activar animaciones|Activer les animations|開啟動畫|I-on ang animation|アニメーションをオンにする
Turn off animations|Desactivar animaciones|Désactiver les animations|關閉動畫|I-off ang animation|アニメーションをオフにする
Connecting to the big screen…|Conectando con la pantalla grande…|Connexion au grand écran…|正在連接大螢幕…|Kumokonekta sa malaking screen…|大きな画面に接続中…
Reconnecting to the big screen…|Reconectando con la pantalla grande…|Reconnexion au grand écran…|正在重新連接大螢幕…|Kumokonekta ulit sa malaking screen…|大きな画面に再接続中…
Still reconnecting. Stay on this page and use the same Wi-Fi as the big screen.|Seguimos reconectando. Quédate en esta página y usa el mismo wifi que la pantalla grande.|Reconnexion en cours. Reste sur cette page et utilise le même Wi-Fi que le grand écran.|仍在重新連接。請留在此頁，並使用與大螢幕相同的 Wi-Fi。|Kumokonekta pa rin. Manatili sa page na ito at gamitin ang parehong Wi-Fi ng malaking screen.|まだ再接続中です。このページを開いたまま、大きな画面と同じWi-Fiを使ってください。
This phone found the game but could not connect. Use the same Wi-Fi as the big screen and turn off any VPN, then try again.|Este teléfono encontró el juego pero no pudo conectarse. Usa el mismo wifi que la pantalla grande, desactiva cualquier VPN e inténtalo de nuevo.|Ce téléphone a trouvé le jeu mais n'a pas pu se connecter. Utilise le même Wi-Fi que le grand écran, désactive tout VPN, puis réessaie.|這部裝置找到了遊戲，但無法連線。請使用與大螢幕相同的 Wi-Fi，關閉 VPN，然後再試一次。|Nahanap ng phone na ito ang laro pero hindi makakonekta. Gamitin ang parehong Wi-Fi ng malaking screen, i-off ang VPN, at subukan ulit.|ゲームは見つかりましたが、接続できませんでした。大きな画面と同じWi-Fiを使い、VPNをオフにして、もう一度試してください。
The big screen is not answering. If a new game was opened there, scan the new code.|La pantalla grande no responde. Si se abrió un juego nuevo, escanea el código nuevo.|Le grand écran ne répond pas. Si une nouvelle partie est ouverte, scanne le nouveau code.|大螢幕沒有回應。如果已開啟新遊戲，請掃描新的代碼。|Hindi sumasagot ang malaking screen. Kung may bagong laro, i-scan ang bagong code.|大きな画面から返事がありません。新しいゲームが始まっていたら、新しいコードを読み取ってください。
Join game|Entrar al juego|Rejoindre le jeu|加入遊戲|Sumali sa laro|ゲームに参加
Use a different PIN|Usar otro PIN|Utiliser un autre PIN|使用其他 PIN 碼|Gumamit ng ibang PIN|別のPINを使う
That game has ended, or you were removed.|La partida terminó o te han sacado.|La partie est finie, ou tu as été retiré.|遊戲已結束，或你已被移除。|Tapos na ang laro, o inalis ka.|ゲームが終わったか、退出になりました。
The next game is starting.|Empieza la próxima partida.|La prochaine partie commence.|下一場遊戲開始了。|Magsisimula na ang susunod na laro.|次のゲームが始まります。
You're in!|¡Estás dentro!|C'est bon !|加入成功！|Kasali ka na!|参加しました！
Find yourself on the big screen.|Búscate en la pantalla grande.|Cherche-toi sur le grand écran.|在大螢幕上找到自己。|Hanapin ang sarili mo sa malaking screen.|大画面で自分を見つけよう。
Pick your team|Elige tu equipo|Choisis ton équipe|選擇隊伍|Pumili ng koponan|チームを選ぼう
Round {} of {}|Ronda {} de {}|Manche {} sur {}|第 {} 回合，共 {} 回合|Round {} ng {}|ラウンド {} / {}
You're {} with {} points|Vas {} con {} puntos|Tu es {} avec {} points|你目前{}，{} 分|{} ka na may {} puntos|{}、{}点
You're {} in the tournament with {} points|Vas {} en el torneo con {} puntos|Tu es {} du tournoi avec {} points|你在錦標賽{}，{} 分|{} ka sa tournament na may {} puntos|大会で{}、{}点
You're the champion!|¡Eres el campeón!|Tu es champion !|你是冠軍！|Ikaw ang kampeon!|あなたがチャンピオン！
Thanks for a great final!|¡Gracias por una gran final!|Merci pour cette belle finale !|感謝精彩的決賽！|Salamat sa magandang final!|すばらしい決勝でした！
Question {} of {}|Pregunta {} de {}|Question {} sur {}|第 {} 題，共 {} 題|Tanong {} ng {}|問題 {} / {}
Level {}|Nivel {}|Niveau {}|等級 {}|Level {}|レベル{}
Level {} {}|Nivel {}: {}|Niveau {} : {}|等級 {} {}|Level {} {}|レベル{} {}
{}× points|{}× puntos|{}× points|{} 倍分數|{}× puntos|得点{}倍
Get ready|Prepárate|Prépare-toi|準備好|Maghanda|よーい
Level up|Siguiente nivel|Niveau suivant|升級|Susunod na level|レベルアップ
Final level|Último nivel|Dernier niveau|最後一關|Huling level|最終レベル
Amazing!|¡Increíble!|Incroyable !|太厲害了！|Ang galing!|すごい！
Final wager|Apuesta final|Mise finale|最後賭注|Huling taya|最後のかけ
One question left. Get it right to win your bet, or wrong to lose it.|Queda una pregunta. Acierta para ganar tu apuesta o falla y piérdela.|Plus qu'une question. Juste, tu gagnes ta mise. Faux, tu la perds.|剩最後一題。答對贏得賭注，答錯就輸掉。|Isang tanong na lang. Tama, panalo ang taya. Mali, talo.|残り1問。正解ならかけた点をもらい、不正解なら失います。
Play it safe|Ir a lo seguro|Jouer la sécurité|保守一點|Maging maingat|安全にいく
A quarter|Un cuarto|Un quart|四分之一|Sangkapat|4分の1
Half|La mitad|La moitié|一半|Kalahati|半分
All in!|¡Todo!|Tapis !|全押！|Todo na!|全部かける！
{} on the line|{} en juego|{} en jeu|賭上 {} 分|{} ang nakataya|{}点をかけた
Playing it safe|A lo seguro|Prudence|保守一點|Nag-iingat|安全にいきました
Nothing to bet yet|Nada que apostar todavía|Rien à miser pour l'instant|還沒有分數可賭|Wala pang maitaya|まだかける点がありません
Waiting for everyone else.|Esperando a los demás.|On attend les autres.|等待其他人。|Hinihintay ang iba.|ほかの人を待っています。
Frozen!|¡Congelado!|Gelé !|被冰凍了！|Nagyelo!|凍った！
Hang on, thawing out…|Espera, descongelando…|Patiente, ça dégèle…|等一下，解凍中…|Sandali, natutunaw na…|とけるまで待ってね…
You're out, but you can still play for points.|Estás fuera, pero puedes seguir sumando puntos.|Tu es éliminé, mais tu peux encore marquer des points.|你出局了，但還是可以繼續得分。|Talo ka na, pero puwede ka pang kumuha ng puntos.|アウトですが、点は取れます。
🔊 Read it again|🔊 Leer otra vez|🔊 Relire|🔊 再讀一次|🔊 Basahin ulit|🔊 もう一度読む
Play the sound|Reproducir el sonido|Écouter le son|播放聲音|Patugtugin ang tunog|音を再生
Double my points|Duplicar mis puntos|Doubler mes points|分數加倍|Doblehin ang puntos ko|得点を2倍に
Double is on|Doble activado|Double activé|已啟用加倍|Naka-doble na|2倍オン
Double used|Doble usado|Double utilisé|加倍已用過|Nagamit na ang doble|2倍は使用済み
Locked in|Respuesta enviada|C'est envoyé|已送出|Naisumite na|回答しました
Send this place|Enviar este lugar|Envoyer cet endroit|送出這個位置|Ipadala ang lugar na ito|この場所を送る
Tap the picture|Toca la imagen|Touche l'image|點一下圖片|Pindutin ang larawan|画像をタップ
Tap one on the left, then its match on the right.|Toca uno a la izquierda y luego su pareja a la derecha.|Touche un élément à gauche, puis sa paire à droite.|點左邊一個，再點右邊相配的。|Pumili sa kaliwa, saka ang katugma sa kanan.|左を1つ選び、右の合うものをタップ。
Send pairs|Enviar parejas|Envoyer les paires|送出配對|Ipadala ang mga pares|ペアを送る
Type your answer|Escribe tu respuesta|Écris ta réponse|輸入答案|I-type ang sagot mo|答えを入力
Your answer|Tu respuesta|Ta réponse|你的答案|Ang sagot mo|あなたの答え
Send answer|Enviar respuesta|Envoyer la réponse|送出答案|Ipadala ang sagot|答えを送る
Your guess|Tu estimación|Ton estimation|你的猜測|Ang hula mo|あなたの予想
Send guess|Enviar estimación|Envoyer l'estimation|送出猜測|Ipadala ang hula|予想を送る
Lower|Menos|Moins|減少|Mas mababa|下げる
Higher|Más|Plus|增加|Mas mataas|上げる
{} to {}|De {} a {}|De {} à {}|{} 到 {}|{} hanggang {}|{}から{}
Tap them in the right order.|Tócalos en el orden correcto.|Touche-les dans le bon ordre.|依正確順序點選。|Pindutin sa tamang pagkakasunod.|正しい順番にタップ。
Send order|Enviar orden|Envoyer l'ordre|送出順序|Ipadala ang ayos|順番を送る
Not this time|Esta vez no|Pas cette fois|這次沒答對|Hindi ngayon|ざんねん
Time's up|Se acabó el tiempo|Temps écoulé|時間到|Ubos na ang oras|時間切れ
Time's up.|Se acabó el tiempo.|Temps écoulé.|時間到。|Ubos na ang oras.|時間切れです。
You can answer from the next question.|Puedes responder desde la próxima pregunta.|Tu pourras répondre dès la prochaine question.|你可以從下一題開始作答。|Makakasagot ka mula sa susunod na tanong.|次の問題から答えられます。
No drawing this time|Esta vez sin dibujo|Pas de dessin cette fois|這次沒有畫|Walang guhit ngayon|今回は絵がありません
Yours was the favourite!|¡El tuyo fue el favorito!|Le tien est le préféré !|你的畫最受歡迎！|Ikaw ang paborito!|あなたの絵が一番人気！
Nice drawing!|¡Buen dibujo!|Joli dessin !|畫得真好！|Ang ganda ng guhit!|いい絵だね！
1 vote|1 voto|1 vote|1 票|1 boto|1票
{} votes|{} votos|{} votes|{} 票|{} boto|{}票
💀 That was your last life|💀 Era tu última vida|💀 C'était ta dernière vie|💀 那是你最後一條命|💀 Iyon ang huling buhay mo|💀 最後のライフでした
💔 You lost a life. {} left|💔 Perdiste una vida. Quedan {}|💔 Tu perds une vie. Il en reste {}|💔 失去一條命，剩 {} 條|💔 Nabawasan ka ng buhay. {} ang natitira|💔 ライフが1つ減った。残り{}
😅 Everyone missed it, so nobody is out|😅 Fallaron todos, así que nadie queda fuera|😅 Tout le monde s'est trompé, personne n'est éliminé|😅 大家都答錯，所以沒人出局|😅 Mali ang lahat, kaya walang matatanggal|😅 全員まちがえたので脱落なし
💖 You won back a life|💖 Recuperaste una vida|💖 Tu récupères une vie|💖 你贏回一條命|💖 Nabawi mo ang isang buhay|💖 ライフが1つ戻った
🎲 Your bet paid off: +{}|🎲 Tu apuesta salió bien: +{}|🎲 Pari gagné : +{}|🎲 賭對了：+{}|🎲 Panalo ang taya mo: +{}|🎲 かけに勝った：+{}
🎲 You lost your bet: −{}|🎲 Perdiste tu apuesta: −{}|🎲 Pari perdu : −{}|🎲 賭輸了：−{}|🎲 Talo ang taya mo: −{}|🎲 かけに負けた：−{}
🎰 Jackpot! 500 extra for being first|🎰 ¡Premio! 500 extra por ser el primero|🎰 Jackpot ! 500 de plus pour le premier|🎰 大獎！第一個答對多得 500|🎰 Jackpot! 500 dagdag dahil nauna ka|🎰 ジャックポット！一番のりで500点
Doubled|Duplicado|Doublé|已加倍|Nadoble|2倍
{} in a row|{} seguidas|{} de suite|連續 {} 題|{} sunod-sunod|{}連続
team power|de fuerza de equipo|de force d'équipe|團隊力量|lakas ng koponan|チームパワー
🧲 A leech took {} points|🧲 Una sanguijuela te quitó {} puntos|🧲 Une sangsue t'a pris {} points|🧲 吸分器拿走你 {} 分|🧲 Kinuha ng linta ang {} puntos|🧲 {}点吸い取られた
🧲 Your leech stole {} points!|🧲 ¡Tu sanguijuela robó {} puntos!|🧲 Ta sangsue a volé {} points !|🧲 你的吸分器偷了 {} 分！|🧲 Nakanakaw ang linta mo ng {} puntos!|🧲 {}点吸い取った！
Level up! You're a {}|¡Subes de nivel! Eres {}|Niveau supérieur ! Te voilà {}|升級了！你是{}|Level up! Isa ka nang {}|レベルアップ！{}になった
You won a|Ganaste:|Tu gagnes :|你贏得|Nanalo ka ng|手に入れた：
🏁 You finished {}!|🏁 ¡Llegaste {}!|🏁 Tu finis {} !|🏁 你跑到終點，{}！|🏁 {} kang nakatapos!|🏁 {}でゴール！
You're {} of {}|Vas {} de {}|Tu es {} sur {}|你目前{}，共 {} 人|{} ka sa {}|{1}人中{0}
You're leading!|¡Vas en cabeza!|Tu es en tête !|你領先！|Ikaw ang nangunguna!|トップです！
Only you so far|Solo tú por ahora|Que toi pour l'instant|目前只有你|Ikaw pa lang|今はあなただけ
Your own place|Tu puesto|Ta place|你的名次|Ang puwesto mo|自分の順位
{} points behind|{} puntos por detrás de|{} points derrière|落後 {} 分：|{} puntos ang habol kay|あと{}点で追いつく：
🏁 You finished the race!|🏁 ¡Terminaste la carrera!|🏁 Course terminée !|🏁 你跑完了！|🏁 Natapos mo ang karera!|🏁 ゴールしました！
Your turn ended on question {}|Tu turno terminó en la pregunta {}|Ton tour s'est arrêté à la question {}|你在第 {} 題結束|Natapos ang turn mo sa tanong {}|問題{}で終わりました
{} still standing|Quedan {} en pie|{} encore en jeu|還剩 {} 人|{} pa ang natitira|残り{}人
▲ Up {}|▲ Subes {}|▲ +{}|▲ 上升 {}|▲ Umakyat ng {}|▲ {}アップ
▼ Down {}|▼ Bajas {}|▼ −{}|▼ 下降 {}|▼ Bumaba ng {}|▼ {}ダウン
You've used {} power|Has usado {} de fuerza|Tu as utilisé {} de force|你用了 {} 力量|{} lakas ang nagamit mo|{}パワーを使った
Victory!|¡Victoria!|Victoire !|勝利！|Tagumpay!|勝利！
It got away!|¡Se escapó!|Il s'est enfui !|牠逃走了！|Nakatakas!|逃げられた！
You helped win over {}.|Ayudaste a ganarte a {}.|Tu as aidé à conquérir {}.|你幫忙贏過了 {}。|Tumulong kang mapaamo si {}.|{}に勝つのを手伝った。
{} had {}% health left.|A {} le quedaba {}% de salud.|Il restait {1}% de santé à {0}.|{} 還剩 {}% 生命值。|{1}% pa ang buhay ni {0}.|{}の体力は残り{}%でした。
You used {} power and got {} of {} right.|Usaste {} de fuerza y acertaste {} de {}.|Tu as utilisé {} de force et eu {} sur {} justes.|你用了 {} 力量，答對 {} / {} 題。|{} lakas ang nagamit mo at {} sa {} ang tama.|{0}パワー、{2}問中{1}問正解。
You finished|Quedaste|Tu as fini|你的名次|Natapos ka bilang|最終順位
Last one standing!|¡El último en pie!|Dernier debout !|最後留下的人！|Huling natira!|最後の生き残り！
You survived!|¡Sobreviviste!|Tu as survécu !|你活下來了！|Nakaligtas ka!|生き残った！
{} points, {} of {} correct|{} puntos, {} de {} correctas|{} points, {} sur {} justes|{} 分，答對 {} / {}|{} puntos, {} sa {} ang tama|{0}点、{2}問中{1}問正解
came {}|quedó {}|a fini {}|獲得{}|ay {}|は{}
{} pts|{} pts|{} pts|{} 分|{} pts|{}点
Choose your weapon|Elige tu arma|Choisis ton arme|選擇武器|Pumili ng sandata|武器を選ぼう
Pick your target|Elige tu objetivo|Choisis ta cible|選擇目標|Pumili ng target|ねらう相手を選ぼう
Use {}|Usar {}|Utiliser {}|使用{}|Gamitin ang {}|{}を使う
Save for later|Guardar para después|Garder pour plus tard|留著以後用|Itabi muna|あとで使う
Saved for later|Guardado para después|Gardé pour plus tard|已留著|Itinabi|とっておいた
Nobody just ahead of you to swap with.|No hay nadie justo delante para intercambiar.|Personne juste devant toi pour échanger.|前面沒有可以交換的人。|Walang nasa unahan mo na mapapalitan.|すぐ上に入れかえる相手がいません。
Nobody left to hit this round.|No queda nadie a quien atacar esta ronda.|Plus personne à toucher cette manche.|這回合沒有可攻擊的人。|Wala nang matatamaan sa round na ito.|このラウンドで攻撃できる相手はいません。
Answer correctly to win a weapon.|Acierta para ganar un arma.|Réponds juste pour gagner une arme.|答對就能贏得武器。|Sumagot nang tama para manalo ng sandata.|正解すると武器がもらえます。
Brace yourself|Prepárate|Accroche-toi|準備承受攻擊|Humanda ka|かまえて！
Direct hit!|¡Impacto directo!|Touché !|命中！|Sapul!|命中！
Cheer them on!|¡Anímalos!|Encourage-les !|幫他們加油！|I-cheer sila!|応援しよう！
Your next answer wins a new weapon.|Tu próxima respuesta gana un arma nueva.|Ta prochaine réponse gagne une nouvelle arme.|下一次作答可贏得新武器。|May bagong sandata sa susunod mong sagot.|次の回答で新しい武器がもらえます。
{} is on|{} activado|{} activé|已啟用{}|Naka-on ang {}|{}オン
Turbo is on|Turbo activado|Turbo activé|加速已啟用|Naka-on ang Turbo|ターボオン
Your power: {}!|Tu fuerza: ¡{}!|Ta force : {} !|你的力量：{}！|Lakas mo: {}!|パワー：{}！
You shielded the team!|¡Protegiste al equipo!|Tu protèges l'équipe !|你保護了團隊！|Prinotektahan mo ang koponan!|チームを守った！
You healed the team by {}.|Curaste al equipo {}.|Tu soignes l'équipe de {}.|你幫團隊恢復 {}。|Pinagaling mo ang koponan nang {}.|チームを{}回復した。
The boss is {}% frozen.|El jefe está {}% congelado.|Le boss est gelé à {}%.|魔王已冰凍 {}%。|{}% nang nagyeyelo ang boss.|ボスは{}%凍っている。
The team shield is now {}.|El escudo del equipo es ahora {}.|Le bouclier d'équipe est à {}.|團隊護盾現在是 {}。|{} na ang kalasag ng koponan.|チームのシールドは{}になった。
{} had a shield up.|{} tenía un escudo.|{} avait un bouclier.|{} 有護盾。|May kalasag si {}.|{}はシールドを張っていた。
{} lost {}. You gained {}!|{} perdió {}. ¡Ganaste {}!|{} perd {}. Tu gagnes {} !|{} 失去 {}，你得到 {}！|Nabawasan si {} ng {}. Nakakuha ka ng {}!|{}は{}失った。あなたは{}ゲット！
{} lost {}|{} perdió {}|{} perd {}|{} 失去 {}|Nabawasan si {} ng {}|{}は{}失った
You swapped places with {}!|¡Cambiaste de puesto con {}!|Tu as échangé ta place avec {} !|你和 {} 交換了名次！|Nakipagpalit ka ng puwesto kay {}!|{}と順位を入れかえた！
{} will feel that next question.|{} lo notará en la próxima pregunta.|{} le sentira à la prochaine question.|{} 下一題就會感受到。|Mararamdaman iyan ni {} sa susunod na tanong.|{}は次の問題で思い知るでしょう。
Your shield blocked {}'s {}!|Tu escudo bloqueó el ataque de {}: {}|Ton bouclier a bloqué {} : {}|你的護盾擋下了 {} 的{}！|Nasangga ng kalasag mo ang {1} ni {0}!|シールドが{}の{}を防いだ！
{} blasted {} points off you|{} te quitó {} puntos|{} t'a fait perdre {} points|{} 打掉你 {} 分|Binawasan ka ni {} ng {} puntos|{}に{}点吹き飛ばされた
{} dropped a meteor: −{}|{} lanzó un meteoro: −{}|{} a lâché un météore : −{}|{} 丟下隕石：−{}|Naghulog si {} ng bulalakaw: −{}|{}が隕石を落とした：−{}
{} swapped places with you|{} cambió de puesto contigo|{} a échangé sa place avec toi|{} 和你交換了名次|Nakipagpalit si {} ng puwesto sa iyo|{}に順位を入れかえられた
{} froze you for the next question|{} te congeló para la próxima pregunta|{} t'a gelé pour la prochaine question|{} 冰凍了你的下一題|Pinayelo ka ni {} para sa susunod na tanong|{}に次の問題で凍らされる
{} fogged your next question|{} nubló tu próxima pregunta|{} a embrumé ta prochaine question|{} 讓你的下一題起霧|Pinalabo ni {} ang susunod mong tanong|{}に次の問題をぼかされた
{} is leeching your next points|{} chupará tus próximos puntos|{} va aspirer tes prochains points|{} 會吸走你下次的分數|Sisipsipin ni {} ang susunod mong puntos|{}に次の得点を吸い取られる
Enter a nickname.|Escribe un apodo.|Entre un pseudo.|請輸入暱稱。|Maglagay ng palayaw.|ニックネームを入力してください。
That nickname is taken. Try another.|Ese apodo ya está en uso. Prueba otro.|Ce pseudo est pris. Essaies-en un autre.|這個暱稱有人用了，換一個吧。|May gumagamit na ng palayaw na iyan. Subukan ang iba.|そのニックネームは使われています。別の名前にしてください。
No game with that PIN. Check the big screen.|No hay ningún juego con ese PIN. Mira la pantalla grande.|Aucun jeu avec ce PIN. Regarde le grand écran.|沒有這個 PIN 碼的遊戲，請看大螢幕。|Walang laro sa PIN na iyan. Tingnan ang malaking screen.|そのPINのゲームはありません。大画面を確認してください。
No homework with that code. Check it and try again.|No hay deberes con ese código. Revísalo e inténtalo otra vez.|Aucun devoir avec ce code. Vérifie et réessaie.|沒有這個代碼的作業，請再確認。|Walang takdang-aralin sa code na iyan. Tingnan ulit.|そのコードの宿題はありません。確認してもう一度入力してください。
Someone with that name has already started. Carry on from the phone you used, or add an initial.|Alguien con ese nombre ya empezó. Sigue en el móvil que usaste o añade una inicial.|Quelqu'un avec ce nom a déjà commencé. Continue sur le téléphone utilisé, ou ajoute une initiale.|已經有人用這個名字開始了。請用原本的手機繼續，或加上姓氏縮寫。|May nagsimula na sa pangalang iyan. Ituloy sa dating phone, o magdagdag ng inisyal.|その名前の人はもう始めています。前に使ったスマホで続けるか、名前に文字を足してください。
That player code doesn't match anyone here.|Ese código no coincide con nadie.|Ce code ne correspond à personne ici.|找不到這個玩家代碼。|Walang katugma ang player code na iyan.|そのプレイヤーコードは見つかりません。
The host has locked this game.|El anfitrión ha bloqueado la partida.|L'hôte a verrouillé cette partie.|主持人已鎖定這場遊戲。|Ni-lock ng host ang larong ito.|ホストがゲームをロックしました。
The final has started. You can watch it on the big screen.|La final ha empezado. Puedes verla en la pantalla grande.|La finale a commencé. Tu peux la suivre sur le grand écran.|決賽已開始，你可以看大螢幕。|Nagsimula na ang final. Panoorin sa malaking screen.|決勝が始まっています。大画面で見られます。
That game has finished.|Esa partida ha terminado.|Cette partie est finie.|那場遊戲已結束。|Tapos na ang larong iyan.|そのゲームは終わりました。
This game is full.|La partida está llena.|La partie est pleine.|遊戲人數已滿。|Puno na ang laro.|ゲームは満員です。
You already answered.|Ya respondiste.|Tu as déjà répondu.|你已經回答了。|Nakasagot ka na.|もう回答しました。
You already voted.|Ya votaste.|Tu as déjà voté.|你已經投票了。|Nakaboto ka na.|もう投票しました。
Someone was faster!|¡Alguien fue más rápido!|Quelqu'un a été plus rapide !|有人比你快！|May mas mabilis!|先に押されました！
Too many tries. Wait a minute and try again.|Demasiados intentos. Espera un minuto.|Trop d'essais. Attends une minute.|嘗試太多次，請等一分鐘再試。|Masyadong maraming subok. Maghintay ng isang minuto.|回数が多すぎます。1分待ってからもう一度どうぞ。
No translation|Sin traducción|Pas de traduction|不翻譯|Walang salin|翻訳しない
Questions|Preguntas|Questions|題目|Mga tanong|問題
Translated|Traducidas|Traduites|翻譯後|Isinalin|翻訳
Show both|Mostrar ambas|Afficher les deux|兩種都顯示|Ipakita pareho|両方表示
As written|Como se escribieron|Telles quelles|原文|Ayon sa pagkakasulat|元のまま
This quiz comes in other languages. Pick yours if you like.|Este juego está en otros idiomas. Elige el tuyo si quieres.|Ce quiz existe en d'autres langues. Choisis la tienne si tu veux.|這份測驗有其他語言，你可以選擇自己的語言。|May ibang wika ang quiz na ito. Piliin ang sa iyo kung gusto mo.|このクイズは他の言語でも遊べます。よければ選んでください。
the marked place|el lugar marcado|l'endroit marqué|標記的位置|ang minarkahang lugar|印のついた場所
goes with one of|va con uno de|va avec l'un de|配對其中一個|katugma ng isa sa|次のどれかと合う
blank|espacio|blanc|空格|patlang|空欄
Reading aloud is on.|La lectura en voz alta está activada.|La lecture à voix haute est activée.|已開啟朗讀。|Naka-on ang pagbasa nang malakas.|読み上げをオンにしました。
The question comes after the video.|La pregunta llega después del vídeo.|La question vient après la vidéo.|影片結束後就會出題。|Susunod ang tanong pagkatapos ng video.|動画のあとに問題が出ます。
Watch the big screen|Mira la pantalla grande|Regarde le grand écran|請看大螢幕|Tingnan ang malaking screen|大画面を見てください
Next question|Siguiente pregunta|Question suivante|下一題|Susunod na tanong|次の問題
is picking the next question…|está eligiendo la siguiente pregunta…|choisit la prochaine question…|正在選下一題…|ay pumipili ng susunod na tanong…|が次の問題を選んでいます…
Coming up…|Ya viene…|Ça arrive…|即將開始…|Parating na…|まもなく…
Harder questions are worth more.|Las preguntas difíciles valen más.|Les questions difficiles valent plus.|越難的題目分數越高。|Mas mataas ang puntos ng mas mahihirap.|難しい問題ほど高得点です。
Your pick!|¡Te toca elegir!|À toi de choisir !|輪到你選！|Ikaw ang pipili!|あなたが選ぶ番！
VS|VS|VS|VS|VS|VS
They are guessing now.|Están adivinando ahora.|Ils devinent maintenant.|他們正在猜。|Nanghuhula na sila.|2人が予想中です。
Next, you bet on who is closer.|Después, apuesta por quién se acerca más.|Ensuite, parie sur le plus proche.|接著由你押誰比較接近。|Susunod, pupusta ka kung sino ang mas malapit.|次に、どちらが近いか賭けます。
Your guess is in|Tu respuesta está enviada|Ta réponse est envoyée|你的猜測已送出|Naipadala na ang hula mo|予想を送りました
Everyone else is betting on who is closer.|Los demás apuestan por quién se acerca más.|Les autres parient sur le plus proche.|其他人正在押誰比較接近。|Pumupusta ang iba kung sino ang mas malapit.|みんながどちらが近いか賭けています。
Who is closer?|¿Quién se acerca más?|Qui est le plus proche ?|誰比較接近？|Sino ang mas malapit?|どちらが近い？
Your bet is in.|Tu apuesta está hecha.|Ton pari est enregistré.|你已下注。|Nakapusta ka na.|賭けました。
You're in the duel!|¡Estás en el duelo!|Tu es dans le duel !|你參加對決！|Kasali ka sa duelo!|あなたが対決に出ます！
You're in the duel! Closest guess wins.|¡Estás en el duelo! Gana quien más se acerque.|Tu es dans le duel ! Le plus proche gagne.|你參加對決！最接近的獲勝。|Kasali ka sa duelo! Panalo ang pinakamalapit.|あなたが対決に出ます！近いほうが勝ち。
It's a tie!|¡Empate!|Égalité !|平手！|Tabla!|引き分け！
You won the duel!|¡Ganaste el duelo!|Tu as gagné le duel !|你贏了對決！|Nanalo ka sa duelo!|対決に勝ちました！
They were closer|La otra persona se acercó más|L'autre était plus proche|對方比較接近|Mas malapit ang kalaban|相手のほうが近かった
No guess this time|Esta vez sin respuesta|Pas de réponse cette fois|這次沒有猜|Walang hula ngayon|今回は予想なし
Good call!|¡Buena elección!|Bien vu !|押對了！|Tama ang pusta mo!|お見事！
No bet this time|Esta vez sin apuesta|Pas de pari cette fois|這次沒有下注|Walang pusta ngayon|今回は賭けなし
Send my words|Enviar mis palabras|Envoyer mes mots|送出我的詞|Ipadala ang mga salita ko|言葉を送る
Type a word|Escribe una palabra|Écris un mot|輸入一個詞|Mag-type ng salita|言葉を入力
Another word (optional)|Otra palabra (opcional)|Un autre mot (facultatif)|再一個詞（可不填）|Isa pang salita (opsyonal)|もう1つ（任意）
Word {}|Palabra {}|Mot {}|第 {} 個詞|Salita {}|言葉{}
What everyone said|Lo que dijeron todos|Ce que tout le monde a dit|大家的答案|Ang sinabi ng lahat|みんなの言葉
No words this time|Esta vez sin palabras|Pas de mots cette fois|這次沒有詞|Walang salita ngayon|今回は言葉なし
🎉 Bingo! You were {}|🎉 ¡Bingo! Quedaste {}|🎉 Bingo ! Tu es {}|🎉 賓果！你是{}|🎉 Bingo! Ika-{} ka|🎉 ビンゴ！{}でした
One more square for a line!|¡Falta una casilla para una línea!|Plus qu'une case pour une ligne !|再一格就連成一線！|Isang kuwadro na lang para sa linya!|あと1マスで1列！
{} more squares for a line|Faltan {} casillas para una línea|Encore {} cases pour une ligne|再 {} 格連成一線|{} kuwadro pa para sa linya|あと{}マスで1列
Quickest! Two squares marked|¡El más rápido! Dos casillas marcadas|Le plus rapide ! Deux cases cochées|最快！標記兩格|Pinakamabilis! Dalawang kuwadro|最速！2マス獲得
Two squares marked|Dos casillas marcadas|Deux cases cochées|標記兩格|Dalawang kuwadro|2マス獲得
One square marked|Una casilla marcada|Une case cochée|標記一格|Isang kuwadro|1マス獲得
Bingo!|¡Bingo!|Bingo !|賓果！|Bingo!|ビンゴ！
{} to go|Faltan {}|Encore {}|還差 {}|{} pa|あと{}
{} of {} squares marked|{} de {} casillas marcadas|{} cases cochées sur {}|{}／{} 格已標記|{} sa {} kuwadro ang may marka|{}/{}マス獲得
That photo couldn't be used. Try another.|No se pudo usar esa foto. Prueba con otra.|Cette photo ne marche pas. Essaies-en une autre.|無法使用這張照片，請換一張。|Hindi magamit ang litratong iyon. Subukan ang iba.|その写真は使えません。別の写真を試してください。
The host is checking your photo|El anfitrión está revisando tu foto|L'hôte vérifie ta photo|主持人正在確認你的照片|Sinusuri ng host ang litrato mo|ホストが写真を確認中です
Take another photo|Hacer otra foto|Prendre une autre photo|再拍一張|Kumuha ng ibang litrato|撮り直す
📷 Use a photo of me|📷 Usar una foto mía|📷 Utiliser ma photo|📷 使用我的照片|📷 Gamitin ang litrato ko|📷 自分の写真を使う
The host would rather see your avatar this time.|Esta vez el anfitrión prefiere tu avatar.|Cette fois, l'hôte préfère ton avatar.|這次主持人希望使用你的頭像。|Mas gusto ng host ang avatar mo ngayon.|今回はアバターでお願いします。
The host checks it first. It is deleted after the game.|El anfitrión la revisa primero. Se borra después del juego.|L'hôte la vérifie d'abord. Elle est supprimée après le jeu.|主持人會先確認，遊戲結束後就會刪除。|Susuriin muna ito ng host. Buburahin pagkatapos ng laro.|先にホストが確認し、ゲーム後に削除されます。
This was a rehearsal, so nothing was saved.|Era un ensayo, así que no se guardó nada.|C'était une répétition, rien n'a été enregistré.|這是彩排，所以沒有儲存任何內容。|Ensayo lang ito, kaya walang na-save.|リハーサルなので何も保存されていません。
✨ See the highlights|✨ Ver los mejores momentos|✨ Voir les temps forts|✨ 查看精彩回顧|✨ Tingnan ang highlights|✨ ハイライトを見る
A question has already been picked.|Ya se eligió una pregunta.|Une question est déjà choisie.|已經選好題目了。|May napili nang tanong.|問題はもう選ばれました。
Betting has closed.|Las apuestas están cerradas.|Les paris sont fermés.|下注已截止。|Sarado na ang pustahan.|賭けは締め切られました。
Photos are turned off for this game.|Las fotos están desactivadas en este juego.|Les photos sont désactivées pour ce jeu.|這場遊戲已關閉照片。|Naka-off ang mga litrato sa larong ito.|このゲームでは写真はオフです。
Pick one of the two.|Elige a uno de los dos.|Choisis l'un des deux.|請二選一。|Pumili ng isa sa dalawa.|2人のどちらかを選んでください。
That square is gone. Pick another.|Esa casilla ya no está. Elige otra.|Cette case n'est plus là. Choisis-en une autre.|那一格已被選走，請選別的。|Wala na ang kuwadrong iyon. Pumili ng iba.|そのマスはもうありません。別のマスを選んでください。
Your bet is already in.|Tu apuesta ya está hecha.|Ton pari est déjà enregistré.|你已經下注了。|Nakapusta ka na.|もう賭けています。
It isn't your turn to pick.|No te toca elegir.|Ce n'est pas à toi de choisir.|還沒輪到你選。|Hindi ikaw ang pipili ngayon.|あなたが選ぶ番ではありません。
You're in the duel, so you can't bet.|Estás en el duelo, así que no puedes apostar.|Tu es dans le duel, tu ne peux pas parier.|你正在對決，不能下注。|Kasali ka sa duelo, kaya hindi ka makakapusta.|対決に出ているので賭けられません。
You passed {}!|¡Has adelantado a {}!|Tu as dépassé {} !|你超過了 {}！|Nalampasan mo si {}!|{}を抜きました！
{} passed you!|¡{} te ha adelantado!|{} t'a dépassé !|{} 超過你了！|Nalampasan ka ni {}!|{}に抜かれました！
{} is {} ahead. Go get them!|{} te saca {}. ¡A por ello!|{} a {} d'avance. Fonce !|{} 領先你 {} 分，快追上去！|Lamang si {} ng {}. Habulin mo!|{}が{}点リード。追いかけよう！
{} is {} behind you!|¡{} está a {} de ti!|{} est à {} derrière toi !|{} 只落後你 {} 分！|{} na lang ang habol ni {0} sa iyo!|{}が{}点差で追っています！
Class power|Poder de la clase|Pouvoir de la classe|全班能量|Lakas ng klase|クラスパワー
Power full! +{} each|¡Poder al máximo! +{} para todos|Pouvoir au max ! +{} chacun|能量滿了！每人 +{}|Puno na! +{} bawat isa|パワー満タン！全員+{}
Class power bonus: +{}|Bono de la clase: +{}|Bonus de la classe : +{}|全班能量獎勵：+{}|Bonus ng klase: +{}|クラスボーナス：+{}
Second chance {} of {}|Segunda oportunidad {} de {}|Seconde chance {} sur {}|第二次機會 {}／{}|Ikalawang pagkakataon {} ng {}|セカンドチャンス {}/{}
Thunderstorm|Tormenta|Orage|雷電風暴|Bagyo ng kidlat|雷雨
Lightning strikes four rivals|Los rayos golpean a cuatro rivales|La foudre frappe quatre rivaux|閃電擊中四名對手|Tatamaan ng kidlat ang apat na kalaban|雷が4人のライバルに落ちる
Dazzle the boss with lightning|Deslumbra al jefe con rayos|Éblouis le boss avec des éclairs|用閃電讓魔王眼花撩亂|Silawin ang boss gamit ang kidlat|いなずまでボスをびっくりさせる
{} struck you with lightning: −{}|{} te lanzó un rayo: −{}|{} t'a foudroyé : −{}|{} 用閃電擊中你：−{}|Tinamaan ka ng kidlat ni {}: −{}|{}の雷に打たれた：−{}
Gold trophy|Trofeo de oro|Trophée d'or|金獎盃|Gintong tropeo|金トロフィー
Silver trophy|Trofeo de plata|Trophée d'argent|銀獎盃|Pilak na tropeo|銀トロフィー
Bronze trophy|Trofeo de bronce|Trophée de bronze|銅獎盃|Tansong tropeo|銅トロフィー
Class score|Puntuación de la clase|Score de la classe|全班成績|Iskor ng klase|クラスの成績
{}% right|{} % de aciertos|{} % de bonnes réponses|答對 {}%|{}% tama|正解率{}%
New class record!|¡Nuevo récord de la clase!|Nouveau record de la classe !|全班新紀錄！|Bagong rekord ng klase!|クラス新記録！
Answer fast. Play fair. Take the crown.|Responde rápido. Juega limpio. Llévate la corona.|Réponds vite. Joue franc jeu. Prends la couronne.|快速作答，公平競賽，奪下王冠！|Sumagot nang mabilis. Maglaro nang patas. Kunin ang korona.|すばやく答えて、正々堂々と、王冠をつかめ。
Emerald Garden|Jardín Esmeralda|Jardin d'émeraude|翡翠花園|Hardin ng Esmeralda|エメラルドの庭
Deep Ocean|Océano Profundo|Océan profond|深海世界|Malalim na Dagat|深い海
Fire Mountain|Montaña de Fuego|Montagne de feu|火焰山|Bundok ng Apoy|炎の山
Storm Castle|Castillo de la Tormenta|Château de l'orage|雷電城堡|Kastilyo ng Bagyo|嵐の城
Outer Space|Espacio Exterior|Espace|外太空|Kalawakan|宇宙
`.trim().split('\n').map(l => l.split('|'));
// Turns [English, translation] rows into a function that translates any sentence made from them. {} stands for a value,
// taken in order; {0} and {1} let a language change the order. place: how the language writes "1st".
function translator(rows, place) {
  const exact = new Map(), patterns = [];
  for (const [from, to] of rows) {
    if (!to) continue;
    if (!from.includes('{}')) { exact.set(from, to); continue; }
    patterns.push([new RegExp(`^${from.split('{}').map(p => p.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.+?)')}$`), to, from.length]);
  }
  patterns.sort((a, b) => b[2] - a[2]); // the most exact wording wins
  const translate = s => {
    if (typeof s !== 'string' || !/[A-Za-z]/.test(s)) return s;
    const bare = s.trim(), t = bare.replace(/\u2002/g, ' '), around = x => s.replace(bare, () => x);
    if (exact.has(t)) return around(exact.get(t));
    const at = /^(\d[\d,.]*)(st|nd|rd|th)$/.exec(t);
    if (at) return around(place(at[1]));
    for (const [re, to] of patterns) {
      const m = re.exec(t);
      if (m) { let i = 0; const value = n => { const v = m[n + 1] ?? ''; return exact.get(v) ?? exact.get(v[0]?.toUpperCase() + v.slice(1)) ?? (/^\d+(st|nd|rd|th)$/.test(v) ? translate(v) : v); }; return around(to.replace(/\{(\d?)\}/g, (_, n) => value(n === '' ? i++ : +n))); }
    }
    return s;
  };
  return { translate, exact };
}
if (typeof module !== 'undefined') module.exports = { LANGUAGES, PHRASES };
