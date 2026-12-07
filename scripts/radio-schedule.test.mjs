import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catchUpSeconds, radioBreak } from '../src/radioSchedule.ts'

test('station catch-up preserves the starting position and caps time away', () => {
  assert.equal(catchUpSeconds(71,45),116)
  assert.equal(catchUpSeconds(71,3600),671)
  assert.equal(catchUpSeconds(71,-5),71)
})

test('music continues until ads or clips are eligible', () => {
  assert.equal(radioBreak('flash-fm',12,479,299,1,true,true,0),'song')
  assert.equal(radioBreak('flash-fm',12,479,300,1,true,true,0),'clip')
  assert.equal(radioBreak('flash-fm',12,800,299,1,true,true,0),'ad')
  assert.equal(radioBreak('flash-fm',12,800,300,3,true,true,.55),'clip')
  assert.equal(radioBreak('flash-fm',12,800,300,3,true,true,.9),'song')
})

test('Kaleidoscope uses its shorter curve and day-only ads close on time', () => {
  assert.equal(radioBreak('kaleidoscope-fm',12,267,0,2,true,false,0),'song')
  assert.equal(radioBreak('kaleidoscope-fm',12,268,0,2,true,false,0),'ad')
  assert.equal(radioBreak('honey-fm',20,800,0,3,true,false,0),'song')
  assert.equal(radioBreak('circoloco-records-radio',20,800,0,3,true,false,0),'ad')
  assert.equal(radioBreak('circoloco-records-radio',21,800,0,3,true,false,0),'song')
  assert.equal(radioBreak('the-vault-radio',12,800,500,3,true,true,0),'song')
})
