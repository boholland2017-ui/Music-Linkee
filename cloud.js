(function(root){'use strict';
const config=root.LINKEE_CLOUD||{}, KEY='music-linkee-cloud-auth-v1';
let auth=null;try{auth=JSON.parse(localStorage.getItem(KEY)||'null');if(auth?.project!==config.url)auth=null;}catch{}
function publicKey(){if(!config.key||config.key.startsWith('sb_secret_'))return false;if(config.key.startsWith('sb_publishable_'))return true;try{return JSON.parse(atob(config.key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}}
const configured=()=>/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url||'')&&publicKey();
function save(a){auth=a?{...a,project:config.url}:null;try{if(auth)localStorage.setItem(KEY,JSON.stringify(auth));else localStorage.removeItem(KEY);}catch{}}
async function request(path,body,token){if(!configured())throw Error('Cloud is not configured. See the setup guide.');const res=await fetch(config.url.replace(/\/$/,'')+path,{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});let data;try{data=await res.json();}catch{data={};}if(!res.ok)throw Error(data.msg||data.message||data.error_description||data.error||'Cloud request failed ('+res.status+').');return data;}
function storeSession(data){if(!data.access_token||!data.user?.id)throw Error('Confirm your email, then sign in.');save({...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)});return auth.user;}
async function signIn(email,password){return storeSession(await request('/auth/v1/token?grant_type=password',{email,password}));}
function signupPath(){const loc=root.location;if(!loc||!/^https?:$/.test(loc.protocol))return '/auth/v1/signup';const path=loc.pathname.replace(/\/index\.html$/,'/');return '/auth/v1/signup?redirect_to='+encodeURIComponent(loc.origin+path);}
async function signUp(email,password){const d=await request(signupPath(),{email,password});if(d.access_token)return storeSession(d);return null;}
let refreshing=null;async function token(){if(!auth)throw Error('Sign in first.');if(auth.expires_at>Date.now()/1000+60)return auth.access_token;if(!refreshing)refreshing=request('/auth/v1/token?grant_type=refresh_token',{refresh_token:auth.refresh_token}).then(d=>{storeSession(d);return auth.access_token;}).finally(()=>refreshing=null);return refreshing;}
async function rpc(name,args={}){return request('/rest/v1/rpc/'+name,args,await token());}
async function signOut(){try{if(auth&&navigator.onLine)await request('/auth/v1/logout',{},await token());}finally{save(null);}}
root.LinkeeCloud={configured,user:()=>auth?.user||null,signIn,signUp,signOut,rpc};
})(window);
