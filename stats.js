(function(){
const D=window.DATA,S=window.Stats,H=Object.fromEntries(D.heroes.map(h=>[h.id,h])),V=document.getElementById('view');
const LZ={slayer:'凱撒路',jungle:'打野',mid:'中路',dragon:'魔龍路',support:'輔助'},pc=x=>x==null?'－':Math.round(x*100)+'%';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lane=h=>Object.entries(H[h].lanes||{}).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0];
const img=h=>{const at=window.FACES&&FACES[h];return at?`<i class="sp im" style="background-position:${at[0]}% ${at[1]}%"></i>`:`<img src="${H[h].img}" alt="" loading="lazy">`};
const who=h=>`<button type="button" class="who" data-hero="${h}">${img(h)}<span>${esc(H[h].zh)}<br><small>${LZ[lane(h)]||''}</small></span></button>`;
const T=S.table(),st={tab:'rate',sort:'presence',dir:-1,lane:'',hero:'',q:'',gq:''};
try{Object.assign(st,JSON.parse(sessionStorage.getItem('bp-stats')||'{}'))}catch(e){}
if(!H[st.hero])st.hero='';if(!H[st.gq])st.gq='';
const TABS={rate:'出場率表',see:'看到什麼選什麼',step:'每一手最常選',games:'每場選角過程'};
const COL=[['presence','出場率',r=>pc(r.presence)],['pick','上場',r=>r.pick],['ban','被禁',r=>r.ban],['winRate','勝率',r=>r.winRate==null?'－':`${pc(r.winRate)}${r.pick<5?' <span class="few">場數少</span>':''}`],['win','勝敗',r=>r.pick?`${r.win} 勝 ${r.pick-r.win} 敗`:'－'],['blue','藍方選',r=>r.blue],['red','紅方選',r=>r.red]];
const chips=()=>`<div class="chips">${['',...Object.keys(LZ)].map(l=>`<button type="button" data-lane="${l}" aria-pressed="${st.lane===l}">${l?LZ[l]:'全部'}</button>`).join('')}</div>`;
const inLane=h=>!st.lane||(H[h].lanes||{})[st.lane]>0;
function rate(){const v=r=>r[st.sort]==null?-1:r[st.sort];const L=T.filter(r=>inLane(r.hero)).sort((a,b)=>st.dir*(v(a)-v(b))||b.presence-a.presence);
 return chips()+`<p class="note">${S.N} 場。出場率＝上場加被禁的場數。點標題可以排序，點角色看細節。</p><div class="scroll rate"><table><thead><tr><th>角色</th>${COL.map(([k,n])=>`<th${st.sort===k?` aria-sort="${st.dir<0?'descending':'ascending'}"`:''}><button type="button" data-sort="${k}">${n}${st.sort===k?(st.dir<0?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead><tbody>${L.map(r=>`<tr><td>${who(r.hero)}</td>${COL.map(c=>`<td>${c[2](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
const small=(L,h,w)=>L.length?`<table><thead><tr><th>角色</th><th>${h}</th><th>${w}</th></tr></thead><tbody>${L.slice(0,10).map(r=>`<tr><td>${who(r.hero)}</td><td>${r.n} 次${r.rate!=null?` <span class="dim">${pc(r.rate)}</span>`:''}${r.more?' <span class="up">比平常多</span>':''}</td><td>${r.win} 勝 ${r.n-r.win} 敗</td></tr>`).join('')}</tbody></table>`:'<p class="note">沒有資料</p>';
const LN2=LZ;function cnt(h,mine){const L=(D.matchups||[]).filter(m=>m.type==='counter'&&m[mine?'good':'bad']===h).sort((a,b)=>(b.confidence==='高')-(a.confidence==='高')||b.date.localeCompare(a.date));
 return L.length?`<ul class="cnt">${L.slice(0,12).map(m=>{const o=m[mine?'bad':'good'];return `<li>${who(o)}<span>${m.lane?`<b>${LN2[m.lane]}</b>　`:''}${esc(m.why_zh)}<br><a href="${esc(m.source_url)}" target="_blank" rel="noopener">${esc(m.source_type)}・${esc(m.date)}</a></span></li>`}).join('')}</ul>`:'<p class="note">沒有找到可信的來源</p>';}
function see(){ if(!st.hero){const L=T.filter(r=>r.pick&&inLane(r.hero)&&(!st.q||H[r.hero].zh.includes(st.q)||(H[r.hero].aliases||[]).some(a=>a.includes(st.q)))).sort((a,b)=>b.pick-a.pick);
  return `<p class="note">對面選了誰？點一隻，看職業隊接著選什麼。</p><input class="search" id="sq" type="search" placeholder="打名字找角色" aria-label="打名字找角色" value="${esc(st.q)}">`+chips()+`<div class="pick-hero">${L.map(r=>`<button type="button" data-hero="${r.hero}">${img(r.hero)}${esc(H[r.hero].zh)}</button>`).join('')||'<p class="note">找不到這隻</p>'}</div>`;}
 const h=st.hero,r=T.find(x=>x.hero===h)||{pick:0,ban:0,win:0,presence:0},x=S.hero(h),z=esc(H[h].zh);
 return `<div class="hero-head">${img(h)}<div><h2>${z}</h2><p class="dim">上場 ${r.pick} 次、${r.win} 勝 ${r.pick-r.win} 敗，被禁 ${r.ban} 場</p></div></div><div class="chips"><button type="button" data-back>換一隻</button><button type="button" data-games="${h}">看${z}的每一場</button></div>
 <div class="cols"><div><h3>對面看到${z}，下一手選什麼</h3><p class="note">${x.seen} 次有拍到下一手${x.last?`，另外 ${x.last} 次是最後一手才選`:''}。勝敗是接招那隊的。</p>${small(x.next,'選的次數','接招那隊')}</div>
 <div><h3>常跟${z}同隊</h3><p class="note">勝敗是這兩隻一起上場時的。</p>${small(x.mate,'同隊次數','一起時')}</div>
 <div><h3>${z}對上誰</h3><p class="note">勝敗是${z}這邊的。整隊的輸贏，不代表單挑強弱。</p>${small(x.vs,'對上次數',z+'這邊')}</div>
 <div><h3>誰克制${z}</h3><p class="note">職業選手和高端玩家的說法，不是比賽統計。</p>${cnt(h,false)}</div>
 <div><h3>${z}克制誰</h3><p class="note">職業選手和高端玩家的說法，不是比賽統計。</p>${cnt(h,true)}</div></div>`;}
function step(){let n={bluepick:0,redpick:0,blueban:0,redban:0};return `<p class="note">依照比賽順序，每一手職業隊最常做的選擇。</p>`+D.drafts[0].seq.map((q,i)=>{const s=S.step(i),k=++n[q.side+q.type];return `<div class="stepbox"><h3>第 ${i+1} 手　<span class="${q.side[0]}">${q.side==='blue'?'藍方':'紅方'}第 ${k} ${q.type==='ban'?'禁':'選'}</span></h3><div class="row">${s.list.slice(0,6).map(r=>`<button type="button" class="mini" data-hero="${r.hero}">${img(r.hero)}<span>${esc(H[r.hero].zh)}<br><span class="dim">${r.n} 次 ${pc(r.n/s.n)}</span></span></button>`).join('')}</div></div>`}).join('');}
function games(){const L=D.drafts.filter(d=>!st.gq||d.seq.some(x=>x.hero===st.gq)||['blue','red'].some(s=>Object.values(d.lanes[s]).includes(st.gq))).sort((a,b)=>new Date(b.date)-new Date(a.date)||b.id.localeCompare(a.id));
 const p=x=>x.hero?`<div class="p ${x.type} ${x.hero===st.gq?'on':''}">${img(x.hero)}${esc(H[x.hero].zh)}</div>`:'<div class="p dim">沒拍到先後</div>';
 return `<div class="chips">${st.gq?`<button type="button" data-allgames>只看${esc(H[st.gq].zh)}，按這裡看全部</button>`:''}</div><p class="note">${L.length} 場。上排照選角先後，灰色是被禁。</p>`+L.map(d=>`<article class="game"><strong>${d.teams.blue} 對 ${d.teams.red}　第 ${d.game} 局</strong> <span class="dim">${(t=>`${t.getMonth()+1}/${t.getDate()}`)(new Date(d.date))}　${d.teams[d.winner]} 贏</span> ${d.vid?`<a href="https://www.youtube.com/watch?v=${d.vid}&t=${d.t}s" target="_blank" rel="noopener">看轉播</a>`:''}${['blue','red'].map(s=>`<div class="line ${s}"><b>${s==='blue'?'藍':'紅'}${d.winner===s?' 勝':''}</b>${d.seq.filter(x=>x.side===s&&x.type==='pick').map(p).join('')}${d.seq.filter(x=>x.side===s&&x.type==='ban').map(p).join('')}</div>`).join('')}</article>`).join('');}
const VIEW={rate,see,step,games};
function draw(top){try{sessionStorage.setItem('bp-stats',JSON.stringify(st))}catch(e){}document.getElementById('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>`<button type="button" data-tab="${k}" aria-pressed="${st.tab===k}">${n}</button>`).join('');V.innerHTML=VIEW[st.tab]();if(top)scrollTo(0,0);}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){if(d.tab==='see')st.hero='';if(d.tab==='games')st.gq='';st.tab=d.tab;draw(1);}
 else if(d.sort){st.dir=st.sort===d.sort?-st.dir:-1;st.sort=d.sort;draw();}
 else if('lane' in d){st.lane=d.lane;draw();}
 else if(d.hero){st.tab='see';st.hero=d.hero;draw(1);}
 else if('back' in d){st.hero='';draw(1);}
 else if(d.games){st.gq=d.games;st.tab='games';draw(1);}
 else if('allgames' in d){st.gq='';draw(1);}});
document.addEventListener('input',e=>{if(e.target.id!=='sq')return;if(e.isComposing)return;upd(e.target);});
document.addEventListener('compositionend',e=>{if(e.target.id==='sq')upd(e.target);});
function upd(t){st.q=t.value.trim();draw();const n=document.getElementById('sq');n.focus();n.setSelectionRange(n.value.length,n.value.length);}
draw();
})();
