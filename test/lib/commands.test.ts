import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CommandProcessor } from '../../src/lib/commands.ts'

const answer = (input: string) => new CommandProcessor().processCommand(input).output

/** A line that only this command's answer has. */
const COMMANDS = {
  help: 'Available commands:',
  about: 'Always learning, always building, always creating.',
  experience: 'Professional Experience:',
  skills: 'Technical Skills:',
  education: 'Education:',
  projects: 'Notable Projects:',
  certifications: 'Certifications & Exams:',
  contact: 'Contact Information:',
  whoami: 'Current session: Interactive Resume Terminal',
  ls: 'Available sections:',
  r2d2: '*BEEP BOOP* R2-D2 reporting for duty!',
  darth: 'I find your lack of faith disturbing.',
  moria: '- Gandalf the Grey',
  precious: 'Gollum! Gollum!',
  secrets: 'Hidden ASCII Art Commands:',
}

describe('CommandProcessor', () => {
  it('gives each command its own answer', () => {
    for (const [command, line] of Object.entries(COMMANDS)) {
      const answered = Object.keys(COMMANDS).filter((other) => answer(other).includes(line))
      assert.deepEqual(answered, [command])
    }
    assert.deepEqual(answer('clear'), ['CLEAR_TERMINAL'])
  })

  it('lines up the help text', () => {
    const columns = answer('help').filter((line) => line.startsWith('  ')).map((line) => line.indexOf(' - '))
    assert.equal(new Set(columns).size, 1)
  })

  it('opens every file that ls lists', () => {
    const files = new Set(answer('ls').join(' ').match(/\w+\.txt/g))
    assert.equal(files.size, 7)
    for (const file of files) assert.deepEqual(answer(`cat ${file}`), answer(file.replace('.txt', '')))
  })

  it('answers nothing to an empty line', () => {
    assert.deepEqual(answer(''), [])
    assert.deepEqual(answer('   '), [])
  })

  it('ignores case and outer spaces', () => {
    assert.deepEqual(answer('  HeLP  '), answer('help'))
  })

  it('names a command that it does not know', () => {
    assert.deepEqual(answer('unknown-command'), ['Command not found: unknown-command', "Type 'help' for available commands."])
  })

  it('opens only the first file, and names one that does not exist', () => {
    assert.deepEqual(answer('cat about.txt extra arguments'), answer('about'))
    assert.deepEqual(answer('cat   about.txt'), answer('about'))
    assert.deepEqual(answer('cat'), ['cat: missing file name', 'Example: cat about.txt'])
    assert.deepEqual(answer('cat nonexistent.txt'), ['cat: nonexistent.txt: No such file or directory'])
  })
})
