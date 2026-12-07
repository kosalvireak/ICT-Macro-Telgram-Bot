const NY_TZ = 'America/New_York';
const LOCAL_TZ = 'Asia/Bangkok';   // GMT+7, no DST
const LEAD_MINUTES = 0;            // set to 2 for a 2-minute heads-up
const GRACE_MINUTES = 3;           // tolerate a delayed trigger run

// Start/end in New York time. Edit to match your own ICT notes.
const MACROS = [
  { name: 'London 1',  start: '02:33', end: '03:00' },
  { name: 'London 2',  start: '04:03', end: '04:30' },
  { name: 'NY AM 1',   start: '08:50', end: '09:10' },
  { name: 'NY AM 2',   start: '09:50', end: '10:10' },
  { name: 'NY AM 3',   start: '10:50', end: '11:10' },
  { name: 'NY Lunch',  start: '11:50', end: '12:10' },
  { name: 'NY PM 1',   start: '13:10', end: '13:40' },
  { name: 'NY PM 2',   start: '14:50', end: '15:10' },
  { name: 'Last Hour', start: '15:15', end: '15:45' },
];

function props_() {
  return PropertiesService.getScriptProperties();
}

function toMin_(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

// Real Date of today's (New York day) macro start
function startDateFor_(now, nowMin, m) {
  const minuteStart = Math.floor(now.getTime() / 60000) * 60000;
  return new Date(minuteStart + (toMin_(m.start) - nowMin) * 60000);
}

function buildMessage_(now, nowMin, m) {
  const start = startDateFor_(now, nowMin, m);
  const end = new Date(start.getTime() + (toMin_(m.end) - toMin_(m.start)) * 60000);
  const local = d => Utilities.formatDate(d, LOCAL_TZ, 'HH:mm');
  const ny = d => Utilities.formatDate(d, NY_TZ, 'HH:mm');
  const day = Utilities.formatDate(start, LOCAL_TZ, 'EEE');
  const lead = LEAD_MINUTES ? ` (in ${LEAD_MINUTES} min)` : '';
  return `⏰ <b>ICT Macro: ${m.name}</b>${lead}\n` +
         `🕐 ${day} ${local(start)} – ${local(end)} (GMT+7)\n` +
         `🗽 ${ny(start)} – ${ny(end)} New York`;
}

function sendTelegram_(text) {
  const p = props_();
  const url = 'https://api.telegram.org/bot' + p.getProperty('TELEGRAM_TOKEN') + '/sendMessage';
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: p.getProperty('TELEGRAM_CHAT_ID'),
      text: text,
      parse_mode: 'HTML',
    }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    console.error('Telegram error: ' + res.getContentText());
    return false;
  }
  return true;
}

// Runs every minute via trigger
function checkMacros() {
  const now = new Date();
  const dow = Number(Utilities.formatDate(now, NY_TZ, 'u')); // 1=Mon ... 7=Sun
  if (dow >= 6) return; // skip weekends

  const nyDate = Utilities.formatDate(now, NY_TZ, 'yyyy-MM-dd');
  const nowMin = toMin_(Utilities.formatDate(now, NY_TZ, 'HH:mm'));

  for (const m of MACROS) {
    const delta = nowMin - (toMin_(m.start) - LEAD_MINUTES);
    if (delta < 0 || delta >= GRACE_MINUTES) continue;

    const key = nyDate + '|' + m.name;
    if (props_().getProperty('LAST_SENT') === key) return; // already sent

    if (sendTelegram_(buildMessage_(now, nowMin, m))) {
      props_().setProperty('LAST_SENT', key);
    }
    return;
  }
}

// ---- Helpers you run manually ----

function testTelegram() {
  sendTelegram_('✅ ICT macro bot is connected.');
}

// Logs today's (New York day) macros converted to GMT+7
function previewSchedule() {
  const now = new Date();
  const nowMin = toMin_(Utilities.formatDate(now, NY_TZ, 'HH:mm'));
  MACROS.forEach(m => {
    const s = startDateFor_(now, nowMin, m);
    console.log(Utilities.formatDate(s, LOCAL_TZ, 'EEE dd MMM HH:mm') + ' GMT+7  ' + m.name);
  });
}

function installTrigger() {
  removeTrigger();
  ScriptApp.newTrigger('checkMacros').timeBased().everyMinutes(1).create();
}

function removeTrigger() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'checkMacros')
    .forEach(t => ScriptApp.deleteTrigger(t));
}
