import { icon, type IconName } from '../components/icons.ts'
import { button, CARD, CARD_CONTENT, CARD_HEADER, CARD_TITLE, GOLD_TILE, hero, reveal } from '../components/ui.ts'
import { html, type Raw } from '../lib/html.ts'
import type { Page } from '../lib/page.ts'

interface Project {
  title: string
  description: string
  category: 'web' | 'cloud'
  technologies: readonly string[]
  liveUrl?: string
  githubUrl?: string
  featured: boolean
  status: keyof typeof STATUS_COLORS
}

interface ActingCredit {
  roles: readonly string[]
  project: string
  studio: string
  type: keyof typeof CREDIT_TYPES
  url?: string
}

const STATUS_COLORS = { Active: 'text-green-400', Completed: 'text-blue-400' }

const CREDIT_TYPES = {
  Podcast: { color: 'text-purple-400', action: 'Listen' },
  'Film/TV': { color: 'text-red-400', action: 'Watch' },
  Trailer: { color: 'text-yellow-400', action: 'Watch' },
  'Video Game': { color: 'text-cyan-400', action: 'Play' },
}

const PROJECTS: readonly Project[] = [
  {
    title: 'Noah Jenkins Portfolio v2',
    description:
      'Current portfolio website, built with Node.js and web standards and no npm packages. Features dynamic GitHub integration, interactive terminal, voice demos, and a modern responsive design.',
    category: 'web',
    technologies: ['TypeScript', 'Node.js', 'HTML', 'CSS', 'Vercel', 'Playwright'],
    liveUrl: 'https://www.noahjenkins.com',
    githubUrl: 'https://github.com/NoahJenkins/noahjenkins.com-v2',
    featured: true,
    status: 'Active',
  },
  {
    title: 'VGC Coach',
    description:
      'Open-source AI coaching platform for Pokemon VGC with a dedicated website, plugin packages, and tools for team building, replay review, and meta prep.',
    category: 'web',
    technologies: ['React', 'TypeScript', 'Vite', 'Vercel'],
    liveUrl: 'https://www.vgccoach.com',
    githubUrl: 'https://github.com/NoahJenkins/vgc-coach',
    featured: true,
    status: 'Active',
  },
  {
    title: 'Coffee Shop Mobile App',
    description:
      'React Native mobile application for a local coffee shop featuring menu browsing, order management, and customer loyalty features.',
    category: 'web',
    technologies: ['React Native', 'TypeScript', 'Expo'],
    githubUrl: 'https://github.com/NoahJenkins/coffee-expo-app',
    featured: true,
    status: 'Completed',
  },
  {
    title: 'Ark Builder Labs',
    description:
      'Marketing site for Ark Builder Labs with service pages, a full MDX blog, animated interactions, and responsive UX built for a modern consulting brand.',
    category: 'web',
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'MDX', 'Vercel'],
    liveUrl: 'https://www.arkbuilderlabs.com',
    githubUrl: 'https://github.com/NoahJenkins/ark-builder-labs-site',
    featured: false,
    status: 'Active',
  },
  {
    title: 'Abbas House DFW',
    description:
      'Production church website for Abbas House DFW with accessible multi-page content, custom theming, and a streamlined Next.js deployment.',
    category: 'web',
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Vercel'],
    liveUrl: 'https://www.abbashousedfw.org',
    githubUrl: 'https://github.com/NoahJenkins/abbas-house-dfw',
    featured: false,
    status: 'Completed',
  },
  {
    title: 'Mutts N Such',
    description:
      'My first professional website for a local animal rescue, built using Wix platform with custom CSS styling. Features service showcases, contact information, and business branding.',
    category: 'web',
    technologies: ['Wix', 'Custom CSS', 'Web Design'],
    liveUrl: 'https://www.muttsnsuch.com',
    featured: true,
    status: 'Completed',
  },
  {
    title: 'Homelab Infrastructure',
    description:
      'Complete homelab setup with containerized services, monitoring, backup solutions, and infrastructure as code using modern DevOps practices.',
    category: 'cloud',
    technologies: ['Docker', 'Terraform', 'Proxmox', 'AWS', 'Linux'],
    githubUrl: 'https://github.com/NoahJenkins/Home-Lab-Projects',
    featured: true,
    status: 'Active',
  },
]

