const test=require('node:test'), assert=require('node:assert/strict');
const C=require('../core.js'), raw=require('../starter-deck.json');
const cards=C.parseDeck(raw);
test('150 cards, 600 song selections, 24 retained originals, 126 curated',()=>{
 assert.equal(cards.length,150);assert.equal(cards.flatMap(c=>c.songs).length,600);assert.equal(cards.filter(c=>c.source==='curated').length,126);
 const old=require('../legacy-deck.json').cards;const nums=[1,2,4,7,10,12,13,14,16,18,20,21,23,25,29,30,31,32,33,34,35,37,42,47];
 for(const n of nums){const c=cards.find(c=>c.number===n),o=old.find(c=>c.number===n);assert.equal(c.id,o.id);assert.equal(c.answer,o.answer);assert.deepEqual(c.songs,o.songs);}
});
test('no repeated four-song sets; repeated songs permitted',()=>{const G=require('../game.js');assert.equal(new Set(cards.map(G.fingerprint)).size,150);});
test('game queue excludes played cards',()=>{const d=C.copy(cards);d[0].played=true;assert.equal(C.playQueue(d,{unplayed:true,shuffle:false}).length,149);assert.equal(C.playQueue(d,{unplayed:false,shuffle:false}).length,150);});
test('filter search and favourites',()=>{assert(C.filterCards(cards,{search:'coldplay'}).length>=3);assert.equal(C.filterCards(cards,{favourites:true}).length,0);});
test('shuffle preserves membership and does not mutate original',()=>{const a=[1,2,3,4],b=C.shuffled(a,()=>0);assert.deepEqual(a,[1,2,3,4]);assert.deepEqual([...b].sort(),a);assert.notDeepEqual(b,a);});
test('import validation and merge',()=>{assert.throws(()=>C.parseDeck({cards:[{answer:'Broken'}]}),/four songs/);assert.throws(()=>C.parseDeck({cards:[cards[0],cards[0]]}),/Duplicate/);const newCard={...cards[0],id:'custom-test'};const m=C.mergeDeck(cards,C.parseDeck({cards:[cards[0],newCard]}));assert.equal(m.cards.length,151);assert.equal(m.added,1);assert.equal(m.skipped,1);assert.equal(C.parseDeck(JSON.stringify({cards:m.cards})).length,151);});
test('custom card validation and Spotify links',()=>{const c=C.validateCard({...cards[0],id:'',number:null,source:'custom'});assert(c.id);assert.equal(c.number,null);assert.throws(()=>C.validateCard({...c,songs:c.songs.slice(0,3)}));assert.throws(()=>C.validateCard({...c,songs:c.songs.map(s=>({...s,url:'javascript:alert(1)'}))}));assert.equal(C.spotifyURL('https://open.spotify.com/track/abc123?si=123'),'https://open.spotify.com/track/abc123?si=123');assert.equal(C.spotifyURL('https://open.spotify.com.evil.test/track/abc123'),'');assert(C.songURL(c.songs[0]).startsWith('https://open.spotify.com/search/'));});
