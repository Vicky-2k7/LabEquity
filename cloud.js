export function cloudReview(root,app,read,load,summary,title){
 const panel=document.createElement('section')
 panel.style.cssText='padding:18px;margin:20px auto;background:white;color:#16324a;border:1px solid #adbfca;border-radius:14px;max-width:900px;overflow-wrap:anywhere;display:block'
 root.append(panel)
 panel.addEventListener('input',e=>e.stopPropagation())
 function el(tag,text=''){let node=document.createElement(tag);node.textContent=text;panel.append(node);return node}
 function field(label){
  const l=el('label',label),node=document.createElement('textarea')
  l.append(node);node.style.cssText='display:block;width:100%;box-sizing:border-box;min-height:72px;margin:8px 0;color:#142c43;background:white;font:15px system-ui'
  node.setAttribute('aria-label',label);node.spellcheck=false;return node
 }
 const message=el('p');message.setAttribute('role','status')
 let busy=false
 function action(name,fn){
  const btn=el('button',name);btn.type='button';btn.style.cssText='margin:4px;padding:11px;border-radius:9px;background:#10545b;color:white;border:0;cursor:pointer'
  btn.onclick=async()=>{
   if(busy)return
   busy=true;btn.disabled=true;message.textContent='Working…'
   try{message.textContent=await fn()}catch(e){message.textContent=e.user||'Could not complete request. Check the code and connection. Local tools are still available.'}
   finally{busy=false;btn.disabled=false}
  }
 }
 async function call(op,values){
  const r=await fetch('https://editionrelay-vicky2k7.vercel.app/api/workspace',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(26000),headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...values})})
  if(!r.ok)throw {user:r.status===429?'Request limit reached. Retry in a minute.':r.status===404?'Snapshot not found. Check the app and code.':op==='draft'?'AI unavailable. No draft created. The local result is unchanged.':'Cloud save or retrieval failed. Keep your local copy.'}
  return r.json()
 }
 el('h2',title)
 el('p','Review and remove private details first. Only the text below goes to Gemini via Vercel when you choose Generate draft. Check the draft against the original. Nothing is sent to recipients.')
 const preview=field('Evidence to send')
 const answer=field('Editable AI draft')
 let revision=0
 preview.oninput=()=>{answer.value='';revision++}
 action('Prepare evidence',()=>{preview.value=summary().slice(0,900);preview.oninput();return 'Review the text before sending.'})
 action('Generate draft',async()=>{
  const evidence=preview.value.trim()
  if(!evidence||evidence.length>900)return 'Prepare 1–900 characters of evidence first.'
  const current=++revision,source=JSON.stringify(read())
  answer.value=''
  const response=await call('draft',{evidence})
  if(current!==revision||source!==JSON.stringify(read()))return 'Inputs changed. Prepare new evidence.'
  answer.value=response.text
  return 'AI draft ready for review. Verify all details.'
 })
 const status=el('p');status.setAttribute('role','status')
 message.remove();panel.insertBefore(message,status)
 el('h2','Private cloud snapshot')
 el('p','Save the current core inputs only. Your browser encrypts them before upload. Keep the code private. Anyone with it can read or delete this snapshot. Each save creates a separate copy. Losing the code prevents recovery. No automatic sync or expiry.')
 const code=field('Private recovery code')
 const pack=bytes=>{let s='';for(let b of bytes)s+=String.fromCharCode(b);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
 const unpack=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 function handle(){
  let [name,id,token,key,...rest]=code.value.trim().split('.')
  if(name!==app||!id||!token||!key||rest.length||unpack(key).length!==32)throw {user:'Enter the complete recovery code for '+app+'.'}
  return {id,token,key}
 }
 action('Save encrypted copy',async()=>{
  if(code.value.trim())return 'Keep your current code somewhere safe and clear the field before saving another snapshot.'
  const bytes=new TextEncoder().encode(JSON.stringify(read()))
  if(bytes.length>130000)return 'This review is too large for the cloud. Use a local backup.'
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
  const cipher=pack(iv)+pack(new Uint8Array(ct))
  const {id,token}=await call('save',{cipher})
  code.value=[app,id,token,pack(new Uint8Array(await crypto.subtle.exportKey('raw',key)))].join('.')
  code.select()
  return 'Saved. Copy the private code before leaving this page.'
 })
 action('Restore cloud copy',async()=>{
  const {id,token,key}=handle()
  if(!confirm('Replace the current inputs with this snapshot?'))return 'Restore cancelled.'
  const before=JSON.stringify(read())
  const {cipher}=await call('read',{id,token})
  const aes=await crypto.subtle.importKey('raw',unpack(key),'AES-GCM',false,['decrypt'])
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(cipher.slice(0,16))},aes,unpack(cipher.slice(16)))
  if(before!==JSON.stringify(read()))return 'Inputs changed. Restore cancelled.'
  load(JSON.parse(new TextDecoder().decode(raw)))
  preview.value='';preview.oninput()
  return 'Cloud copy restored. Review the recalculated result.'
 })
 action('Delete cloud copy',async()=>{
  const {id,token}=handle()
  if(!confirm('Permanently remove this cloud snapshot? The current form stays on your device.'))return 'Deletion cancelled.'
  await call('remove',{id,token});code.value=''
  return 'Cloud copy deleted.'
 })
 panel.append(message);status.remove()
 return ()=>panel.remove()
}