const ACTING_CREDITS: readonly ActingCredit[] = [
  {
    roles: ['Narrator'],
    project: "Podcast 122 - Everybody's Free to Write Unit Tests",
    studio: 'Cross Cutting Concerns',
    type: 'Podcast',
    url: 'https://open.spotify.com/episode/13E7xbTnoXgWpKtZtXdNso?si=mc8S2QSDRfOS3dmOc4rVoA',
  },
  {
    roles: ['Narrator'],
    project: 'Hot Hot Hot (Trailer)',
    studio: 'Space Indie Studios',
    type: 'Trailer',
    url: 'https://youtu.be/dU_6qfiDft4?t=1076',
  },
  {
    roles: ['Roman Soldier', 'Roman Citizen', 'Jewish Citizen'],
    project: 'The Chosen',
    studio: 'Angel Studios',
    type: 'Film/TV',
  },
  {
    roles: ['Burger Spokesman'],
    project: 'The Ballot Box',
    studio: 'Tubi',
    type: 'Film/TV',
    url: 'https://www.youtube.com/watch?v=X81YvsItrgY',
  },
  {
    roles: ['Adventurer', 'The Pilot'],
    project: 'Panda Dynasty',
    studio: 'Space Indie Studios',
    type: 'Video Game',
  },
  {
    roles: ['Gabriel'],
    project: 'SOL705',
    studio: 'Space Indie Studios',
    type: 'Video Game',
    url: 'https://store.steampowered.com/app/1316770/Sol_705/',
  },
]

function chips(title: string, items: readonly string[]): Raw {
  return html`<div>
    <h4 class="text-sm font-semibold text-white mb-2">${title}</h4>
    <div class="flex flex-wrap gap-2">
      ${items.map((item) => html`<span class="px-2 py-1 bg-gray-800 text-xs text-gray-300 rounded-md">${item}</span>`)}
    </div>
  </div>`
}

function linkButton(href: string, variant: 'gold' | 'outline', name: IconName, label: string, subject: string): Raw {
  return html`<a href="${href}" target="_blank" rel="noopener noreferrer" class="${button(variant, 'sm')}" aria-label="${label}: ${subject}">
    ${icon(name, 'mr-2 h-3 w-3')}
    ${label}
  </a>`
}

function projectCard(project: Project, index: number): Raw {
  const status = STATUS_COLORS[project.status]
  return html`<div ${reveal(index * 0.1)}>
    <div class="${CARD} h-full ${project.featured && 'ring-2 ring-[#fecb3e]/30'}">
      <div class="${CARD_HEADER}">
        <div class="flex items-start justify-between mb-4">
          <div class="${GOLD_TILE}">${icon(project.category === 'web' ? 'code' : 'cloud', 'h-6 w-6 text-black')}</div>
          <div class="flex items-center space-x-1">
            <div class="w-2 h-2 rounded-full bg-current ${status}"></div>
            <span class="text-xs font-medium ${status}">${project.status}</span>
          </div>
        </div>
        <h3 class="${CARD_TITLE} text-xl">${project.title}</h3>
        <p class="text-sm text-gray-300 leading-relaxed">${project.description}</p>
      </div>
      <div class="${CARD_CONTENT}">
        <div class="space-y-4">
          ${chips('Technologies', project.technologies)}
          <div class="flex space-x-2 pt-2">
            ${project.liveUrl && linkButton(project.liveUrl, 'gold', 'external-link', 'Live Demo', project.title)}
            ${project.githubUrl && linkButton(project.githubUrl, 'outline', 'github', 'Code', project.title)}
          </div>
        </div>
      </div>
    </div>
  </div>`
}

