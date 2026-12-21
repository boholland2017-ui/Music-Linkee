(function(root){'use strict';
const C=typeof module==='object'&&module.exports?require('./core.js'):root.LinkeeCore;
const LETTERS=[['J','#ec4ba3'],['U','#b7e244'],['K','#ff754e'],['K','#48c9f2'],['E','#ffe35d'],['E','#a3df8a']];
const validLetter=x=>Number.isInteger(x)&&x>=0&&x<6;
function nextLetter(cards){const counts=Array(6).fill(0);cards.forEach(c=>{if(validLetter(c.letter))counts[c.letter]++});return counts.indexOf(Math.min(...counts));}
function cardsWithLetters(raw){const parsed=C.parseDeck(raw),out=parsed.map((c,i)=>({...c,letter:validLetter(raw[i].letter)?raw[i].letter:null}));for(const c of out)if(c.letter===null)c.letter=nextLetter(out);return out;}
function deck(name,cards=[],extra={}){return {id:C.uid(),name:C.clean(name,100)||'Untitled deck',kind:'private',cards:cardsWithLetters(cards),...extra};}
function migrate(raw,starter){const old=raw||{cards:starter};let cards=old.cards||starter;if(raw&&old.deckVersion!==2)cards=C.mergeDeck(C.parseDeck(cards),C.parseDeck(starter).filter(c=>c.source==='expansion')).cards;
 const defaults=cards.filter(c=>c.source!=='custom'&&!['revision','rejected'].includes(c.status)),drafts=cards.filter(c=>['revision','rejected'].includes(c.status)),custom=cards.filter(c=>c.source==='custom'&&!['revision','rejected'].includes(c.status));
 const decks=[deck('Default deck',defaults,{id:'default',kind:'default'})];if(custom.length)decks.push(deck('My personal deck',custom));if(drafts.length)decks.push(deck('Draft archive',drafts,{kind:'archive'}));
 let session=null;if(old.session?.ids){const lookup=new Map(decks.flatMap(d=>d.cards.map(c=>[c.id,{...C.copy(c),deckId:d.id}])));const queue=old.session.ids.map(id=>lookup.get(id)).filter(Boolean);const index=queue.findIndex(c=>c.id===old.session.ids[old.session.index]);if(index>=0)session={teams:[],current:queue[index],remaining:queue.slice(index+1),history:queue.slice(0,index).map(c=>({card:c})),seen:queue.slice(0,index+1).map(c=>c.letter),award:null,undo:[],winner:null,total:queue.length};}
 return {version:21,decks,settings:{hideClues:false,hideAnswer:false,hideHint:false,...old.settings},session};}
function validateState(raw){if(!raw||!Array.isArray(raw.decks))throw Error('Invalid backup.');const ids=new Set();const decks=raw.decks.map(d=>{if(!d.id||ids.has(d.id))throw Error('Duplicate or missing deck ID.');ids.add(d.id);return {...d,name:C.clean(d.name,100)||'Untitled deck',cards:cardsWithLetters(d.cards)};});return {...raw,version:21,decks,settings:{hideClues:false,hideAnswer:false,hideHint:false,...raw.settings}};}
function fingerprint(c){return c.songs.map(C.songKey).sort().join('~');}
function choose(pool,teams=[],seen=[],rng=Math.random){if(!pool.length)return -1;const counts=Array(6).fill(0);seen.forEach(l=>counts[l]++);const last=seen.slice(-6);const weights=pool.map(c=>{const l=c.letter;let w=1+0.65*(Math.max(...counts)-counts[l]);if(!last.includes(l))w+=1.8;for(const t of teams){if(!t.letters[l]){const n=t.letters.filter(Boolean).length;w+=n===5?5:n===4?1.5:.25;}}return w;}); // choose a letter, not a card, so large decks do not skew letter probabilities
 const byLetter=Array(6).fill(0);pool.forEach((c,i)=>byLetter[c.letter]=weights[i]);const urgent=new Set(teams.filter(t=>t.letters.filter(Boolean).length===5).flatMap(t=>t.letters.map((on,i)=>!on?i:-1).filter(i=>i>=0)));const overdue=[...urgent].filter(l=>byLetter[l]>0&&!seen.slice(-4).includes(l)&&seen.length>=4);if(overdue.length)for(let l=0;l<6;l++)if(!overdue.includes(l))byLetter[l]=0;let r=rng()*byLetter.reduce((a,b)=>a+b,0),l=0;for(;l<5;l++){r-=byLetter[l];if(r<0)break;}const candidates=pool.map((c,i)=>c.letter===l?i:-1).filter(i=>i>=0);return candidates[Math.floor(rng()*candidates.length)]??0;}
function draw(s,rng){const i=choose(s.remaining,s.teams,s.seen,rng);if(i<0){s.current=null;return false;}s.current=s.remaining.splice(i,1)[0];s.seen.push(s.current.letter);s.award=null;s.selected=null;s.pendingAdvance=false;s.undo=[];return true;}
function start(decks,names,unplayed=false,rng){const seen=new Set(),remaining=[];for(const d of decks)for(const c of d.cards){const k=fingerprint(c);if((unplayed&&c.played)||seen.has(k))continue;seen.add(k);remaining.push({...C.copy(c),deckId:c.deckId||d.id});}const s={teams:names.map(name=>({name,letters:Array(6).fill(false),spares:[]})),remaining,current:null,history:[],seen:[],award:null,undo:[],winner:null,total:remaining.length};draw(s,rng);return s;}
function checkpoint(s){s.undo.push({teams:C.copy(s.teams),award:s.award,winner:s.winner});}
function award(s,i){if(!s.current||s.award!==null||s.winner!==null||!s.teams[i])return false;checkpoint(s);const t=s.teams[i],l=s.current.letter;if(t.letters[l])t.spares.push(l);else t.letters[l]=true;s.award=i;if(t.letters.every(Boolean))s.winner=i;return true;}
function trade(s,i,l){const t=s.teams[i];if(!t||!validLetter(l)||t.letters[l]||t.spares.length<3||s.winner!==null)return false;checkpoint(s);t.spares.splice(0,3);t.letters[l]=true;if(t.letters.every(Boolean))s.winner=i;return true;}
function undo(s){const a=s.undo.pop();if(!a)return false;Object.assign(s,a);return true;}
function advance(s,rng){if(!s.current||s.winner!==null)return false;s.history.push({card:s.current,award:s.award});return draw(s,rng);}

function upgrade22(raw,starter,legacy){
 const fresh=cardsWithLetters(starter), keep=new Set(fresh.map(c=>c.id));
 if(raw?.version===22)return {...validateState(raw),version:22};
 const old=raw?.decks?validateState(raw):raw?migrate(raw,legacy):null;
 if(!old)return {version:22,decks:[deck('Default deck',fresh,{id:'default',kind:'default'}),deck('Legacy archive',legacy.filter(c=>!keep.has(c.id)),{id:'legacy-v20',kind:'archive'})],settings:{hideClues:false,hideAnswer:false,hideHint:false},session:null};
 const previous=old.decks.find(d=>d.id==='default'), byId=new Map((previous?.cards||[]).map(c=>[c.id,c]));
 const archived=(previous?.cards||[]).filter(c=>!keep.has(c.id));
 const next=fresh.map(c=>byId.has(c.id)?{...byId.get(c.id),letter:c.letter}:c);
 // Do not resurrect selected starter cards that were removed or moved by the user.
 const oldIds=new Set(legacy.map(c=>c.id));
 const retained=next.filter(c=>!oldIds.has(c.id)||byId.has(c.id));
 const rest=old.decks.filter(d=>d.id!=='default');
 const archive=archived.length?deck('Legacy archive',archived,{kind:'archive'}):null;
 if(archive)rest.push(archive);
 const result={...old,version:22,decks:[{...(previous||{}),id:'default',name:previous?.name||'Default deck',kind:'default',cards:retained},...rest]};
 if(result.session){const session=result.session;for(const c of [session.current,...(session.remaining||[]),...(session.history||[]).map(h=>h.card)])if(c?.deckId==='default'&&archived.some(x=>x.id===c.id))c.deckId=archive.id;}
 return result;
}
function favouriteDeck(decks,isFav=(d,c)=>c.favourite){return {id:'favourites',name:'Favourites',kind:'smart',cards:decks.flatMap(d=>d.cards.filter(c=>isFav(d,c)).map(c=>({...c,deckId:d.id})))};}
function selectWinner(s,i){if(!s?.current||s.award!==null||s.winner!==null||!s.teams[i]||s.pendingAdvance)return false;s.selected=s.selected===i?null:i;return true;}
function commitSelection(s){if(!s?.current||s.pendingAdvance)return false;const i=s.selected;s.selected=null;if(i==null||!award(s,i))return false;s.pendingAdvance=true;return true;}

const api={upgrade22,favouriteDeck,selectWinner,commitSelection,LETTERS,validLetter,nextLetter,cardsWithLetters,deck,migrate,validateState,fingerprint,choose,draw,start,award,trade,undo,advance};if(typeof module==='object'&&module.exports)module.exports=api;else root.LinkeeGame=api;
})(typeof window!=='undefined'?window:globalThis);
