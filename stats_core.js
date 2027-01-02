/* 數據表的計算（不碰畫面，方便測；選角頁的「照禁用率排」也用這份）。
   三種來源：world＝世界賽（有選角先後）、league＝各國聯賽（只有名單，沒有先後）、high＝高端玩家排位（有先後，禁角沒有先後）。
   角色大改過、數據也整個變了的，改版前的場次那隻不算（DATA.changes 裡留 0 成的）。 */
(function(){
  const D=window.DATA, other=s=>s==='blue'?'red':'blue', LN=['slayer','jungle','mid','dragon','support'], MON='JanFebMarAprMayJunJulAugSepOctNovDec';
  const iso=s=>/^\d{4}-/.test(s)?s.slice(0,10):(m=>`${m[3]}-${String(MON.indexOf(m[1].slice(0,3))/3+1).padStart(2,'0')}-${m[2].padStart(2,'0')}`)(/^(\w+) (\d+), (\d+)/.exec(s));
  const CH=D.changes?D.changes.heroes:{}, gone=(h,date)=>(CH[h]||[]).some(([d,f])=>f===0&&d>date);
  const LG=D.leagues||{games:[],heroes:[],names:[],teams:[]}, nm=a=>a.map(i=>LG.heroes[i]);
  const order=d=>{const p=d.seq.filter(x=>x.type==='pick');return p.length===10?p.map(x=>x.hero||null):null;};
  const ALL=[
    ...D.drafts.map(d=>({kind:'world',id:d.id,date:iso(d.date),winner:d.winner,game:d.game,names:d.teams,lanes:d.lanes,t:{blue:LN.map(l=>d.lanes.blue[l]),red:LN.map(l=>d.lanes.red[l])},bans:d.seq.filter(x=>x.type==='ban'&&x.hero).map(x=>x.hero),order:order(d),seq:d.seq,vid:d.vid,sec:d.t})),
    ...LG.games.map((g,i)=>({kind:'league',id:'L'+i,league:LG.names[g[0]],date:g[1],winner:g[2]?'blue':'red',game:g[8],names:{blue:(LG.teams||[])[(g[7]||[])[0]]||'藍方',red:(LG.teams||[])[(g[7]||[])[1]]||'紅方'},lanes:{blue:Object.fromEntries(LN.map((l,k)=>[l,LG.heroes[g[3][k]]])),red:Object.fromEntries(LN.map((l,k)=>[l,LG.heroes[g[4][k]]]))},t:{blue:nm(g[3]),red:nm(g[4])},side:{blue:nm(g[5]),red:nm(g[6])},bans:[...nm(g[5]),...nm(g[6])]})),
    ...((D.high&&D.high.drafts)||[]).map(d=>{const t={blue:[],red:[]};for(const x of d.seq)if(x.type==='pick'&&x.hero)t[x.side].push(x.hero);return {kind:'high',id:d.id,date:iso(d.date),winner:d.winner||null,game:d.game,player:d.player,t,bans:d.seq.filter(x=>x.type==='ban'&&x.hero).map(x=>x.hero),order:order(d),seq:d.seq,vid:d.vid,sec:d.t};})
  ];
  /* 第幾手是誰：1-2-2-1 再 1-2-1 */
  const GROUPS=[['blue',[0]],['red',[1,2]],['blue',[3,4]],['red',[5]],['red',[6]],['blue',[7,8]],['red',[9]]].map(([side,idx])=>({side,idx}));
  const tally=()=>{const m={};return{add(h,w){const r=m[h]||(m[h]={hero:h,n:0,g:0,win:0});r.n++;if(w!==null){r.g++;if(w)r.win++;}},list:()=>Object.values(m).sort((a,b)=>b.n-a.n||b.win-a.win)}};
  function make(pro){
    const G=ALL.filter(g=>!pro||g.kind!=='high'), S={games:G,N:G.length,count:k=>G.filter(g=>g.kind===k).length}, won=(g,s)=>g.winner?g.winner===s:null;
    S.table=()=>{const R={}, r0=h=>R[h]||(R[h]={hero:h,pick:0,ban:0,win:0,g:0,blue:0,red:0,lanes:{}});
      for(const g of G){for(const s of ['blue','red'])g.t[s].forEach((h,k)=>{const r=r0(h);if(gone(h,g.date))return;r.pick++;r[s]++;const w=won(g,s);if(w!==null){r.g++;if(w)r.win++;}if(g.lanes)r.lanes[LN[k]]=(r.lanes[LN[k]]||0)+1;});
        for(const h of new Set(g.bans)){const r=r0(h);if(!gone(h,g.date))r.ban++;}}
      return Object.values(R).map(r=>{const n=(CH[r.hero]||[]).some(c=>c[1]===0)?G.filter(g=>!gone(r.hero,g.date)).length:G.length;return {...r,of:n,pickRate:r.pick/(n||1),banRate:r.ban/(n||1),presence:(r.pick+r.ban)/(n||1),winRate:r.g?r.win/r.g:null};});};
    /* 平常那一手選到每隻的機率，各來源分開算（世界賽和排位的習慣不同） */
    const base={}; for(const kind of ['world','high']){const L=G.filter(g=>g.kind===kind&&g.order);base[kind]=GROUPS.map(q=>{const c={};for(const g of L)for(const i of q.idx)if(g.order[i])c[g.order[i]]=(c[g.order[i]]||0)+1/L.length;return c;});}
    S.hero=h=>{const next=tally(),mate=tally(),vs=tally(),exp={};let seen=0,last=0;
      for(const g of G){const side=['blue','red'].find(s=>g.t[s].includes(h)); if(!side||gone(h,g.date))continue; const w=won(g,side);
        for(const x of g.t[side])if(x!==h&&!gone(x,g.date))mate.add(x,w);
        for(const x of g.t[other(side)])if(!gone(x,g.date))vs.add(x,w);
        if(!g.order)continue; const i=g.order.indexOf(h); if(i<0)continue;
        let k=GROUPS.findIndex(q=>q.idx.includes(i))+1; while(k<GROUPS.length&&GROUPS[k].side===side)k++;
        if(k>=GROUPS.length){last++;continue;}
        if(GROUPS[k].idx.some(j=>!g.order[j]))continue; // 那一手沒拍到
        seen++; for(const j of GROUPS[k].idx)next.add(g.order[j],won(g,other(side)));
        for(const x in base[g.kind][k])exp[x]=(exp[x]||0)+base[g.kind][k][x];
      }
      return {seen,last,next:next.list().map(r=>({...r,rate:r.n/seen,more:r.n>=3&&r.n>=1.4*exp[r.hero]})),mate:mate.list(),vs:vs.list()};};
    const top=(L)=>{const c={};let n=0;for(const x of L){if(!x)continue;n++;c[x]=(c[x]||0)+1;}return{n,list:Object.entries(c).map(([hero,k])=>({hero,n:k})).sort((a,b)=>b.n-a.n)};};
    /* 世界賽的第 i 手；選角那幾手把高端玩家同一手也算進來 */
    S.step=i=>{const q=D.drafts[0].seq, L=G.filter(g=>g.kind==='world').map(g=>g.seq[i].hero); if(q[i].type==='pick'){const k=q.slice(0,i).filter(x=>x.type==='pick').length;for(const g of G)if(g.kind==='high'&&g.order)L.push(g.order[k]);}return top(L);};
    S.highBans=()=>{const H=G.filter(g=>g.kind==='high');return{games:H.length,list:top(H.flatMap(g=>g.bans)).list};};
    return S;
  }
  const cache={}; window.Stats={of:pro=>cache[+!!pro]||(cache[+!!pro]=make(!!pro)),all:ALL,gone};
})();
