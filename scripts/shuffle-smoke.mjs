import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(10000)
  await page.addInitScript(()=>{Math.random=()=>0})
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType:'text/javascript',
    body:`window.YT={Player:class {
      constructor(host,{events}) {
        setTimeout(()=>events.onReady(),0)
        window.finishTrack=()=>events.onStateChange({data:0})
      }
      loadVideoById(track) {window.loadedTracks ??= [];window.loadedTracks.push(track)}
      pauseVideo() {}
      setVolume() {}
      mute() {}
      unMute() {}
      getCurrentTime() {return 0}
      getDuration() {return 200}
      destroy() {}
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

  assert.equal(await button('Shuffle').getAttribute('aria-pressed'),'true')
  await page.locator('.station').filter({hasText:'Kaleidoscope FM'}).click()
  if(await button('Play').isVisible())await button('Play').click()
  await button('Pause').waitFor()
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
} finally {
  await browser.close()
}
