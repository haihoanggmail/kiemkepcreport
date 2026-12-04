const SHEET_LOG = 'log';
const TZ = 'Asia/Ho_Chi_Minh';
const HEADERS = ['Time', 'IP', 'Country', 'City', 'VisitorId', 'SessionId', 'Action', 'Detail', 'UserAgent', 'Lang', 'Screen'];
function output_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID missing');
  const ss = SpreadsheetApp.openById(id);
  let sh = ss.getSheetByName(SHEET_LOG);
  if (!sh) sh = ss.insertSheet(SHEET_LOG);
  if (!sh.getLastRow()) { sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]); sh.setFrozenRows(1); }
  else if (JSON.stringify(sh.getRange(1,1,1,HEADERS.length).getValues()[0]) !== JSON.stringify(HEADERS)) throw new Error('Header mismatch');
  return sh;
}
function initLog() { const lock = LockService.getScriptLock(); lock.waitLock(10000); try { getSheet_(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
function doGet() { return output_({ok:true,service:'hachihi-inventory-log'}); }
function safe_(value, max) { const s = String(value == null ? '' : value).replace(/[\x00-\x1f\x7f]/g,'').slice(0,max); return /^[\s]*[=+\-@]/.test(s) ? "'"+s : s; }
function doPost(e) {
  let lock;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 40000) return output_({ok:false,error:'Invalid body'});
    const body = JSON.parse(raw), secret = PropertiesService.getScriptProperties().getProperty('SECRET_TOKEN');
    if (!secret || secret.length < 24 || body.token !== secret) return output_({ok:false,error:'Unauthorized'});
    const allowed = ['PAGE_VIEW','TAB_VIEW','IMPORT_START','IMPORT_PREVIEW','IMPORT_CONFIRM','IMPORT_CANCEL','IMPORT_ERROR','EXPORT','EXPORT_ERROR','RESTORE','CLEAR_DATA','CATALOG_IMPORT','CATALOG_RESET','INVOICE_UPDATE','FEEDBACK_CLICK','TEST'];
    if (!Array.isArray(body.events) || !body.events.length || body.events.length>20 || body.events.some(x=>!x || !/^[a-zA-Z0-9_-]{8,80}$/.test(x.id||'') || !allowed.includes(x.action))) return output_({ok:false,error:'Invalid events'});
    lock = LockService.getScriptLock(); if (!lock.tryLock(8000)) return output_({ok:false,error:'Busy'});
    const sh = getSheet_(), cache = CacheService.getScriptCache(), rows = [], keys = {};
    for (const x of body.events) {
      const k = 'evt:'+x.id; if (keys[k] || cache.get(k)) continue;
      rows.push([Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd HH:mm:ss'),safe_(x.ip,64),safe_(x.country,2),safe_(x.city,120),safe_(x.visitorId,80),safe_(x.sessionId,80),safe_(x.action,40),safe_(x.detail,500),safe_(x.userAgent,512),safe_(x.lang,35),safe_(x.screen,25)]); keys[k]='1';
    }
    if (rows.length) { const range=sh.getRange(sh.getLastRow()+1,1,rows.length,HEADERS.length); range.setNumberFormat('@'); range.setValues(rows); SpreadsheetApp.flush(); cache.putAll(keys,21600); }
    return output_({ok:true,accepted:body.events.length,written:rows.length});
  } catch(err) { console.error('Inventory log write failed'); return output_({ok:false,error:'Write failed'}); }
  finally { if(lock && lock.hasLock()) lock.releaseLock(); }
}
