/* HACHIHI IT Inventory: parse, identify, merge and persist without uploading. */
(function(g){'use strict';
const str=v=>String(v??'').trim();
const norm=v=>str(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const valid=v=>!!str(v)&&! /^(n\/?a|unknown|none|null|default string|to be filled by o\.e\.m\.?|system serial number|chua gan|chua ro|chung|khong co|0+|f+|[-]+)$/i.test(norm(v))&&!/^(0{8}-0{4}-0{4}-0{4}-0{12}|f{8}-f{4}-f{4}-f{4}-f{12})$/i.test(str(v));
const key=v=>valid(v)?str(v).toUpperCase():'';
const sensitive=k=>/key win|product key|active key|oem key|license key|^sid$|uninstall string|chuoi go cai dat/i.test(norm(k));
const safeText=v=>str(v).replace(/\b[A-Z0-9]{5}(?:-[A-Z0-9]{5}){4}\b/gi,'[Đã ẩn key]');
const id=()=>g.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const empty=()=>({version:1,computers:[],installations:[],files:[],history:[],catalog:null});
function rows(w,s){return XLSX.utils.sheet_to_json(w.Sheets[s],{header:1,defval:'',raw:false,blankrows:false});}
function header(r,p){return r.findIndex(p);}
function fileTime(name,rs){const m=rs.flat().map(str).find(x=>/thoi gian xuat/i.test(norm(x)));const a=m?.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/);if(a)return `${a[3]}-${a[2]}-${a[1]}T${a[4]}:${a[5]}:${a[6]}+07:00`;const b=name.match(/(20\d{2})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/);return b?`${b[1]}-${b[2]}-${b[3]}T${b[4]}:${b[5]}:${b[6]}+07:00`:'';}
function parse(buffer,catalog,name=''){
 const wb=XLSX.read(new Uint8Array(buffer),{type:'array',codepage:65001});
 const sheets=wb.SheetNames.map(s=>({name:s,rows:rows(wb,s)}));
 const hw=sheets.find(s=>header(s.rows,r=>norm(r[0]).includes('thong so ky thuat')&&norm(r[1]).includes('chi tiet he thong'))>=0);
 if(!hw){
  const tabular=sheets.some(s=>s.rows.some(r=>r.some(v=>/^(ten may tinh|hostname|computer name|so serial|serial)/.test(norm(v)))));
  if(!tabular)throw Error('Không nhận diện được cấu trúc kiểm kê.');
  const result=g.SAM_DATA_LOADER.parseLegacyWorkbook(buffer,catalog,name);
  if(!result.computers.length)throw Error('Không tìm thấy máy tính hợp lệ trong file.');
  result.computers=result.computers.map(c=>({...c,softwareCollected:result.installations.some(i=>key(i.computerHostname)===key(c.hostname)),peripherals:[],sourceFile:name}));
  return result;
 }
 const start=header(hw.rows,r=>norm(r[0]).includes('thong so ky thuat')&&norm(r[1]).includes('chi tiet he thong'));
 const details=Object.create(null);for(const r of hw.rows.slice(start+1)){const k=str(r[0]);if(k&&str(r[1])&&!sensitive(k))details[k]=safeText(r[1]);}
 const get=(...names)=>{const found=Object.keys(details).find(k=>names.some(n=>norm(k)===norm(n)));return found?details[found]:'';};
 const host=get('Computer Name','Hostname','Tên máy tính');if(!valid(host))throw Error('Thiếu Computer Name trong bảng cấu hình.');
 const comp={hostname:host,uuid:get('UUID'),serial:get('Serial Number (BIOS)'),user:get('User đang đăng nhập'),department:'',model:get('Hãng sản xuất - Model'),manufacturer:get('Hãng sản xuất - Model').split(' - ')[0],cpu:get('CPU'),ram:get('RAM Tổng dung lượng'),disk:get('Ổ cứng (Disk Drives)'),vga:get('Card Đồ họa (GPU)'),os:get('Windows Edition & Build'),windowsStatus:get('Trạng thái Bản quyền Win'),windowsLicense:get('Loại Giấy Phép (License Type)'),ip:get('Địa chỉ IP'),mac:get('Địa chỉ MAC'),details,peripherals:[],softwareCollected:false,peripheralsCollected:false,sourceFile:name,collectedAt:fileTime(name,hw.rows)};
 const installs=[];for(const s of sheets){if(s===hw)continue;
  let n=header(s.rows,r=>norm(r[0]).startsWith('ten phan mem')&&r.some(x=>norm(x).includes('phien ban')));
  if(n>=0){comp.softwareCollected=true;for(const r of s.rows.slice(n+1)){if(!str(r[0]))continue;const vendor=str(r[2]);installs.push({computerHostname:host,computerSerial:comp.serial,computerModel:comp.model,userName:comp.user,department:comp.department,rawSoftwareName:str(r[0]),displayName:str(r[0]),version:str(r[1]),vendor,installDate:str(r[3]),size:str(r[4]),architecture:str(r[5]),scope:str(r[6]),installLocation:str(r[7]),invoiceStatus:'MISSING_INVOICE',invoiceNumber:'',sourceFile:name});}continue;}
  n=header(s.rows,r=>norm(r[0]).startsWith('ten thiet bi')&&norm(r[1]).includes('loai thiet bi'));
  if(n>=0){comp.peripheralsCollected=true;comp.peripherals=s.rows.slice(n+1).filter(r=>str(r[0])).map(r=>({name:str(r[0]),type:str(r[1]),status:str(r[2]),lastSeen:str(r[3]),connection:str(r[4])}));}
 }
 return {computers:[comp],installations:installs,detectedCatalogRules:null,sheet3Rules:null};
}
function compatible(a,b){return !['uuid','serial'].some(k=>key(a[k])&&key(b[k])&&key(a[k])!==key(b[k]));}
function findComputer(list,c){for(const k of ['uuid','serial','hostname']){const value=key(c[k]);if(!value)continue;const matches=list.filter(x=>key(x[k])===value&&compatible(x,c));if(matches.length===1)return matches[0];if(matches.length>1)throw Error('Định danh máy không duy nhất: '+c.hostname);}return null;}
const installKey=i=>JSON.stringify([i.rawSoftwareName,i.version,i.vendor,i.architecture,i.scope,i.installLocation].map(norm));
function merge(state,parsed,file){const next=JSON.parse(JSON.stringify(state));const mapped=[];for(const c0 of parsed.computers){const c={...c0,collectedAt:c0.collectedAt||file.collectedAt||file.importedAt};let target=findComputer(next.computers,c);const old=target?{...target}:null;if(!target){target={assetId:id()};next.computers.push(target);}const fresh=!old||Date.parse(c.collectedAt)>=Date.parse(old.collectedAt||0);for(const [k,v] of Object.entries(c)){if(['assetId','details','peripherals','softwareCollected','peripheralsCollected'].includes(k))continue;if(valid(v)&&(fresh||!valid(target[k])))target[k]=v;}target.details=fresh?{...old?.details,...c.details}:{...c.details,...old?.details};target.sourceFiles=[...new Set([...(old?.sourceFiles||[]),file.name])];target.softwareCollected=!!(old?.softwareCollected||c.softwareCollected);target.peripheralsCollected=!!(old?.peripheralsCollected||c.peripheralsCollected);if(c.peripheralsCollected&&(!old?.peripheralsAt||Date.parse(c.collectedAt)>=Date.parse(old.peripheralsAt))){target.peripherals=c.peripherals;target.peripheralsAt=c.collectedAt;}else target.peripherals=old?.peripherals||[];
 const incoming=parsed.installations.filter(i=>key(i.computerHostname)===key(c.hostname)&&(!key(i.computerSerial)||!key(c.serial)||key(i.computerSerial)===key(c.serial)));
 if(c.softwareCollected&&(!old?.softwareAt||Date.parse(c.collectedAt)>=Date.parse(old.softwareAt))){const prior=new Map(next.installations.filter(i=>i.assetId===target.assetId).map(i=>[installKey(i),i]));next.installations=next.installations.filter(i=>i.assetId!==target.assetId);const seen=new Set();for(const i of incoming){const k=installKey(i);if(seen.has(k))continue;seen.add(k);const p=prior.get(k);next.installations.push({...i,assetId:target.assetId,id:p?.id||id(),invoiceStatus:p?.invoiceStatus||i.invoiceStatus,invoiceNumber:p?.invoiceNumber||i.invoiceNumber});}target.softwareAt=c.collectedAt;}
 for(const i of next.installations.filter(i=>i.assetId===target.assetId)){i.computerHostname=target.hostname;i.computerSerial=target.serial;i.computerModel=target.model;i.userName=target.user;i.department=target.department;}
 mapped.push(target.assetId);
 }
 next.files.push({...file,computersCount:parsed.computers.length,installationsCount:parsed.installations.length,assetIds:mapped});next.history.push({file:file.name,importedAt:file.importedAt,assetIds:mapped});return next;}
async function digest(buffer){if(!g.crypto?.subtle)throw Error('Cần mở webapp bằng HTTPS hoặc localhost để chống trùng file.');const result=await g.crypto.subtle.digest('SHA-256',buffer);return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');}
async function readFiles(state,files,catalog){let next=state;const results=[];for(const f of files){try{if(!/\.(csv|xls|xlsx)$/i.test(f.name))throw Error('Chỉ hỗ trợ CSV, XLS và XLSX.');if(f.size>50*1024*1024)throw Error('File vượt 50 MB.');const b=await f.arrayBuffer();const hash=await digest(b);if(next.files.some(x=>x.hash===hash)){results.push({name:f.name,status:'duplicate',message:'Đã nạp trước đó'});continue;}const p=parse(b,catalog,f.name);const file={name:f.name,size:f.size,hash,importedAt:new Date().toISOString(),collectedAt:f.lastModified?new Date(f.lastModified).toISOString():''};next=merge(next,p,file);if(p.sheet3Rules?.length&&!next.catalog)next.catalog=p.sheet3Rules;results.push({name:f.name,status:'ok',message:`${p.computers.length} máy · ${p.installations.length} bản ghi phần mềm`});}catch(e){results.push({name:f.name,status:'error',message:e.message});} }return {state:next,results};}
const open=()=>new Promise((resolve,reject)=>{const req=indexedDB.open('hachihi-it-inventory',1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
async function transaction(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('data',mode);const req=fn(t.objectStore('data'));t.oncomplete=()=>resolve(req.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Giao dịch bị hủy'));});}finally{db.close();}}
const load=async()=>await transaction('readonly',s=>s.get('current'))||empty();const save=s=>transaction('readwrite',o=>o.put(s,'current'));
g.HACHIHI_INVENTORY={parse,merge,readFiles,empty,load,save,norm,key,installKey};
})(typeof window==='undefined'?globalThis:window);
