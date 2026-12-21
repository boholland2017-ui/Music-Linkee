const test=require('node:test'), assert=require('node:assert/strict');
const C=require('../core.js'), raw=require('../starter-deck.json');
const cards=C.parseDeck(raw);
test('200 cards, 800 song selections, 32 approved, 160 pending, 8 revisions',()=>{
 assert.equal(cards.length,200);assert.equal(cards.flatMap(c=>c.songs).length,800);assert.equal(cards.filter(c=>c.status==='pending').length,160);
 assert.equal(cards.filter(c=>c.status==='approved').length,32);
 assert.equal(cards.filter(c=>c.status==='revision').length,8);
 assert.equal(cards.filter(c=>c.rating==='Excellent').length,8);
 assert.deepEqual(cards.filter(c=>c.status==='revision').map(c=>c.number),[3,6,15,19,24,27,38,40]);
});
test('all starter songs are distinct by title and artist',()=>{assert.deepEqual(cards.flatMap(c=>C.duplicateSongs(cards,c.songs,c.id)),[]);});
test('game queue excludes revisions and played cards',()=>{const d=C.copy(cards);d[0].played=true;assert.equal(C.playQueue(d,{unplayed:true,shuffle:false}).length,31);assert.equal(C.playQueue(d,{unplayed:false,shuffle:false}).length,32);assert(!C.playQueue(d,{unplayed:true}).includes(d[0].id));});
test('filter search, category, difficulty, review and favourites',()=>{assert(C.filterCards(cards,{search:'coldplay'}).length>=3);assert(C.filterCards(cards,{category:'Geography'}).every(c=>c.category==='Geography'));assert.equal(C.filterCards(cards,{status:'review'}).length,168);assert(C.filterCards(cards,{difficulty:'Hard'}).every(c=>c.difficulty==='Hard'));assert.equal(C.filterCards(cards,{favourites:true}).length,0);});
test('shuffle preserves membership and does not mutate original',()=>{const a=[1,2,3,4],b=C.shuffled(a,()=>0);assert.deepEqual(a,[1,2,3,4]);assert.deepEqual([...b].sort(),a);assert.notDeepEqual(b,a);});
test('import validation and merge',()=>{assert.throws(()=>C.parseDeck({cards:[{answer:'Broken'}]}),/four songs/);assert.throws(()=>C.parseDeck({cards:[cards[0],cards[0]]}),/Duplicate/);const newCard={...cards[0],id:'custom-test'};const m=C.mergeDeck(cards,C.parseDeck({cards:[cards[0],newCard]}));assert.equal(m.cards.length,201);assert.equal(m.added,1);assert.equal(m.skipped,1);assert.equal(C.parseDeck(JSON.stringify({cards:m.cards})).length,201);});
test('custom card validation and Spotify links',()=>{const c=C.validateCard({...cards[0],id:'',number:null,source:'custom'});assert(c.id);assert.equal(c.number,null);assert.throws(()=>C.validateCard({...c,songs:c.songs.slice(0,3)}));assert.throws(()=>C.validateCard({...c,songs:c.songs.map(s=>({...s,url:'javascript:alert(1)'}))}));assert.equal(C.spotifyURL('https://open.spotify.com/track/abc123?si=123'),'https://open.spotify.com/track/abc123?si=123');assert.equal(C.spotifyURL('https://open.spotify.com.evil.test/track/abc123'),'');assert(C.songURL(c.songs[0]).startsWith('https://open.spotify.com/search/'));});
test('requested pilot changes are included',()=>{assert.equal(cards[7].songs[0].title,'Charlie Brown');assert.equal(cards[13].songs[2].artist,'Billy Joel');assert.equal(cards[29].songs[0].title,'Back to Black');assert.equal(cards[29].songs[1].title,'Red Red Wine');assert.equal(cards[35].songs[3].title,'Ship to Wreck');});

test('pending cards can be included without admitting revision cards',()=>{const q=C.playQueue(cards,{includePending:true,shuffle:false});assert.equal(q.length,192);assert(!q.includes('pilot-03'));assert(q.includes('expansion-041'));});
