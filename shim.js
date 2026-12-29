/* Alltec Solar OS fora do Claude: camada que imita claude.use() sobre o Supabase */
(function(){
const CFG=window.ALLTEC_CFG;const sb=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true}});window.SB=sb;
window.BLOB='sbfile:';
let sess=null;
const ready=(async()=>{const {data}=await sb.auth.getSession();sess=data.session;if(!sess){showLogin();await new Promise(ok=>{sb.auth.onAuthStateChange((ev,s)=>{if(s&&!sess){sess=s;hideLogin();ok()}})})}sb.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_OUT')location.reload()});return sess})();
function showLogin(){if(!document.body){document.addEventListener('DOMContentLoaded',showLogin,{once:true});return}const d=document.createElement('div');d.id='lg';d.innerHTML=`<div class=lg-box><img src="logo.png" alt="Alltec Agro"><h1>Alltec Solar OS</h1><p class=mut>Entre com o e-mail cadastrado pela Alltec.</p>
<label class=f>E-mail<input id=lg-e type=email autocomplete=username></label><label class=f>Senha<input id=lg-s type=password autocomplete=current-password></label>
<div class=act><button class="b p" id=lg-in>Entrar</button><button class=b id=lg-up>Criar senha (primeiro acesso)</button></div><button class="b s" id=lg-rs style="margin-top:8px">Esqueci a senha</button><p id=lg-m class=note style="display:none"></p></div>`;
 document.body.appendChild(d);const m=t=>{const p=d.querySelector('#lg-m');p.textContent=t;p.style.display='block'};const ev=()=>d.querySelector('#lg-e').value.trim(),sv=()=>d.querySelector('#lg-s').value;
 d.querySelector('#lg-in').onclick=async()=>{const {error}=await sb.auth.signInWithPassword({email:ev(),password:sv()});if(error)m(error.message==='Invalid login credentials'?'E-mail ou senha incorretos.':error.message)};
 d.querySelector('#lg-up').onclick=async()=>{if(sv().length<8)return m('A senha precisa ter pelo menos 8 caracteres.');const {data,error}=await sb.auth.signUp({email:ev(),password:sv(),options:{emailRedirectTo:location.origin}});if(error)return m(error.message);if(!data.session)m('Enviamos um e-mail de confirmação. Abra o link e depois entre aqui.')};
 d.querySelector('#lg-rs').onclick=async()=>{if(!ev())return m('Digite seu e-mail.');const {error}=await sb.auth.resetPasswordForEmail(ev(),{redirectTo:location.origin});m(error?error.message:'Enviamos um link para criar uma nova senha.')};
 d.addEventListener('keydown',e=>{if(e.key==='Enter')d.querySelector('#lg-in').click()})}
function hideLogin(){document.getElementById('lg')?.remove()}
sb.auth.onAuthStateChange(async(ev)=>{if(ev==='PASSWORD_RECOVERY'){const p=prompt('Digite a nova senha (mínimo 8 caracteres):');if(p&&p.length>=8){const {error}=await sb.auth.updateUser({password:p});alert(error?error.message:'Senha alterada.')}}});
/* db: uma tabela por coleção (id, data jsonb), com RLS e realtime */
function snapOf(map){return{docs:[...map.entries()].map(([id,v])=>({id,data:()=>v}))}}
const db={collection(c){return{onSnapshot(cb,err){const map=new Map();let stop=false;
 (async()=>{try{await ready;let from=0;for(;;){const {data,error}=await sb.from(c).select('id,data').range(from,from+999);if(error)throw error;data.forEach(r=>map.set(r.id,r.data||{}));if(data.length<1000)break;from+=1000}if(!stop)cb(snapOf(map))}catch(e){err&&err(e)}
  sb.channel('t-'+c).on('postgres_changes',{event:'*',schema:'public',table:c},p=>{if(p.eventType==='DELETE'){if(p.old&&p.old.id)map.delete(p.old.id)}else map.set(p.new.id,p.new.data||{});if(!stop)cb(snapOf(map))}).subscribe()})();
 return()=>{stop=true}}}},
 doc(path){const i=path.indexOf('/'),c=path.slice(0,i),id=path.slice(i+1);return{
  async set(v,o){if(o&&o.merge)return this.update(v);const {error}=await sb.from(c).upsert({id,data:v});if(error)throw error},
  async update(p){const {error}=await sb.rpc('mesclar',{tabela:c,rid:id,p});if(error)throw error},
  async delete(){const {error}=await sb.from(c).delete().eq('id',id);if(error)throw error}}}};
const user={async id(){await ready;return sess.user.id},async email(){await ready;return sess.user.email},async isOwner(){await ready;const {data}=await sb.rpc('sou_admin');return !!data},async sair(){await sb.auth.signOut()}};
const assets={async upload(f){await ready;const ext=(f.name||'').match(/\.[a-z0-9]{1,5}$/i)?.[0]?.toLowerCase()||'';const id=crypto.randomUUID()+ext;const {error}=await sb.storage.from('arquivos').upload(id,f,{contentType:f.type||undefined});if(error)throw error;return{id,contentType:f.type||''}}};
/* arquivos privados: links "sbfile:" viram endereços assinados (1 h) */
const cache=new Map();
async function assinar(ids){const falta=[...new Set(ids)].filter(id=>{const c=cache.get(id);return !c||c.exp<Date.now()});if(falta.length){const {data}=await sb.storage.from('arquivos').createSignedUrls(falta,3600);(data||[]).forEach(r=>{if(r.signedUrl)cache.set(r.path,{u:r.signedUrl,exp:Date.now()+3300e3})})}}
window.blobSrc=async id=>{await assinar([id]);return cache.get(id)?.u||''};
let fila=false;function trocar(){if(fila)return;fila=true;requestAnimationFrame(async()=>{fila=false;const els=[...document.querySelectorAll('[href^="sbfile:"],[src^="sbfile:"]')];if(!els.length)return;const id=el=>decodeURIComponent((el.getAttribute('href')||el.getAttribute('src')).slice(7));await assinar(els.map(id));els.forEach(el=>{const u=cache.get(id(el))?.u;if(!u)return;if(el.hasAttribute('href'))el.setAttribute('href',u);else el.setAttribute('src',u)})})}
new MutationObserver(trocar).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href','src']});
const downloads={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}};
window.claude={use:async n=>n==='db'?(await ready,db):n==='user'?user:n==='assets'?assets:n==='downloads'?downloads:null};
})();