function creditCard(credit: ActingCredit, index: number): Raw {
  const { color, action } = CREDIT_TYPES[credit.type]
  return html`<div ${reveal(index * 0.1)}>
    <div class="${CARD} h-full">
      <div class="${CARD_HEADER}">
        <div class="flex items-start justify-between mb-4">
          <div class="${GOLD_TILE}">${icon('mic', 'h-6 w-6 text-black')}</div>
          <div class="flex items-center space-x-1">
            <div class="text-xs font-medium ${color}">${credit.type}</div>
          </div>
        </div>
        <h3 class="${CARD_TITLE} text-lg">${credit.project}</h3>
        <p class="text-sm text-gray-400">${credit.studio}</p>
      </div>
      <div class="${CARD_CONTENT}">
        <div class="space-y-3">
          ${chips(credit.roles.length > 1 ? 'Roles' : 'Role', credit.roles)}
          ${credit.url && html`<div class="pt-2">${linkButton(credit.url, 'gold', 'external-link', action, credit.project)}</div>`}
        </div>
      </div>
    </div>
  </div>`
}

function section(options: { id: string; name: IconName; title: string; intro: string; tinted?: boolean; cards: Raw[] }): Raw {
  return html`<section id="${options.id}" class="py-16 px-4 ${options.tinted && 'bg-gradient-to-r from-[#fecb3e]/5 to-[#ffb43f]/5'}">
    <div class="max-w-6xl mx-auto">
      <div ${reveal()}>
        <div class="flex items-center mb-12">
          ${icon(options.name, 'h-8 w-8 text-[#fecb3e] mr-4')}
          <div>
            <h2 class="text-3xl md:text-4xl font-bold text-white">${options.title}</h2>
            <p class="text-gray-400 mt-2">${options.intro}</p>
          </div>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">${options.cards}</div>
    </div>
  </section>`
}

const TOPICS: readonly (readonly [IconName, string])[] = [
  ['globe', 'Web & Mobile'],
  ['server', 'Cloud & Infrastructure'],
  ['mic', 'Acting & Voice Work'],
]

export function projectsPage(): Page {
  const cards = (category: Project['category']) =>
    PROJECTS.filter((project) => project.category === category).map(projectCard)
  return {
    path: '/projects',
    title: 'Projects',
    description:
      'Portfolio of web development, mobile applications, and cloud infrastructure projects by Noah Jenkins. Showcasing modern technologies and innovative solutions.',
    body: html`<div class="min-h-screen bg-black text-white">
      ${hero({
        icon: icon('code', 'h-16 w-16 text-[#fecb3e]'),
        title: 'Projects',
        dots: 50,
        content: html`<p class="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            A showcase of my work across web development, mobile applications, and cloud infrastructure.
            Each project represents a journey of learning, building, and solving real-world problems.
          </p>
          <div class="flex flex-col sm:flex-row gap-4 justify-center">
            ${TOPICS.map(
              ([name, label]) => html`<div class="flex items-center space-x-2 text-gray-400">
                ${icon(name, 'h-5 w-5 text-[#fecb3e]')}
                <span>${label}</span>
              </div>`,
            )}
          </div>`,
      })}
      ${section({
        id: 'web-mobile',
        name: 'smartphone',
        title: 'Web & Mobile Development',
        intro: 'Modern web applications and mobile experiences built with cutting-edge technologies',
        cards: cards('web'),
      })}
      ${section({
        id: 'cloud-infrastructure',
        name: 'cloud',
        title: 'Cloud & Infrastructure',
        intro: 'Scalable cloud solutions and infrastructure automation using DevOps best practices',
        tinted: true,
        cards: cards('cloud'),
      })}
      ${section({
        id: 'acting',
        name: 'mic',
        title: 'Acting & Voice Work',
        intro: 'Professional acting and voice-over credits across film, television, animation, and digital media',
        cards: ACTING_CREDITS.map(creditCard),
      })}
      <div ${reveal()}>
        <section class="py-20 px-4 text-center">
          <div class="max-w-2xl mx-auto">
            <h2 class="text-3xl font-bold mb-6 text-white">Have a Project in Mind?</h2>
            <p class="text-gray-300 text-lg mb-8">
              I'm always excited to take on new challenges and collaborate on innovative projects.
              Whether you need web development, mobile apps, or cloud infrastructure solutions, let's discuss how we can bring your ideas to life.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="mailto:noah@noahjenkins.com" class="${button('gold', 'lg')}">Start a Conversation</a>
              <a href="/about" class="${button('outline', 'lg')}">Learn More About Me</a>
            </div>
          </div>
        </section>
      </div>
    </div>`,
  }
}
