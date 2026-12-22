// Sets the covers listed in youtube/covers.json on the SonarPerp channel's videos.
// Runs every 15 minutes in the channel's own Google account; no keys are stored anywhere.
const BASE = 'https://raw.githubusercontent.com/smarteacher610/sonarperp-medya/refs/heads/claude/project-thread-flbpbr/youtube/';

// Run once by hand: asks for the permission, starts the timer, sets the waiting covers.
function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('setCovers').timeBased().everyMinutes(15).create();
  setCovers();
}

function setCovers() {
  const list = JSON.parse(UrlFetchApp.fetch(BASE + 'covers.json').getContentText()).covers;
  const done = PropertiesService.getScriptProperties();
  if (Date.now() < Number(done.getProperty('pauseUntil'))) return;
  let failed = 0;
  list.forEach(({ video, file }) => {
    if (!/^[\w-]{11}$/.test(video) || !/^[\w-]+\.(jpg|png)$/.test(file)) throw new Error('Bad entry: ' + video + ' ' + file);
    if (done.getProperty(video) === file) return;
    try {
      const image = UrlFetchApp.fetch(BASE + 'covers/' + file).getBlob().setContentType(file.endsWith('png') ? 'image/png' : 'image/jpeg');
      YouTube.Thumbnails.set(video, image);
      done.setProperty(video, file);
      console.log('Cover set: ' + video + ' ' + file);
    } catch (e) {
      failed++;
      console.error('Not set, will retry: ' + video + ' ' + file + ': ' + e.message);
      // YouTube limits covers per day; asking again every 15 minutes may only prolong it.
      if (/too many thumbnails/i.test(e.message)) done.setProperty('pauseUntil', Date.now() + 3 * 3600 * 1000);
    }
  });
  console.log(list.length + ' covers checked, ' + failed + ' failed');
}
