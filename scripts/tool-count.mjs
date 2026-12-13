#!/usr/bin/env node
/**
 * One number, one place. The hub title, its meta description, the hero and the
 * limits page all read the tool count from projects.json through this module,
 * so adding a tool cannot leave "15" behind in a heading.
 */
import { readFileSync } from 'node:fs'

const projects = JSON.parse(
  readFileSync(new URL('../src/data/projects.json', import.meta.url), 'utf8'),
)

export const toolCount = projects.length

const ones = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
]
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

/** A small English word for a count, enough for a shelf of tools. */
export function numberWord(value) {
  const count = Math.max(0, Math.round(value))
  if (count < 20) return ones[count]
  if (count < 100) return `${tens[Math.floor(count / 10)]}${count % 10 ? `-${ones[count % 10]}` : ''}`
  return String(count)
}

export const toolCountWord = numberWord(toolCount)
export const toolCountWordCapitalized = `${toolCountWord[0].toUpperCase()}${toolCountWord.slice(1)}`
