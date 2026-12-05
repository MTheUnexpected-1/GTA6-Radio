import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
page.setDefaultTimeout(12000)
const url=process.env.VICE_TEST_URL||'http://localhost:3000/'
const sample=await readFile('public/media/vice.mp3')
const catalogue=JSON.parse(await readFile('public/streaming-catalogue.json','utf8'))
const cocoteo=catalogue.filter(track=>track.stations.includes('cocoteo-fm'))
const [firstTrack,nextTrack]=cocoteo.filter(track=>track.youtube||track.preview).map(track=>track.title)
async function mockAudio(page){
  await page.addInitScript(()=>{Math.random=()=>0})
  await page.route('https://audio-ssl.itunes.apple.com/**',route=>route.fulfill({status:200,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'},body:sample}))
  await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({contentType:'text/javascript',body:`
    window.YT={Player:class {
      constructor(host,{events}) {setTimeout(()=>events.onReady(),0)}
      loadVideoById({startSeconds}) {this.position=startSeconds;this.started=performance.now()}
      pauseVideo() {this.position=this.getCurrentTime();this.started=undefined}
      setVolume() {}
      mute() {}
      unMute() {}
      getCurrentTime() {return (this.position||0)+(this.started?(performance.now()-this.started)/1000:0)}
      getDuration() {return 200}
      seekTo(seconds) {this.position=seconds;this.started=performance.now()}
      destroy() {}
    }}
    window.onYouTubeIframeAPIReady()
  `}))
}
await mockAudio(page)
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const button=(name)=>page.getByRole('button',{name,exact:true})
try{
  await page.goto(url)
  await page.locator('.song a').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'test-results/desktop.png'})
  if(await button('Play').count())await button('Play').click()
  await button('Pause').waitFor()
  assert.equal(await page.locator('.visualizer, iframe').count(),0)
  await button('Auto Rotate').click()
  await button('Downtown Vice City').click()
  await page.waitForTimeout(1100)
  assert.equal(await button('Pause').count(),1)
  assert.equal(await button('Downtown Vice City').getAttribute('aria-pressed'),'true')
  await page.locator('.station').filter({hasText:'Cocoteo FM'}).click()
  await page.waitForFunction(title=>document.querySelector('.song strong')?.textContent===title,firstTrack)
  await page.waitForFunction(()=>Number(document.querySelector('[aria-label="Track progress"]').value)>0)
  await button('Next track').click()
  await page.waitForFunction(title=>document.querySelector('.song strong')?.textContent===title,nextTrack)
  await button('Playlists').click()
  await button(`Cocoteo FM ${cocoteo.length} tracks`).click()
  await page.getByRole('heading',{name:'Cocoteo FM playlist'}).waitFor()
  await button(`Play ${firstTrack}`).waitFor()
  assert.equal(await button('Play Hot Together').count(),0)
  assert.equal(await page.locator('iframe').count(),0)
  console.log('Playback, station-specific next track and generated playlist passed')
  await button('Local library').click()
  const csv=Buffer.from('title,artist,album,station,genre,year\nLocal Test,Test Artist,Drive Tests,Cocoteo FM,Electronic,2026\n')
  await page.getByLabel('Import catalogue').setInputFiles({name:'test.csv',mimeType:'text/csv',buffer:csv})
  await page.getByText('Local Test',{exact:true}).waitFor()
  await page.getByLabel('Import music').setInputFiles({name:'Test Artist - Local Test.mp3',mimeType:'audio/mpeg',buffer:sample})
  await button('Play Local Test').waitFor()
  await button('Play Local Test').click()
  await page.waitForFunction(()=>document.querySelector('.song strong')?.textContent==='Local Test')
  assert.equal(await page.getByText('Local Test',{exact:true}).count(),2)
  await button('Favourite current track').click()
  await button('Mute').click()
  await button('Playlists').click()
  await page.getByLabel('Playlist name').fill('Night shift')
  await button('Create playlist').click()
  await button('Night shift · 0 tracks').waitFor()
  await button('Tracks').click()
  await button('Local library').click()
  await page.getByLabel('Add Local Test to playlist').selectOption({label:'Night shift'})
  await button('Playlists').click()
  await button('Night shift · 1 tracks').click()
  await page.locator('h3').getByText('Night shift',{exact:true}).waitFor()
  console.log('Audio, catalogue, favourites and playlist checks passed')
  assert.equal(await button('Asset manager').count(),0)
  await button('Radio').click()
  await button('Ocean Drive').click()
  await page.locator('.cinema video.visible[src$="/ocean.mp4"]').waitFor()
  assert.equal(await button('Pause').count(),1)
  console.log('Bundled video and uninterrupted audio passed')
  await page.reload()
  await button('Unmute').waitFor()
  await button('Tracks').click()
  await button('Local library').click()
  await button('Favourites').click()
  await button('Play Local Test').waitFor()
  await button('Settings').click()
  await page.getByLabel('Display mode',{exact:true}).selectOption('immersive')
  await page.getByLabel('Theme',{exact:true}).selectOption('cyan')
  await button('Close panel').click()
  await button('Show controls').click()
  await button('Settings').click()
  await page.getByLabel('Scene video quality',{exact:true}).selectOption('low')
  await page.locator('.cinema video.visible[src$="-low.mp4"]').waitFor()
  await page.getByLabel('Reduce motion',{exact:true}).check()
  assert.equal(await page.locator('.cinema video').count(),0)
  await page.getByLabel('Reduce motion',{exact:true}).uncheck()
  assert.equal(await page.locator('html').getAttribute('data-theme'),'cyan')
  await page.reload()
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='cyan')
  console.log('Persisted preferences, favourites and video passed')
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  mobile.setDefaultTimeout(12000)
  await mockAudio(mobile)
  await mobile.goto(url)
  await mobile.locator('.song a').waitFor()
  await mobile.evaluate(()=>document.fonts.ready)
  await mobile.screenshot({path:'test-results/mobile.png'})
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390)
  const mobilePlay=mobile.getByRole('button',{name:'Play',exact:true})
  if(await mobilePlay.count())await mobilePlay.tap()
  await mobile.getByRole('button',{name:'Pause',exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Desktop and mobile smoke checks passed.')
} catch (error) {
  console.error('Player state:',await page.locator('.song').innerText({timeout:1500}).catch(()=>''),await page.getByRole('status').allTextContents(),errors)
  await page.screenshot({path:'test-results/failure.png',timeout:4000}).catch(()=>{})
  throw error
} finally {
  await browser.close()
}
