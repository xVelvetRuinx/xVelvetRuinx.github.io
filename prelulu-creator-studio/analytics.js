// Fictional pilot reporting, independent of browser tracking.
const PilotReports = (() => {
  const stages = ['Registering','Awaiting start','Training','Trial','Long-term','Paused','Stage to confirm','Ended'];
  const tracks = ['Founding / trial','New monthly','Migration'];
  const clock = Date.parse('2026-12-08T18:00:00Z');
  const day = 86400000;
  const monthKey = iso => new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit'}).format(new Date(iso));
  const stamp = iso => new Date(iso).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET';
  const stageOf = p => stages.includes(p.stage)?p.stage:({'Approved':'Long-term','Onboarding':'Trial','Invited':'Registering','Applied':'Registering','Inactive':'Ended'}[p.stage]||'Stage to confirm');
  const panels = pairs => '<div class="grid">'+pairs.map(([k,v])=>'<div class="card"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>';
  const table = (heads,rows) => '<div style="overflow:auto"><table style="min-width:100%;text-align:left;border-spacing:14px 8px"><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const sum = (a,k)=>a.reduce((n,x)=>n+Number(x[k]||0),0);
  const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
  let windowDays=7, stage='Current', search='', month='2026-12';
  function mockTraffic(people){
    const visits=[];
    for(const p of people.filter(x=>['one','two'].includes(x.id))){
      const size=p.id==='one'?62:28;
      for(let i=0;i<size;i++){
        const at=clock-(i*15+1)*3600000;
        const visitor=p.id+'-'+(i%5===1?i-1:i);
        visits.push({at,visitor,creator:p.id,source:['Discord','Creator profile','Direct'][i%3],views:1+i%3,click:i%3!==2,signup:i%4===0&&i%3!==2,active:i%8===0&&i%3!==2,repeat:i%16===0&&i%3!==2,paid:i%32===0&&i%3!==2});
      }
    }
    return visits;
  }
  function analytics(host,people,entries){
    const samples=mockTraffic(people), cutoff=windowDays?clock-windowDays*day:-Infinity;
    const cohort=samples.filter(e=>e.at>cutoff);
    const count=(arr,fn)=>arr.filter(fn).length;
    const summary=a=>{
      const clicks=count(a,e=>e.click),reg=count(a,e=>e.signup),active=count(a,e=>e.active);
      const mature=a.filter(e=>e.active&&e.at<=clock-7*day);
      const returned=count(mature,e=>e.repeat);
      return [['Visits',a.length],['Page views',sum(a,'views')],['Unique visitors',new Set(a.map(e=>e.visitor)).size],['Invite clicks',clicks],['Registrations',reg],['First chat or call',active],['Click to signup',pct(reg,clicks)],['Signup to activation',pct(active,reg)],['7-day returns',returned+' / '+mature.length],['7-day return rate',pct(returned,mature.length)],['Paying readers',count(a,e=>e.paid)],['Paid conversion',pct(count(a,e=>e.paid),active)]];
    };
    const traffic=summary(cohort);
    const breakdown=['Discord','Creator profile','Direct'].map(s=>{const v=cohort.filter(e=>e.source===s);return [s,v.length,sum(v,'views'),count(v,e=>e.click),count(v,e=>e.signup),count(v,e=>e.active)];});
    const chars=entries.filter(e=>e.type==='Character');
    const profiles=chars.map(e=>[e.title,e.hearts??'—',e.secondary??'—',e.chatDisplay||'—',e.minutes??'—',e.checked?stamp(e.checked):'Unavailable']);
    const engagement=chars.map(e=>{
      const audience=cohort.filter(v=>v.creator===e.creator&&v.active&&e.id.startsWith('Character-'));
      const mature=audience.filter(v=>v.at<=clock-7*day);
      const repeat=mature.filter(v=>v.repeat);
      return [e.title,new Set(audience.map(v=>v.visitor)).size,audience.length+repeat.length,repeat.length,count(audience,v=>v.paid)];
    });
    const weeks=new Map();for(const v of cohort){const d=new Date(v.at);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const k=d.toISOString().slice(0,10);if(!weeks.has(k))weeks.set(k,[]);weeks.get(k).push(v);}
    host.innerHTML='<h2>Acquisition & traffic</h2><p>Illustrative traffic cohort ending Dec 8, 2026 at 1 p.m. ET. All counters use simulated activity.</p><label>Reporting period<select id="period">'+[[1,'24 hours'],[7,'7 days'],[30,'30 days'],[0,'All time']].map(([n,l])=>'<option value="'+n+'" '+(windowDays===n?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+panels(traffic)+'<h2>Attribution by source</h2>'+table(['Source','Visits','Page views','Invite clicks','Signups','Activated'],breakdown)+'<h2>Weekly acquisition</h2>'+table(['Week of (UTC)','Visits','Unique visitors','Registrations','Activated'],Array.from(weeks).map(([week,v])=>[week,v.length,new Set(v.map(e=>e.visitor)).size,count(v,e=>e.signup),count(v,e=>e.active)]))+'<h2>Reader engagement by character</h2>'+table(['Character','Unique active readers','Chat or call starts','Returning readers','Paying readers'],engagement)+'<p class="muted">Seven-day retention counts activated readers with a full seven-day observation window. A dash means no eligible denominator.</p><h2>Character performance</h2><p>Latest cumulative public-card snapshots. Rounded chat totals retain their displayed precision.</p>'+table(['Character','Hearts','Secondary icon¹','Chats','Talk minutes','Last checked'],profiles)+'<small>¹ Prelulu has not confirmed the secondary icon’s meaning. Missing source values appear as a dash.</small><h2>Platform data needed</h2><p>Follower growth, qualifying chat turns, voice versus video calls, eligible spend, and revenue share per active reader require a platform export or API. Reward payments are recorded separately in Rewards.</p><button class="minor" id="downloadMetrics">Export displayed stats</button>';
    host.querySelector('#period').onchange=e=>{windowDays=Number(e.target.value);analytics(host,people,entries);};
    host.querySelector('#downloadMetrics').onclick=()=>{
      const rows=[['Period (days)',windowDays||'All'],['Traffic cohort ends','2026-12-08 13:00 ET'],...traffic,[],['Source','Visits','Views','Clicks','Signups','Activated'],...breakdown,[],['Character','Active readers','Starts','Returns','Paying readers'],...engagement,[],['Character','Hearts','Secondary icon','Chats','Talk minutes','Checked'],...profiles];
      const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='prelulu-sample-analytics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
  }
  function delivery(host,people,entries,admin){
    const chars=entries.filter(e=>e.type==='Character');
    const period=chars.filter(e=>monthKey(e.submitted||e.updated)===month);
    const live=chars.filter(e=>e.status==='Approved'&&e.live&&monthKey(e.live)===month);
    const signed=new Set(people.filter(p=>p.signed==='Signed'&&p.deliveryMonth===month).map(p=>p.id));
    const check=period.filter(e=>e.track==='New monthly'&&signed.has(e.creator)&&!['Declined'].includes(e.status));
    const pending=period.filter(e=>e.status==='Submitted');
    const next=p=>{
      const own=period.filter(e=>e.creator===p.id),stage=stageOf(p);
      if(stage==='Paused'||stage==='Ended')return 'No active follow-up';
      if(stage==='Registering')return 'Complete registration';
      if(stage==='Awaiting start')return 'Confirm start date';
      if(stage==='Training')return 'Finish onboarding walkthrough';
      if(own.some(e=>e.status==='Changes requested'))return 'Revise submission';
      if(own.some(e=>e.status==='Submitted'))return 'Staff review pending';
      if(signed.has(p.id)&&Number(p.target)>0)return check.filter(e=>e.creator===p.id).length+' of '+p.target+' agreed monthly works';
      return own.length?'No action due':'Offer first-submission help';
    };
    let html='<h2>'+ (admin?'Team & delivery':'My submission progress')+'</h2><p>Reporting month in Eastern time. Source sync unavailable in this preview.</p><label>Reporting month<input id="repMonth" type="month" value="'+esc(month)+'"></label>';
    if(admin)html+=panels([['Current team',people.filter(p=>!['Ended','Registering'].includes(stageOf(p))).length],...stages.map(s=>[s,people.filter(p=>stageOf(p)===s).length]),['Trial awaiting first submission',people.filter(p=>stageOf(p)==='Trial'&&!chars.some(e=>e.creator===p.id)).length],['Long-term without new monthly work',people.filter(p=>stageOf(p)==='Long-term'&&!period.some(e=>e.creator===p.id&&e.track==='New monthly')).length]]);
    html+=panels([['Creators who submitted',new Set(period.map(e=>e.creator)).size],['Submissions',period.length],['In review',pending.length],['Published this month',live.length],...tracks.map(t=>[t,period.filter(e=>(e.track||tracks[0])===t).length]),['Signed monthly check-ins',check.length],['Check-ins approved & live',check.filter(e=>e.status==='Approved'&&e.live).length]]);
    html+='<p class="muted">A check-in counts a new monthly submission under a signed agreement in its delivery month. Staff can record it during review. Settlement requires approval and publication. Founding and migration submissions have separate counts.</p>';
    if(admin)html+='<div class="actions"><label>Filter team<select id="teamStage">'+['Current','All',...stages].map(s=>'<option '+(s===stage?'selected':'')+'>'+s+'</option>').join('')+'</select></label><label>Find creator<input id="findCreator" value="'+esc(search)+'"></label></div>';
    html+='<div id="roster"></div>';
    host.innerHTML=html;
    function roster(){
      const roster=people.filter(p=>!admin||((stage==='All'||(stage==='Current'?!['Ended','Registering'].includes(stageOf(p)):stage===stageOf(p)))&&p.handle.toLowerCase().includes(search.toLowerCase())));
      const rows=roster.map(p=>{const mine=chars.filter(e=>e.creator===p.id);const last=mine.map(e=>e.submitted||e.updated).sort().pop();const chats=mine.filter(e=>e.chatDisplay).map(e=>e.chatDisplay).join(' + ');
        return [p.handle,p.creatorType||'Unconfirmed',stageOf(p),next(p),p.signed||'Unconfirmed',chats||'—',last?stamp(last):'—'];});
      host.querySelector('#roster').innerHTML=table(['Creator','Type','Stage','Next step / progress','Agreement','Chats by work','Last submission'],rows)+(admin?'<h2>Who to follow up with</h2>'+roster.filter(p=>!['No active follow-up','No action due'].includes(next(p))).map(p=>'<p>'+esc(p.handle)+' · '+esc(next(p))+'</p>').join(''):'');
    }
    roster();host.querySelector('#repMonth').onchange=e=>{if(e.target.value){month=e.target.value;delivery(host,people,entries,admin);}};
    if(admin){host.querySelector('#teamStage').onchange=e=>{stage=e.target.value;roster();};host.querySelector('#findCreator').oninput=e=>{search=e.target.value;roster();};}
  }
  function activity(host,people,entries){
    const history=entries.flatMap(e=>(e.history||[{at:e.submitted||e.updated,status:e.status}]).map((h,i)=>({e,h,i}))).sort((a,b)=>b.h.at.localeCompare(a.h.at));
    host.innerHTML='<h2>Activity history</h2><p>Recorded in Eastern time · Prelulu Founding Creator pilot</p>'+history.map(({e,h,i})=>'<article><small>'+esc(stamp(h.at))+' · '+esc(people.find(p=>p.id===e.creator)?.handle||'Pilot')+'</small><h2>'+esc(e.title)+'</h2><p>'+esc(e.type)+' · '+esc(h.status)+'</p><small>Reference '+esc(e.id)+' / '+(i+1)+'</small></article>').join('');
  }
  return {analytics,delivery,activity,stages,tracks};
})();
