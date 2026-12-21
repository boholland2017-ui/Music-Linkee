(function(root){
'use strict';
const DIFFICULTIES=['Easy','Moderate','Hard'];
const STATUSES=['approved','pending','revision','rejected'];
const RATINGS=['','Excellent','Good','Revise','Reject'];
const clean=(v,max=300)=>typeof v==='string'?v.trim().slice(0,max):'';
const copy=v=>JSON.parse(JSON.stringify(v));
function uid(){return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'card-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function spotifyURL(value){
  if(!value)return '';
  try{const u=new URL(value);if(u.protocol==='https:'&&u.hostname==='open.spotify.com'&&/^\/(?:intl-[a-z-]+\/)?track\/[a-zA-Z0-9]+\/?$/.test(u.pathname)&&!u.username&&!u.password)return u.href;}catch{}
  return '';
}
// Provider preference is local; cards retain their original optional Spotify track URL.
const MUSIC_PROVIDERS=Object.freeze({spotify:'Spotify',apple:'Apple Music',amazon:'Amazon Music',youtube:'YouTube Music',deezer:'Deezer'});
function musicProvider(value){return typeof value==='string'&&Object.prototype.hasOwnProperty.call(MUSIC_PROVIDERS,value)?value:'spotify';}
function songURL(s,provider='spotify'){
  const q=encodeURIComponent(s.title+' '+s.artist);
  switch(musicProvider(provider)){
    case 'apple':return 'https://music.apple.com/gb/search?term='+q;
    case 'amazon':return 'https://music.amazon.co.uk/search/'+q;
    case 'youtube':return 'https://music.youtube.com/search?q='+q;
    case 'deezer':return 'https://www.deezer.com/search/'+q;
    default:return spotifyURL(s.url)||'https://open.spotify.com/search/'+q;
  }
}
function validateCard(c){
  if(!c||typeof c!=='object'||!Array.isArray(c.songs)||c.songs.length!==4)throw Error('Every card must contain exactly four songs.');
  const answer=clean(c.answer),category=clean(c.category,80)||'General knowledge';
  if(!answer)throw Error('A Jukkee answer is required.');
  const songs=c.songs.map((s,i)=>{
    if(!s||typeof s!=='object')throw Error('Song '+(i+1)+' is invalid.');
    const title=clean(s.title),artist=clean(s.artist),clue=clean(s.clue,500),url=spotifyURL(s.url);
    if(!title||!artist||!clue)throw Error('Song '+(i+1)+' needs a title, artist and clue.');
    if(s.url&&!url)throw Error('Song '+(i+1)+' has an invalid Spotify track link. Leave it blank to use search.');
    return {title,artist,clue,url};
  });
  return {id:clean(c.id,100)||uid(),number:Number.isSafeInteger(c.number)&&c.number>0?c.number:null,category,answer,hint:clean(c.hint,600),difficulty:DIFFICULTIES.includes(c.difficulty)?c.difficulty:'Moderate',status:STATUSES.includes(c.status)?c.status:'pending',rating:RATINGS.includes(c.rating)?c.rating:'',notes:clean(c.notes,4000),songs,favourite:c.favourite===true,played:c.played===true,source:clean(c.source,80)||'custom'};
}
function parseDeck(input){
  const raw=typeof input==='string'?JSON.parse(input):input;
  const list=Array.isArray(raw)?raw:raw?.cards;
  if(!Array.isArray(list))throw Error('Choose a Jukkee or Music Linkee JSON deck or backup.');
  if(list.length>10000)throw Error('The file contains too many cards (maximum 10,000).');
  const ids=new Set();return list.map((c,i)=>{try{const v=validateCard(c);if(ids.has(v.id))throw Error('Duplicate card ID.');ids.add(v.id);return v;}catch(e){throw Error('Card '+(i+1)+': '+e.message);}});
}
function mergeDeck(current,incoming){const map=new Map(current.map(c=>[c.id,c]));let added=0,skipped=0;for(const c of incoming){if(map.has(c.id)){skipped++;continue;}map.set(c.id,c);added++;}return {cards:[...map.values()],added,skipped};}
function shuffled(list,rng=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function filterCards(cards,f={}){const q=clean(f.search,1000).toLowerCase();return cards.filter(c=>(!f.status||f.status==='all'||c.status===f.status||(f.status==='review'&&['pending','revision'].includes(c.status)))&&(!f.difficulty||f.difficulty==='all'||c.difficulty===f.difficulty)&&(!f.category||f.category==='all'||c.category===f.category)&&(!f.favourites||c.favourite)&&(!f.unplayed||!c.played)&&(!q||[c.number,c.answer,c.category,c.hint,c.notes,...c.songs.flatMap(s=>[s.title,s.artist,s.clue])].join(' ').toLowerCase().includes(q)));}
function playQueue(cards,f={}){const pool=filterCards(cards,{...f,status:'all'}).filter(c=>c.status==='approved'||(f.includePending&&c.status==='pending')).map(c=>c.id);return f.shuffle===false?pool:shuffled(pool);}
function songKey(s){return (s.title+'|'+s.artist).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9|]/g,'');}
function duplicateSongs(cards,songs,excludeId){const seen=new Map();for(const c of cards){if(c.id===excludeId)continue;for(const s of c.songs){const k=songKey(s);if(!seen.has(k))seen.set(k,[]);seen.get(k).push(c.number?'#'+c.number:c.answer);}}const duplicates=[];const within=new Set();for(const s of songs){const k=songKey(s);if(seen.has(k))duplicates.push(s.title+' — '+s.artist+' already appears in '+seen.get(k).join(', '));if(within.has(k))duplicates.push(s.title+' appears twice on this card.');within.add(k);}return duplicates;}
const api={DIFFICULTIES,STATUSES,RATINGS,clean,copy,uid,spotifyURL,songURL,MUSIC_PROVIDERS,musicProvider,validateCard,parseDeck,mergeDeck,shuffled,filterCards,playQueue,songKey,duplicateSongs};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LinkeeCore=api;
})(typeof window!=='undefined'?window:globalThis);
