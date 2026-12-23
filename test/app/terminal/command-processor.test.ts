import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { CommandProcessor } from '../../../app/terminal/components/command-processor.ts'

describe('CommandProcessor', () => {
  let processor: CommandProcessor

  beforeEach(() => {
    processor = new CommandProcessor()
  })

  describe('processCommand', () => {
    it('should return empty output for empty command', () => {
      const result = processor.processCommand('')
      
      assert.equal(result.command, '')
      assert.deepEqual(result.output, [])
      assert.ok(result.timestamp instanceof Date)
    })

    it('should return empty output for whitespace-only command', () => {
      const result = processor.processCommand('   ')
      
      assert.equal(result.command, '   ')
      assert.deepEqual(result.output, [])
    })

    it('should handle unknown commands', () => {
      const result = processor.processCommand('unknown-command')
      
      assert.equal(result.command, 'unknown-command')
      assert.deepEqual(result.output, [
        'Command not found: unknown-command',
        "Type 'help' for available commands."
      ])
    })

    it('should be case insensitive', () => {
      const lowerResult = processor.processCommand('help')
      const upperResult = processor.processCommand('HELP')
      const mixedResult = processor.processCommand('Help')
      
      assert.deepEqual(lowerResult.output, upperResult.output)
      assert.deepEqual(lowerResult.output, mixedResult.output)
    })

    it('should handle commands with extra spaces', () => {
      const result = processor.processCommand('  help  ')
      
      assert.equal(result.command, '  help  ')
      assert.ok(result.output.includes('Available commands:'))
    })
  })

  describe('help command', () => {
    it('should return list of available commands', () => {
      const result = processor.processCommand('help')
      
      assert.ok(result.output.includes('Available commands:'))
      assert.ok(result.output.includes('  help           - Show this help message'))
      assert.ok(result.output.includes('  about          - Personal summary'))
      assert.ok(result.output.includes('  clear       - Clear terminal'))
      assert.ok(result.output.includes('  secrets     - Hmmm, what could this be?'))
    })
  })

  describe('about command', () => {
    it('should return personal information', () => {
      const result = processor.processCommand('about')
      
      assert.ok(result.output.includes('Noah Jenkins - Cloud Administrator, Full Stack Developer & Voice Actor'))
      assert.ok(result.output.includes('Always learning, always building, always creating.'))
    })
  })

  describe('experience command', () => {
    it('should return work experience', () => {
      const result = processor.processCommand('experience')
      
      assert.ok(result.output.includes('Professional Experience:'))
      assert.ok(result.output.includes('🏢 Middleby, Cloud Engineer'))
      assert.ok(result.output.includes('🏢 MSI, Cloud Administrator'))
    })
  })

  describe('skills command', () => {
    it('should return technical skills', () => {
      const result = processor.processCommand('skills')
      
      assert.ok(result.output.includes('Technical Skills:'))
      assert.ok(result.output.includes('☁️  Cloud Platforms:'))
      assert.ok(result.output.includes('🔒 Security:'))
      assert.ok(result.output.includes('⚡ Automation:'))
    })
  })

  describe('education command', () => {
    it('should return educational background', () => {
      const result = processor.processCommand('education')
      
      assert.ok(result.output.includes('Education:'))
      assert.ok(result.output.includes('🎓 London App Brewery, Python Developer Bootcamp'))
      assert.ok(result.output.includes('🎓 Tarrant County College, Associate of Arts'))
    })
  })

  describe('projects command', () => {
    it('should return notable projects', () => {
      const result = processor.processCommand('projects')
      
      assert.ok(result.output.includes('Notable Projects:'))
      assert.ok(result.output.includes('🌐 Noah Jenkins Portfolio v2 (Active)'))
      assert.ok(result.output.includes('🎮 VGC Coach (Active)'))
      assert.ok(result.output.includes('☕ Coffee Shop Mobile App (Completed)'))
      assert.ok(result.output.includes('🏗️ Ark Builder Labs (Active)'))
      assert.ok(result.output.includes('⛪ Abbas House DFW (Completed)'))
      assert.ok(!result.output.includes('☕ Coffee Shop Website (Completed)'))
      assert.ok(!result.output.includes('🎨 CSS Gradient Generator (Active)'))
    })
  })

  describe('certifications command', () => {
    it('should return certifications and exams', () => {
      const result = processor.processCommand('certifications')
      
      assert.ok(result.output.includes('Certifications & Exams:'))
      assert.ok(result.output.includes('🎓 Professional Certifications:'))
      assert.ok(result.output.includes('📚 Microsoft Fundamentals:'))
    })
  })

  describe('contact command', () => {
    it('should return contact information', () => {
      const result = processor.processCommand('contact')
      
      assert.ok(result.output.includes('Contact Information:'))
      assert.ok(result.output.includes('📧 Email:     noah@noahjenkins.com'))
      assert.ok(result.output.includes('🔗 LinkedIn:  linkedin.com/in/noah-jenkins/'))
    })
  })

  describe('clear command', () => {
    it('should return clear terminal signal', () => {
      const result = processor.processCommand('clear')
      
      assert.deepEqual(result.output, ['CLEAR_TERMINAL'])
    })
  })

  describe('whoami command', () => {
    it('should return user information', () => {
      const result = processor.processCommand('whoami')
      
      assert.ok(result.output.includes('noah@jenkins-terminal:~$ whoami'))
      assert.ok(result.output.includes('Noah Jenkins'))
      assert.ok(result.output.includes('Current session: Interactive Resume Terminal'))
    })
  })

  describe('ls command', () => {
    it('should list available files', () => {
      const result = processor.processCommand('ls')
      
      assert.ok(result.output.includes('Available sections:'))
      assert.ok(result.output.includes('about.txt         experience.txt    skills.txt'))
      assert.ok(result.output.includes('Use "cat [filename]" to view contents'))
    })
  })

  describe('cat command', () => {
    it('should display file contents for valid files', () => {
      const result = processor.processCommand('cat about.txt')
      
      assert.ok(result.output.includes('Noah Jenkins - Cloud Administrator, Full Stack Developer & Voice Actor'))
    })

    it('should display certifications file contents', () => {
      const result = processor.processCommand('cat certifications.txt')
      
      assert.ok(result.output.includes('Certifications & Exams:'))
      assert.ok(result.output.includes('🎓 Professional Certifications:'))
    })

    it('should handle invalid file names', () => {
      const result = processor.processCommand('cat nonexistent.txt')
      
      assert.deepEqual(result.output, ['cat: nonexistent.txt: No such file or directory'])
    })

    it('should handle cat command without arguments', () => {
      const result = processor.processCommand('cat')
      
      assert.deepEqual(result.output, [
        'Command not found: cat',
        "Type 'help' for available commands."
      ])
    })

    it('should handle multiple arguments (using first one)', () => {
      const result = processor.processCommand('cat about.txt extra arguments')
      
      assert.ok(result.output.includes('Noah Jenkins - Cloud Administrator, Full Stack Developer & Voice Actor'))
    })
  })

  describe('Easter egg commands', () => {
    it('should handle r2d2 command', () => {
      const result = processor.processCommand('r2d2')
      
      assert.ok(result.output.includes('Art by Shanaka Dias'))
      assert.ok(result.output.includes('*BEEP BOOP* R2-D2 reporting for duty!'))
      assert.ok(result.output.includes('May the Force be with you, young padawan.'))
    })

    it('should handle darth command', () => {
      const result = processor.processCommand('darth')
      
      assert.ok(result.output.includes('Art by Shanaka Dias'))
      assert.ok(result.output.includes('The Force is strong with this one...'))
      assert.ok(result.output.includes('I find your lack of faith disturbing.'))
    })

    it('should handle moria command', () => {
      const result = processor.processCommand('moria')
      
      assert.ok(result.output.includes('"You cannot pass! I am a servant of the Secret Fire,'))
      assert.ok(result.output.includes('- Gandalf the Grey'))
    })

    it('should handle precious command', () => {
      const result = processor.processCommand('precious')
      
      assert.ok(result.output.includes('Art by Anil K. Narayanan'))
      assert.ok(result.output.includes('"My precious... my precious..."'))
      assert.ok(result.output.includes('Gollum! Gollum!'))
    })

    it('should handle secrets command', () => {
      const result = processor.processCommand('secrets')
      
      assert.ok(result.output.includes('Hidden ASCII Art Commands:'))
      assert.ok(result.output.includes('  r2d2      - R2-D2 from Star Wars'))
      assert.ok(result.output.includes('  darth     - Darth Vader from Star Wars'))
      assert.ok(result.output.includes('  moria     - Gandalf from Lord of the Rings'))
      assert.ok(result.output.includes('  precious  - Gollum from Lord of the Rings'))
    })
  })

  describe('timestamp', () => {
    it('should include timestamp in all responses', () => {
      const before = new Date()
      const result = processor.processCommand('help')
      const after = new Date()
      
      assert.ok(result.timestamp.getTime() >= before.getTime())
      assert.ok(result.timestamp.getTime() <= after.getTime())
    })
  })
})
