/* 數據表的計算（不碰畫面，方便測） */
(function(){
  const D=window.DATA, S={}, N=D.drafts.length; S.N=N;
  const other=s=>s==='blue'?'red':'blue';
  const steps=D.drafts.map(d=>d.seq);
  // 連續、同一邊的選角算同一手（例如紅方 1、2 選）
  const groups=[]; D.drafts[0].seq.forEach((x,i)=>{ if(x.type!=='pick')return; const g=groups[groups.length-1]; if(g&&g.side===x.side&&g.idx[g.idx.length-1]===i-1)g.idx.push(i); else groups.push({side:x.side,idx:[i]}); });
  S.groups=groups; const picksOf=(d,s)=>d.seq.filter(x=>x.type==='pick'&&x.side===s&&x.hero).map(x=>x.hero);
  S.table=()=>{const R={}; const g=h=>R[h]||(R[h]={hero:h,pick:0,ban:0,win:0,blue:0,red:0,avail:0});
    for(const d of D.drafts){ for(const s of ['blue','red']) for(const h of Object.values(d.lanes[s])){const r=g(h);r.pick++;r[s]++;if(d.winner===s)r.win++;} for(const h of new Set(d.seq.filter(x=>x.type==='ban'&&x.hero).map(x=>x.hero)))g(h).ban++; }
    return Object.values(R).map(r=>({...r,pickRate:r.pick/N,banRate:r.ban/N,presence:(r.pick+r.ban)/N,winRate:r.pick?r.win/r.pick:null}));};
  const base=groups.map(g=>{const c={};for(const q of steps)for(const i of g.idx)if(q[i].hero)c[q[i].hero]=(c[q[i].hero]||0)+1;return c;});
  const tally=()=>{const m={};return{add(h,w){const r=m[h]||(m[h]={hero:h,n:0,win:0,exp:0});r.n++;if(w)r.win++;},m,list:()=>Object.values(m).sort((a,b)=>b.n-a.n||b.win-a.win)}};
  S.hero=h=>{ const next=tally(),mate=tally(),vs=tally(); let seen=0,last=0; const order={}; const bans={};
    for(const d of D.drafts){
      const side=['blue','red'].find(s=>Object.values(d.lanes[s]).includes(h));
      if(!side)continue; const w=d.winner===side;
      for(const x of Object.values(d.lanes[side]))if(x!==h)mate.add(x,w);
      for(const x of Object.values(d.lanes[other(side)]))vs.add(x,w);
      const i=d.seq.findIndex(x=>x.type==='pick'&&x.hero===h); if(i<0)continue;
      const gi=groups.findIndex(g=>g.idx.includes(i)); order[gi]=(order[gi]||0)+1;
      let k=gi+1; while(k<groups.length&&groups[k].side===side)k++;
      if(k>=groups.length){last++;continue;}
      if(groups[k].idx.some(j=>!d.seq[j].hero))continue; // 那一手沒拍到
      seen++; for(const j of groups[k].idx)next.add(d.seq[j].hero,d.winner===other(side));
      next.exp=next.exp||{}; for(const x in base[k])next.exp[x]=(next.exp[x]||0)+base[k][x]/N;
    }
    const nl=next.list().map(r=>({...r,rate:r.n/seen,more:r.n>=3&&r.n>=1.4*next.exp[r.hero]}));
    return {seen,last,next:nl,mate:mate.list(),vs:vs.list(),order};};
  S.step=i=>{const c={};let n=0;for(const q of steps){const x=q[i];if(!x.hero)continue;n++;c[x.hero]=(c[x.hero]||0)+1;}return{n,list:Object.entries(c).map(([hero,k])=>({hero,n:k})).sort((a,b)=>b.n-a.n)};};
  window.Stats=S;
})();
