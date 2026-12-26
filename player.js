(async () => {
  if (window.aiSubtitlesStop) window.aiSubtitlesStop();
  const api = window.ApiClient;
  if (!api) throw Error('Jellyfin ApiClient unavailable');
  const video = document.querySelector('video');
  if (!video) throw Error('Start playback first');
  const source = [...video.textTracks].find(t => t.mode === 'showing' && t.cues?.length);
  if (!source) throw Error('Select a loaded native text subtitle track first');
  const cues = Array.from(source.cues, (c,id) => ({id,start:c.startTime,end:c.endTime,text:c.getCueAsHTML ? c.getCueAsHTML().textContent : c.text}));
  const target = prompt('Target language (blank uses server default)', '') ?? '';
  const bilingual = confirm('Show original text below translation?');
  const track = video.addTextTrack('subtitles','AI translation');
  source.mode='hidden'; track.mode='showing';
  const rendered = new Map(), translated = new Set();
  const controller = new AbortController(); let busy=false, stopped=false, retryAt=0;
  function render(c,text) {
    const old=rendered.get(c.id); if(old) track.removeCue(old);
    const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const cue=new VTTCue(c.start,c.end,escape(text)); track.addCue(cue); rendered.set(c.id,cue);
  }
  for(const c of cues) if(c.end>c.start) render(c,c.text);
  async function tick(){
    if(stopped || busy || Date.now()<retryAt) return;
    if(!video.isConnected || video.ended){stop();return;}
    const now=video.currentTime;
    const pending=cues.filter(c=>c.end>=now && c.start<=now+300 && c.end>c.start && !translated.has(c.id)).slice(0,30);
    if(!pending.length)return;
    busy=true;
    try {
      const context=cues.slice(Math.max(0,pending[0].id-15),pending[0].id).map(c=>c.text).join('\n').slice(-8000);
      const res=await fetch(api.getUrl('AiSubtitles/translate'),{method:'POST',headers:{'Content-Type':'application/json','X-Emby-Token':api.accessToken()},body:JSON.stringify({cues:pending.map(({id,text})=>({id,text})),context,language:target}),signal:controller.signal});
      if(!res.ok)throw Error('Translation HTTP '+res.status);
      const data=await res.json(); if(stopped)return;
      for(const item of data){const c=pending.find(c=>c.id===item.id);if(c){render(c,item.text+(bilingual?'\n'+c.text:''));translated.add(c.id);}}
    }catch(e){if(!stopped){console.warn('AI subtitles:',e);retryAt=Date.now()+10000;}}finally{busy=false;}
  }
  const timer=setInterval(tick,2000);
  function stop(){stopped=true;controller.abort();clearInterval(timer);track.mode='disabled';source.mode='showing';delete window.aiSubtitlesStop;}
  window.aiSubtitlesStop=stop; tick();
})();
