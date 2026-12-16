let translations = {}

const MONOCHROME_ICONS = new Set(['Flask'])
const WORDMARK_ICONS = new Set(['NodeJS'])

// setLocale fetches the translation file for langSymbol, persists the choice, and localizes the page.
const setLocale = async (langSymbol) => {
  try {
    translations = await fetchLocalization(langSymbol)
    localStorage.setItem('lang', langSymbol.toString())
    document.documentElement.lang = langSymbol
    localizePage()
    updateLangButtons(langSymbol)
  } catch (err) {
    console.error('Failed to load localization:', err)
  }
}

// fetchLocalization loads and parses the JSON localization bundle for langSymbol.
const fetchLocalization = async (langSymbol) => {
  const res = await fetch(`lang/${langSymbol}.json`)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading lang/${langSymbol}.json`)
  }
  return await res.json()
}

// localizePage updates all elements carrying a localization-key attribute with the active translations.
const localizePage = () => {
  document.querySelectorAll('[localization-key]').forEach((element) => {
    const key = element.getAttribute('localization-key')
    const localized = translations[key] ? translations[key] : ''
    element.textContent = typeof localized === 'string' ? localized : localized.join('\n')
  })
}

// updateLangButtons highlights the active language button in the header toggle.
const updateLangButtons = (langSymbol) => {
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const isActive = btn.getAttribute('data-lang') === langSymbol
    btn.classList.toggle('is-active', isActive)
    btn.setAttribute('aria-pressed', String(isActive))
  })
}

// getPreferredTheme returns the stored theme or falls back to the OS color-scheme preference.
const getPreferredTheme = () => {
  const stored = localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark') {
    return stored
  }
  if (window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light'
  }
  return 'dark'
}

// applyTheme sets the active data-theme attribute and persists the user preference.
const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem('theme', theme)
}

// toggleTheme switches between dark and light themes.
const toggleTheme = () => {
  const current = document.documentElement.getAttribute('data-theme') || 'dark'
  const next = current === 'dark' ? 'light' : 'dark'
  applyTheme(next)
}

// createTechItem builds an anchor card element for a language or framework entry.
const createTechItem = (name, entry) => {
  const link = document.createElement('a')
  link.className = 'tech-item'
  link.href = entry.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'

  const icon = document.createElement('img')
  icon.className = 'tech-icon'
  icon.src = entry.icon
  icon.alt = `${name} logo`
  icon.loading = 'lazy'

  if (MONOCHROME_ICONS.has(name)) {
    icon.classList.add('icon-adaptive')
  } else if (WORDMARK_ICONS.has(name)) {
    icon.classList.add('icon-wordmark-adaptive')
  }

  const label = document.createElement('span')
  label.className = 'tech-name'
  label.textContent = name

  link.append(icon, label)
  return link
}

// loadTechGrid fetches a JSON tech manifest and renders its items into containerId.
const loadTechGrid = async (dataPath, containerId) => {
  const container = document.getElementById(containerId)
  if (!container) {
    return
  }

  try {
    const res = await fetch(dataPath)
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${dataPath}`)
    }
    const items = await res.json()
    const fragment = document.createDocumentFragment()

    for (const name of Object.keys(items)) {
      fragment.appendChild(createTechItem(name, items[name]))
    }

    container.replaceChildren(fragment)
  } catch (err) {
    console.error(`Failed to load ${dataPath}:`, err)
  }
}

// initMobileNav wires up the responsive header navigation menu toggle.
const initMobileNav = () => {
  const toggleBtn = document.getElementById('menu-toggle')
  const navLinks = document.getElementById('nav-links')
  if (!toggleBtn || !navLinks) {
    return
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open')
    toggleBtn.setAttribute('aria-expanded', String(isOpen))
  })

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open')
      toggleBtn.setAttribute('aria-expanded', 'false')
    })
  })
}

// initScrollReveal animates section blocks into view using IntersectionObserver.
const initScrollReveal = () => {
  const sections = document.querySelectorAll('.reveal')
  if (!sections.length) {
    return
  }

  if (!('IntersectionObserver' in window)) {
    sections.forEach((section) => { section.classList.add('is-visible') })
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.08 }
  )

  sections.forEach((section) => { observer.observe(section) })
}

// initApp initializes theme, localization, navigation, and dynamic tech sections on page load.
const initApp = () => {
  applyTheme(getPreferredTheme())

  const themeToggle = document.getElementById('theme-toggle')
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme)
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang')
      if (lang) {
        setLocale(lang)
      }
    })
  })

  const storedLang = localStorage.getItem('lang') || 'en'
  setLocale(storedLang)

  initMobileNav()
  initScrollReveal()

  loadTechGrid('data/knownLangs.json', 'prog-langs')
  loadTechGrid('data/knownFrameworks.json', 'known-frameworks')
}

document.addEventListener('DOMContentLoaded', initApp)
