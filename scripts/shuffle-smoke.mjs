import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(10000)
  const stations = JSON.parse(await readFile(new URL('../src/catalogue-stations.json',import.meta.url),'utf8'))
  const vaultRandom = (stations.findIndex(station=>station.id==='the-vault-radio')+.5)/stations.length
  await page.addInitScript(value=>{
    Math.random=()=>sessionStorage.getItem('test-vault-startup')?value:0
    Object.defineProperty(navigator,'getAutoplayPolicy',{value:()=> 'disallowed'})
    const now=Date.now.bind(Date)
    window.broadcastAdvance=0
    Date.now=()=>now()+window.broadcastAdvance
  },vaultRandom)
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType:'text/javascript',
    body:`window.YT={Player:class {
      constructor(host,{events}) {
        setTimeout(()=>events.onReady(),0)
        window.finishTrack=()=>events.onStateChange({data:0})
        window.failTrack=code=>events.onError({data:code})
      }
      loadVideoById(track) {this.position=track.startSeconds;window.loadedTracks ??= [];window.loadedTracks.push(track)}
      pauseVideo() {}
      setVolume() {}
      mute() {}
      unMute() {}
      getCurrentTime() {return this.position??0}
      getDuration() {return 200}
      destroy() {}
      seekTo(seconds) {this.position=seconds}
    }};window.onYouTubeIframeAPIReady();`
  }))
  await page.goto(process.env.VICE_TEST_URL || 'http://localhost:3000/', {waitUntil:'domcontentloaded'})
  const button = name => page.getByRole('button',{name,exact:true})
  const title = page.locator('.song strong')
  const waitForTitle = expected => page.waitForFunction(
    value => document.querySelector('.song strong')?.textContent === value, expected
  )
  const nextTrack = async action => {
    const before = await title.textContent()
    await action()
    await page.waitForFunction(value => document.querySelector('.song strong')?.textContent !== value, before)
    return title.textContent()
  }

  const source = page.getByRole('link',{name:'Open this track in YouTube'})
  await source.waitFor()
  await button('Listen live').click()
  const onAir=page.getByText('On air',{exact:true})
  await onAir.waitFor()
  await page.locator('.station').filter({hasText:'Kaleidoscope FM'}).click()
  await page.waitForFunction(()=>document.querySelector('.song span')?.textContent==='Kaleidoscope FM')
  assert.equal(await button('Pause').count(),0)
  await page.locator('body').press('Space')
  assert.equal(await onAir.isVisible(),true)
  for(const name of ['Shuffle','Previous track','Next track','Repeat'])
    assert.equal(await button(name).count(),0)
  const progress=page.getByRole('slider',{name:'Track progress'})
  assert.equal(await progress.isDisabled(),true)

  const broadcastTrack=await title.textContent()
  await nextTrack(()=>button('Tune Cocoteo FM').click())
  await page.evaluate(()=>{window.broadcastAdvance+=45000})
  await button('Tune Kaleidoscope FM').click()
  await waitForTitle(broadcastTrack)
  const resumedAt=await page.evaluate(()=>window.loadedTracks.at(-1).startSeconds)
  assert.ok(resumedAt>=45&&resumedAt<60)
  await nextTrack(()=>button('Tune Cocoteo FM').click())
  await page.evaluate(()=>{window.broadcastAdvance+=165000})
  await button('Tune Kaleidoscope FM').click()
  await page.waitForFunction(()=>document.querySelector('.song span')?.textContent==='Kaleidoscope FM')
  assert.notEqual(await title.textContent(),broadcastTrack)
  assert.ok(await page.evaluate(()=>window.loadedTracks.at(-1).startSeconds)>0)
  await button('Mute').click()
  await nextTrack(()=>page.evaluate(()=>window.finishTrack()))
  assert.equal(await onAir.isVisible(),true)
  await button('Unmute').click()
  assert.equal(await onAir.isVisible(),true)
  console.log('Live Radio advances while tuned elsewhere or muted, without pause or queue controls.')

  await button('Music Player').click()
  assert.equal(await button('Shuffle').getAttribute('aria-pressed'),'true')
  assert.equal(await progress.isEnabled(),true)
  await progress.fill('0')
  const first = await title.textContent()
  const second = await nextTrack(()=>button('Next track').click())
  const third = await nextTrack(()=>page.evaluate(()=>window.finishTrack()))
  assert.equal(new Set([first,second,third]).size,3)
  await button('Previous track').click()
  await waitForTitle(second)
  await button('Previous track').click()
  await waitForTitle(first)
  await button('Next track').click()
  await waitForTitle(second)
  await button('Next track').click()
  await waitForTitle(third)
  console.log('Shuffle history works across manual skips and automatic playback.')

  const lastLoad = await page.evaluate(()=>({
    count:window.loadedTracks.length,
    id:window.loadedTracks.at(-1).videoId
  }))
  await button('Repeat').click()
  assert.equal(await button('Repeat').getAttribute('aria-pressed'),'true')
  await page.evaluate(()=>window.finishTrack())
  await page.waitForFunction(({count,id})=>{
    const loads=window.loadedTracks
    return loads.length>count&&loads.at(-1).videoId===id&&loads.at(-1).startSeconds===0
  },lastLoad)
  await waitForTitle(third)
  const fourth = await nextTrack(()=>button('Next track').click())
  assert.equal(new Set([first,second,third,fourth]).size,4)
  await button('Repeat').click()
  await nextTrack(()=>page.evaluate(()=>window.finishTrack()))
  console.log('Repeat restarts the current station track and preserves manual and automatic queue navigation.')
  await page.evaluate(async()=>{
    sessionStorage.setItem('test-vault-startup','yes')
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open('vice-drive-fm')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const transaction=db.transaction('state','readwrite')
        transaction.objectStore('state').put({live:false},'preferences')
        transaction.oncomplete=()=>{db.close();resolve()}
        transaction.onerror=()=>reject(transaction.error)
      }
    })
  })
  await page.reload({waitUntil:'domcontentloaded'})
  await page.getByRole('button',{name:'Music Player',exact:true,pressed:true}).waitFor()
  await source.waitFor()
  assert.equal(await page.locator('.song span').textContent(),'The Vault Radio')
  const loadedVideo = ()=>page.evaluate(()=>window.loadedTracks.at(-1).videoId)
  const videoId = href=>new URL(href).searchParams.get('v')
  const originalTitle=await title.textContent()
  const originalSource=await source.getAttribute('href')
  const nextTitle=await nextTrack(()=>button('Next track').click())
  const nextSource=await source.getAttribute('href')
  assert.notEqual(nextSource,originalSource)
  assert.equal(await loadedVideo(),videoId(nextSource))
  await button('Previous track').click()
  await waitForTitle(originalTitle)
  assert.equal(await source.getAttribute('href'),originalSource)
  assert.equal(await loadedVideo(),videoId(originalSource))
  await button('Next track').click()
  await waitForTitle(nextTitle)
  assert.equal(await source.getAttribute('href'),nextSource)
  assert.equal(await loadedVideo(),videoId(nextSource))
  console.log('The Vault Radio keeps distinct recording sources in Music Player mode after reload.')

  const video = page.getByRole('button',{name:/^Video/})
  await video.click()
  assert.equal(await video.getAttribute('aria-expanded'),'true')
  await button('Repeat').click()
  await nextTrack(()=>page.evaluate(()=>window.failTrack(150)))
  assert.notEqual(await loadedVideo(),videoId(nextSource))
  assert.equal(await video.getAttribute('aria-expanded'),'false')
  await nextTrack(()=>button('Next track').click())
  assert.notEqual(await loadedVideo(),videoId(nextSource))
  console.log('YouTube error 150 closes the video and advances past the rejected recording.')

  await page.setViewportSize({width:390,height:844})
  await button('Live Radio').click()
  assert.equal(await button('Next track').count(),0)
  assert.equal(await page.getByText(/Coming Soon/i).count(),0)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  assert.equal(await button('Music Player').isVisible(),true)
  console.log('The mobile layout keeps both listening modes accessible without preview cards.')
} finally {
  await browser.close()
}
