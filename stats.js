(function(){
const D=window.DATA,H=Object.fromEntries(D.heroes.map(h=>[h.id,h])),V=document.getElementById('view');
const LZ={slayer:'凱撒路',jungle:'打野',mid:'中路',dragon:'魔龍路',support:'輔助'},pc=x=>x==null?'－':Math.round(x*100)+'%';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LANES=Object.fromEntries(Stats.of(true).table().map(r=>[r.hero,r.lanes]));
const lane=h=>Object.entries(LANES[h]||{}).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||(H[h].routes||[])[0];
const img=h=>{const at=window.FACES&&FACES[h];return at?`<i class="sp im" style="background-position:${at[0]}% ${at[1]}%"></i>`:`<img src="${H[h].img}" alt="" loading="lazy">`};
const who=h=>`<button type="button" class="who" data-hero="${h}">${img(h)}<span>${esc(H[h].zh)}<br><small>${LZ[lane(h)]||''}</small></span></button>`;
let S,T;const st={pro:false,more:40,src:'',tab:'rate',sort:'presence',dir:-1,lane:'',hero:'',q:'',gq:''};
try{Object.assign(st,JSON.parse(sessionStorage.getItem('bp-stats')||'{}'))}catch(e){}
st.more=40;const load=()=>{S=Stats.of(st.pro);T=S.table();};load();
if(!H[st.hero])st.hero='';if(!H[st.gq])st.gq='';
const TABS={rate:'出場率表',see:'看到什麼選什麼',step:'每一手最常選',games:'每一場選角'};
const COL=[['presence','出場率',r=>pc(r.presence)],['pick','上場',r=>r.pick],['ban','被禁',r=>r.ban],['winRate','勝率',r=>r.winRate==null?'－':`${pc(r.winRate)}${r.pick<20?' <span class="few">場數少</span>':''}`],['win','勝敗',r=>r.pick?`${r.win} 勝 ${r.g-r.win} 敗`:'－'],['blue','藍方選',r=>r.blue],['red','紅方選',r=>r.red]];
const chips=()=>`<div class="chips">${['',...Object.keys(LZ)].map(l=>`<button type="button" data-lane="${l}" aria-pressed="${st.lane===l}">${l?LZ[l]:'全部'}</button>`).join('')}</div>`;
const inLane=h=>!st.lane||(LANES[h]||{})[st.lane]>0||(!LANES[h]&&(H[h].routes||[]).includes(st.lane));
const from=()=>`職業賽 ${S.count('world')+S.count('league')} 場${st.pro?'':`、高端玩家排位 ${S.count('high')} 場`}`;
function rate(){const v=r=>r[st.sort]==null?-1:r[st.sort];const L=T.filter(r=>inLane(r.hero)).sort((a,b)=>st.dir*(v(a)-v(b))||b.presence-a.presence);
 return chips()+`<p class="note">${from()}，合起來算。出場率＝上場加被禁的場數；角色大改過、數據整個變了的，只算改版後。點標題可以排序，點角色看細節。</p><div class="scroll rate"><table><thead><tr><th>角色</th>${COL.map(([k,n])=>`<th${st.sort===k?` aria-sort="${st.dir<0?'descending':'ascending'}"`:''}><button type="button" data-sort="${k}">${n}${st.sort===k?(st.dir<0?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead><tbody>${L.map(r=>`<tr><td>${who(r.hero)}</td>${COL.map(c=>`<td>${c[2](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
/* 角色頁：四列並排，一點開就全看到；每格是頭像＋名字＋一行數字 */
const cell=(h,a,b)=>`<button type="button" class="c" data-hero="${h}">${img(h)}<span class="nm">${esc(H[h].zh)}</span><span class="v">${a}</span>${b?`<span class="v2">${b}</span>`:''}</button>`;
const rec=r=>`${r.win} 勝 ${r.g-r.win} 敗${r.g&&r.g<20?' <i class="few">場數少</i>':''}`, none='<p class="note">沒有資料</p>';
const list=(L,f)=>L.length?L.map(f).join(''):none;
/* 對上誰：打過 10 場以上的照勝率分，贏最多的和輸最多的各五隻。不到 30 場又跟選手說的相反，就聽選手的、不列 */
function versus(vs,h){const win=new Set(counters(h,true).map(m=>m.bad)),lose=new Set(counters(h,false).map(m=>m.good)),L=vs.filter(r=>r.g>=10&&!(r.g<30&&(r.win/r.g>.5?lose:win).has(r.hero))).map(r=>({...r,p:r.win/r.g})),up=L.filter(r=>r.p>.5).sort((a,b)=>b.p-a.p||b.g-a.g).slice(0,5),dn=L.filter(r=>r.p<.5).sort((a,b)=>a.p-b.p||b.g-a.g).slice(0,5);
 const f=c=>r=>cell(r.hero,`<b class="${c}">${pc(r.p)}</b>`,rec(r));return `<h4>常贏</h4>${list(up,f('good'))}<h4>常輸</h4>${list(dn,f('bad'))}`;}
const counters=(h,mine)=>(D.matchups||[]).filter(m=>m.type==='counter'&&m[mine?'good':'bad']===h).sort((a,b)=>(b.confidence==='高')-(a.confidence==='高')||b.date.localeCompare(a.date));
const said=(h,mine)=>list(counters(h,mine).slice(0,5),m=>cell(m[mine?'bad':'good'],m.lane?LZ[m.lane]:'','')).replace('沒有資料','還沒找到');
const many=(h,mine)=>{const n=counters(h,mine).length;return n>5?`<small>（${n}）</small>`:'';};
const why=(h,mine)=>{const L=counters(h,mine);return L.length?`<ul class="cnt">${L.map(m=>{const o=m[mine?'bad':'good'];return `<li>${who(o)}<span>${m.lane?`<b>${LZ[m.lane]}</b>　`:''}${esc(m.why_zh)}<br><a href="${esc(m.source_url)}" target="_blank" rel="noopener">${esc(m.source_type)}・${esc(m.date)}</a></span></li>`}).join('')}</ul>`:'<p class="note">還沒找到可信的來源</p>';};
function see(){ if(!st.hero){const L=T.filter(r=>r.pick&&inLane(r.hero)&&(!st.q||H[r.hero].zh.includes(st.q)||(H[r.hero].aliases||[]).some(a=>a.includes(st.q)))).sort((a,b)=>b.pick-a.pick);
  return `<p class="note">對面選了誰？點一隻，看職業隊和高端玩家接著選什麼。</p><input class="search" id="sq" type="search" placeholder="打名字找角色" aria-label="打名字找角色" value="${esc(st.q)}">`+chips()+`<div class="pick-hero">${L.map(r=>`<button type="button" data-hero="${r.hero}">${img(r.hero)}${esc(H[r.hero].zh)}</button>`).join('')||'<p class="note">找不到這隻</p>'}</div>`;}
 const h=st.hero,r=T.find(x=>x.hero===h)||{pick:0,ban:0,win:0,g:0,presence:0},x=S.hero(h),z=esc(H[h].zh);
 return `<div class="hero-head">${img(h)}<div><h2>${z}</h2><p class="dim">上場 ${r.pick} 次，${r.win} 勝 ${r.g-r.win} 敗${r.g?`（${pc(r.win/r.g)}）`:''}，被禁 ${r.ban} 場<span class="wide">（${from()}）</span></p></div><div class="chips"><button type="button" data-back>換一隻</button><button type="button" data-games="${h}">每一場</button></div></div>
 <div class="four"><div><h3>下一手選什麼</h3>${list(x.next.slice(0,10),r=>cell(r.hero,`${pc(r.rate)}${r.more?' <b class="up">偏多</b>':''}`,rec(r)))}</div>
 <div><h3>常同隊</h3>${list(x.mate.slice(0,10),r=>cell(r.hero,`${r.n} 場`,rec(r)))}</div>
 <div><h3>對上誰</h3>${versus(x.vs,h)}</div>
 <div><h3>選手說的</h3><h4>${z}克制${many(h,true)}</h4>${said(h,true)}<h4>克制${z}${many(h,false)}</h4>${said(h,false)}</div></div>
 <details class="more-why"><summary>選手怎麼說、數字怎麼算</summary>
 <p class="note">下一手：對面看到${z}之後接著選的，世界賽${st.pro?'':'和高端玩家排位'}共 ${x.seen} 次看得到，勝敗是接招那隊的；<span class="wide">「偏多」是比平常那一手更常選。</span>各國聯賽沒有選角先後，算不進來。常同隊、對上誰：所有場次都算，勝敗是${z}這邊的；對上誰只列打過 10 場以上的，是整隊輸贏，不代表單挑強弱；標「場數少」的是不到 20 場，看看就好；不到 30 場又跟選手說的相反，就以選手為準、不列出來。角色大改過的，只算改版後。</p>
 <div class="cols"><div><h3>${z}克制誰</h3>${why(h,true)}</div><div><h3>誰克制${z}</h3>${why(h,false)}</div></div></details>`;}
const minis=(L,n)=>`<div class="row">${L.slice(0,6).map(r=>`<button type="button" class="mini" data-hero="${r.hero}">${img(r.hero)}<span>${esc(H[r.hero].zh)}<br><span class="dim">${r.n} 次 ${pc(r.n/n)}</span></span></button>`).join('')}</div>`;
function step(){const n={bluepick:0,redpick:0,blueban:0,redban:0},hb=S.highBans();return `<p class="note">依照比賽順序，每一手最常做的選擇。選角${st.pro?'是世界賽':'把世界賽和高端玩家排位合起來算'}，禁角是世界賽的；各國聯賽沒有先後，算不進來。</p>`+(hb.games?`<div class="stepbox"><h3>高端玩家排位最常被禁</h3>${minis(hb.list,hb.games)}</div>`:'')+D.drafts[0].seq.map((q,i)=>{const s=S.step(i),k=++n[q.side+q.type];return `<div class="stepbox"><h3>第 ${i+1} 手　<span class="${q.side[0]}">${q.side==='blue'?'藍方':'紅方'}第 ${k} ${q.type==='ban'?'禁':'選'}</span></h3>${minis(s.list,s.n)}</div>`}).join('');}
const SRC={world:'世界賽',league:'各國聯賽',high:'高端玩家'};
function games(){const kinds=Object.keys(SRC).filter(k=>S.count(k));if(!kinds.includes(st.src))st.src='';
 const L=S.games.filter(g=>(!st.src||g.kind===st.src)&&(!st.gq||g.t.blue.includes(st.gq)||g.t.red.includes(st.gq)||g.bans.includes(st.gq))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 const p=(h,t)=>h?`<div class="p ${t} ${h===st.gq?'on':''}">${img(h)}${esc(H[h].zh)}</div>`:'<div class="p dim">沒拍到先後</div>';
 const line=(g,s)=>g.seq?g.seq.filter(x=>x.side===s&&x.type==='pick').map(x=>p(x.hero,'pick')).join('')+g.seq.filter(x=>x.side===s&&x.type==='ban').map(x=>p(x.hero,'ban')).join(''):g.t[s].map(h=>p(h,'pick')).join('')+g.side[s].map(h=>p(h,'ban')).join('');
 const head=g=>g.kind==='high'?`${esc(g.player)}的排位`:`${esc(g.names.blue)} 對 ${esc(g.names.red)}　第 ${g.game} 局`, who2=g=>!g.winner?'看不出輸贏':g.kind==='high'?(g.winner==='blue'?'藍方贏':'紅方贏'):`${esc(g.names[g.winner])} 贏`;
 return `<div class="chips">${['',...kinds].map(k=>`<button type="button" data-src="${k}" aria-pressed="${st.src===k}">${k?SRC[k]:'全部'}</button>`).join('')}${st.gq?`<button type="button" data-allgames>只看${esc(H[st.gq].zh)}，按這裡看全部</button>`:''}</div><p class="note">${L.length} 場，新的在前。世界賽和高端玩家照選角先後排；各國聯賽沒有先後，照凱撒、打野、中路、魔龍、輔助排。灰色是被禁。</p>`+L.slice(0,st.more).map(g=>`<article class="game"><strong>${head(g)}</strong> <span class="src">${g.kind==='league'?esc(g.league):SRC[g.kind]}</span> <span class="dim">${+g.date.slice(5,7)}/${+g.date.slice(8)}　${who2(g)}</span> ${g.vid?`<a href="https://www.youtube.com/watch?v=${g.vid}&t=${Math.floor(g.sec||0)}s" target="_blank" rel="noopener">${g.kind==='high'?'看影片':'看轉播'}</a>`:''}${['blue','red'].map(s=>`<div class="line ${s}"><b>${s==='blue'?'藍':'紅'}${g.winner===s?' 勝':''}</b>${line(g,s)}</div>`).join('')}</article>`).join('')+(L.length>st.more?`<button type="button" class="more" data-more>再看 40 場（還有 ${L.length-st.more} 場）</button>`:'');}
const VIEW={rate,see,step,games};
function draw(top){try{sessionStorage.setItem('bp-stats',JSON.stringify(st))}catch(e){}document.getElementById('pro').checked=st.pro;document.getElementById('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>`<button type="button" data-tab="${k}" aria-pressed="${st.tab===k}">${n}</button>`).join('');V.innerHTML=VIEW[st.tab]();if(top)scrollTo(0,0);}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){if(d.tab==='see')st.hero='';if(d.tab==='games')st.gq='';st.more=40;st.tab=d.tab;draw(1);}
 else if(d.sort){st.dir=st.sort===d.sort?-st.dir:-1;st.sort=d.sort;draw();}
 else if('lane' in d){st.lane=d.lane;draw();}
 else if(d.hero){st.tab='see';st.hero=d.hero;draw(1);}
 else if('back' in d){st.hero='';draw(1);}
 else if('src' in d){st.src=d.src;st.more=40;draw(1);}
 else if('more' in d){st.more+=40;draw();}
 else if(d.games){st.more=40;st.src='';st.gq=d.games;st.tab='games';draw(1);}
 else if('allgames' in d){st.gq='';draw(1);}});
document.getElementById('pro').addEventListener('change',e=>{st.pro=e.target.checked;load();draw();});
document.addEventListener('input',e=>{if(e.target.id!=='sq')return;if(e.isComposing)return;upd(e.target);});
document.addEventListener('compositionend',e=>{if(e.target.id==='sq')upd(e.target);});
function upd(t){st.q=t.value.trim();draw();const n=document.getElementById('sq');n.focus();n.setSelectionRange(n.value.length,n.value.length);}
draw();
})();
