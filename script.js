"use strict"
;(() => {
  const $ = (s, root = document) => root.querySelector(s),
    $$ = (s, root = document) => [...root.querySelectorAll(s)]
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
  const range = (p, a, b) => clamp((p - a) / (b - a))
  const ease = (x) => {
    x = clamp(x)
    return x * x * (3 - 2 * x)
  }
  const mix = (a, b, t) => a + (b - a) * t
  const root = document.documentElement
  const sections = $$(".scene")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const viewport = () => window.innerHeight
  let scheduled = false,
    smoother = null,
    layout = new Map(),
    renderedY = NaN
  const content = $("#smooth-content")
  function measure() {
    const origin = content.getBoundingClientRect().top,
      h = viewport()
    layout = new Map(
      sections.map((el) => [
        el,
        {
          top: el.getBoundingClientRect().top - origin,
          travel: Math.max(0, el.getBoundingClientRect().height - h),
          stage: el.firstElementChild
        }
      ])
    )
    renderedY = NaN
  }

  function resize() {
    const w = document.documentElement.clientWidth,
      h = viewport(),
      s = Math.min(w / 1440, h / 800)
    root.style.setProperty("--scale", s)
    root.style.setProperty("--cx", (w - 1440 * s) / 2 + "px")
    root.style.setProperty("--cy", (h - 800 * s) / 2 + "px")
    root.style.setProperty("--vh", h + "px")
    sections.forEach((el) => {
      el.style.height = h * (1 + Number(el.dataset.length)) + "px"
    })
    measure()
    if (smoother) ScrollTrigger.refresh()
    requestRender()
  }

  function jump(el, p) {
    if (smoother) {
      const m = layout.get(el)
      smoother.scrollTo(m.top + m.travel * p, true)
      return
    }
    window.scrollTo({
      top:
        window.scrollY +
        el.getBoundingClientRect().top +
        (el.offsetHeight - viewport()) * p,
      behavior: reduced ? "auto" : "smooth"
    })
  }
  let opened = false,
    press = null,
    skipClick = false
  const handle = $("#handle"),
    blinds = $("#blinds")
  function setBlinds(open) {
    opened = open
    handle.setAttribute("aria-expanded", String(open))
    blinds.style.transform = open ? "scaleY(.055)" : "none"
  }
  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return
    press = { id: e.pointerId, y: e.clientY, done: false }
    handle.setPointerCapture?.(e.pointerId)
  })
  handle.addEventListener("pointermove", (e) => {
    if (!press || press.id !== e.pointerId) return
    if (e.clientY - press.y > 22 && !press.done) {
      setBlinds(true)
      press.done = true
    }
  })
  handle.addEventListener("pointerup", (e) => {
    if (press?.id === e.pointerId) {
      skipClick = press.done
      press = null
    }
  })
  handle.addEventListener("pointercancel", () => {
    press = null
    skipClick = false
  })
  handle.addEventListener("click", () => {
    if (skipClick) {
      skipClick = false
      return
    }
    setBlinds(!opened)
  })
  const intro = $("#intro"),
    phrases = $$(".intro-lines p")
  const chars = phrases.map((p) => {
    const val = p.textContent.trim()
    p.setAttribute("aria-label", val)
    p.textContent = ""
    const arr = []
    val.split(" ").forEach((word, i) => {
      if (i) p.append(" ")
      const wrap = document.createElement("span")
      wrap.className = "word"
      wrap.setAttribute("aria-hidden", "true")
      for (const ch of Array.from(word)) {
        const mask = document.createElement("span"),
          letter = document.createElement("span")
        mask.className = "letter-mask"
        letter.className = "letter"
        letter.textContent = ch
        mask.append(letter)
        wrap.append(mask)
        arr.push(letter)
      }
      p.append(wrap)
    })
    return arr
  })
  // Верхний портал и луч НЛО
  intro.dataset.length = "4"
  const introCanvas = $(".intro", intro)
  const originalPortal = $(".intro-hole", intro)
  const portal = document.createElement("div")
  portal.className = "intro-hole"
  portal.setAttribute("aria-hidden", "true")
  originalPortal.replaceWith(portal)
  const portalBeam = document.createElement("div")
  portalBeam.className = "intro-beam"
  portalBeam.setAttribute("aria-hidden", "true")
  introCanvas.prepend(portalBeam)
  let centers = []
  function alignPortalBeam() {
    const cx = portal.offsetLeft + portal.offsetWidth / 2
    introCanvas.style.setProperty("--beam-center", cx + "px")
    introCanvas.style.setProperty(
      "--beam-top",
      portal.offsetTop + portal.offsetHeight * 0.568245 + "px"
    )
    centers = chars.map((row) =>
      row.map((letter) => {
        let x = letter.offsetWidth / 2,
          el = letter
        while (el && el !== introCanvas) {
          x += el.offsetLeft
          el = el.offsetParent
        }
        return cx - x
      })
    )
  }
  alignPortalBeam()
  window.addEventListener("resize", alignPortalBeam)
  document.fonts?.ready.then(alignPortalBeam)
  function renderIntro(p) {
    p = clamp(p)
    const n = phrases.length
    let active = Math.min(n - 1, Math.floor(p * n)),
      incoming = -1,
      outgoing = -1,
      t = 0
    if (!reduced) {
      if (p < 0.1) {
        active = -1
        incoming = 0
        t = range(p, 0, 0.1)
      } else if (p > 0.9) {
        active = -1
        outgoing = n - 1
        t = range(p, 0.9, 1)
      } else {
        const k = Math.round(p * n),
          c = k / n
        if (k > 0 && k < n && Math.abs(p - c) < 0.065) {
          active = -1
          outgoing = k - 1
          incoming = k
          t = range(p, c - 0.065, c + 0.065)
        }
      }
    }
    let w = 0,
      h = 0,
      b = 0
    if (outgoing >= 0) {
      const u = range(t, 0.035, 0.19)
      w = ease(range(t, 0, 0.13)) * (1 - ease(range(t, 0.9, 1)))
      h =
        ease(u) *
        (1 - ease(range(t, 0.88, 0.99))) *
        (1 + 0.18 * Math.sin(u * Math.PI * 2) * (1 - u) ** 2)
      b = ease(range(t, 0.06, 0.23)) * (1 - ease(range(t, 0.83, 0.99)))
    }
    for (const [key, value] of [
      ["--portal-width", w],
      ["--portal-depth", h],
      ["--beam-open", b],
      ["--beam-opacity", b]
    ])
      introCanvas.style.setProperty(key, String(value))
    phrases.forEach((phrase, i) => {
      const visible =
        i === active || (i === outgoing && t < 1) || (i === incoming && t > 0)
      phrase.style.visibility = visible ? "visible" : "hidden"
      phrase.setAttribute("aria-hidden", String(!visible))
      if (!visible) return
      chars[i].forEach((letter, j) => {
        const delay = (0.12 * j) / Math.max(1, chars[i].length - 1)
        let x = 0,
          y = 0,
          sx = 1,
          sy = 1
        if (i === outgoing) {
          const v = ease(clamp((range(t, 0.16, 0.86) - delay) / 0.88))
          const pull = v ** 2
          x = (centers[i]?.[j] || 0) * pull
          y = -620 * v ** 1.6
          sx = 1 - 0.85 * pull
          sy = 1 + 0.55 * Math.sin(v * Math.PI)
        } else if (i === incoming) {
          const motion = outgoing >= 0 ? range(t, 0.45, 1) : t
          const v = ease(clamp((motion - delay) / 0.88))
          y = 620 * (1 - v)
        }
        letter.style.transform =
          "translate3d(" + x + "px," + y + "px,0) scale(" + sx + "," + sy + ")"
        letter.style.opacity = "1"
      })
    })
  }
  const office = $("#office"),
    room = $(".office-art"),
    monitor = $("#monitor"),
    screen = $(".screen")
  const scrambles = $$(".scramble").map((p) => {
    const original = p.textContent
    const tokens = []
    p.textContent = ""
    for (const text of original.split(/(\s+)/)) {
      if (!text) continue
      if (/^\s+$/.test(text)) {
        p.append(text)
        continue
      }
      const word = document.createElement("span"),
        real = document.createElement("span"),
        fake = document.createElement("span")
      word.className = "scramble-token"
      real.className = "scramble-original"
      real.textContent = text
      fake.className = "scramble-animated"
      fake.setAttribute("aria-hidden", "true")
      word.append(real, fake)
      p.append(word)
      tokens.push({ text, fake })
    }
    return { p, tokens, last: "" }
  })
  const alphabet =
    "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*+=?/[]{}"
  function scrambled(value, t) {
    let out = "",
      n = Math.floor(value.length * clamp(t) * 1.13),
      step = Math.floor(t * 75)
    for (let i = 0; i < value.length; i++) {
      const ch = value[i]
      if (i < n || /\s|[.,—?!:]/.test(ch)) out += ch
      else
        out += alphabet[(i * 113 + step * 17 + i * step * 3) % alphabet.length]
    }
    return out
  }
  function renderOffice(p) {
    const z = ease(range(p, 0, 0.31)),
      cross = ease(range(p, 0.18, 0.31))
    room.style.transform =
      "translateY(" + -124 * z + "px) scale(" + mix(1, 11.1, z) + ")"
    room.style.opacity = String(1 - cross)
    room.style.visibility = cross === 1 ? "hidden" : "visible"
    monitor.style.visibility = cross > 0 ? "visible" : "hidden"
    monitor.style.opacity = String(cross)
    monitor.style.transform = "scale(" + mix(0.66, 1, cross) + ")"
    const t = range(p, 0.31, 0.98)
    screen.classList.toggle("scrambling", t < 1 && !reduced)
    scrambles.forEach((s, i) => {
      let v = range(t, i * 0.27, i * 0.27 + 0.73)
      s.p.classList.toggle("active", t < 1 && v > 0 && v < 1)
      const step = Math.floor(v * 75),
        key = String(step) + ":" + String(t >= 1 || reduced)
      if (s.last === key) return
      s.last = key
      let offset = 0
      const source = s.tokens.map((o) => o.text).join(" "),
        value = t >= 1 || reduced ? source : scrambled(source, step / 75)
      for (const token of s.tokens) {
        token.fake.textContent = value.slice(offset, offset + token.text.length)
        offset += token.text.length + 1
      }
    })
  }
  const caseData = [
    [
        "01",
        "Читать на Дзене",
        "https://dzen.ru/a/ath95jGOnjkU8ZzI?share_to=link"
    ],
    [
        "02",
        "Читать на Дзене",
        "https://dzen.ru/a/atkRxAjavwEFAieK?share_to=link"
    ],
    [
        "03",
        "Читать на Дзене",
        "https://dzen.ru/a/atog-UDDrQ5_each?share_to=link"
    ],
    [
        "04",
        "Читать на Дзене",
        "https://dzen.ru/b/atqRS-k2jUotGz_8?share_to=link"
    ],
    [
        "05",
        "Читать на Дзене",
        "https://dzen.ru/a/at-kG5XnO2bSJ-ca?share_to=link"
    ],
    [
        "06",
        "Читать на Дзене",
        "https://dzen.ru/a/avSA1ma0T2ZFlBKb?share_to=link"
    ],
    [
        "07",
        "Читать на Дзене",
        "https://dzen.ru/a/ayhDxd8YyEl9iHjv?share_to=link"
    ],
    [
        "08",
        "Читать на Дзене",
        "https://dzen.ru/a/ayhJWwhDUWdkz6Xm?share_to=link"
    ],
    [
        "09",
        "Читать на Дзене",
        "https://dzen.ru/a/ayhNOvMoqnY25xId?share_to=link"
    ]
]
  const motifs = [
    '<ellipse cx="225" cy="125" rx="150" ry="66"/><ellipse cx="225" cy="125" rx="114" ry="44"/><circle cx="225" cy="125" r="18"/><path d="M75 125H375M225 33V221"/>',
    '<path d="M35 165Q80 52 140 144T250 133T410 120M35 180Q95 74 160 160T275 151T410 140M35 197Q100 96 165 176T290 167T410 158"/><circle cx="334" cy="72" r="30"/>',
    '<rect x="134" y="37" width="182" height="184"/><path d="M162 78H289M162 96H289M162 114H270M162 159H289M162 177H253M162 195H285"/><path d="M35 125H112M339 125H415"/>',
    '<path d="M30 130H90L105 94L128 194L150 57L177 167L195 108L220 130H258L280 69L310 177L333 119L365 130H420"/><circle cx="225" cy="130" r="96" stroke-dasharray="3 7"/>',
    '<circle cx="225" cy="130" r="97"/><path d="M225 45L318 201H132Z"/><circle cx="225" cy="142" r="24"/><path d="M124 130H326"/>',
    '<circle cx="225" cy="130" r="90"/><circle cx="225" cy="130" r="50"/><path d="M225 13V246M108 130H342M145 50L305 211M305 50L145 211"/>',
    '<path d="M100 217V105H166V217M166 217V60H229V217M229 217V122H290V217M290 217V85H350V217M70 217H380"/><circle cx="310" cy="48" r="20"/>',
    '<rect x="125" y="44" width="200" height="172"/><path d="M148 188L191 125L219 147L271 92L304 188ZM148 64H303"/><circle cx="173" cy="92" r="15"/>',
    '<path d="M125 68H325V192H125Z M145 91H305M145 111H305M145 131H305M145 151H305M145 171H305" stroke-dasharray="12 7"/><path d="M225 36V220"/>'
  ]
  const cards = $("#cards"),
    cases = $("#cases")
  caseData.forEach(([num, title, url], i) => {
    if (i % 3 === 0) {
      const row = document.createElement("div")
      row.className = "cards-row"
      cards.append(row)
    }
    const article = document.createElement("a")
    article.className = "case-card"
    article.href = url
    article.target = "_blank"
    article.rel = "noopener noreferrer"
    article.setAttribute("aria-label", "Материал " + num + " — читать на Дзене (новая вкладка)")
    article.innerHTML =
      '<div class="case-cover" aria-hidden="true"><svg viewBox="0 0 450 255" fill="none" stroke="currentColor" stroke-width="1.25">' +
      motifs[i] +
      '</svg></div><div class="case-copy"><small>Материал ' +
      num +
      "</small><h3>" +
      title +
      "</h3></div>"
    cards.lastElementChild.append(article)
  })
  const caseButtons = $$(".case-nav button")
  caseButtons.forEach((btn, i) =>
    btn.addEventListener("click", () => jump(cases, i / 2))
  )
  function renderCases(p) {
    const v = range(p, 0.04, 0.96)
    cards.style.transform = "translate3d(" + -2824 * v + "px,0,0)"
    caseButtons.forEach((btn, i) =>
      btn.classList.toggle("active", i === Math.round(v * 2))
    )
  }
  const evidence = $("#danger"),
    drawer = $("#drawer"),
    mainPaper = $("#paper-main"),
    paperCopy = $(".paper-copy"),
    note = $("#note-trigger"),
    p2 = $("#paper-two"),
    p3 = $("#paper-three"),
    tapes = $("#tapes")
  const tapeData = [
    [-13, 344, -1],
    [17, 180, 1],
    [-45, 330, -1],
    [-17, 76, 1]
  ]
  const tapeEls = tapeData.map(([angle, top, dir]) => {
    const el = document.createElement("div")
    el.className = "tape"
    el.style.top = top + "px"
    const print = Array(7).fill("<span>ОПАСНОСТЬ</span>").join("")
    el.innerHTML =
      '<div class="tape-half tape-left">' +
      print +
      '</div><div class="tape-half tape-right">' +
      print +
      "</div>"
    tapes.append(el)
    return { el, angle, dir, halves: $$(".tape-half", el) }
  })
  note.addEventListener("click", () => jump(evidence, 0.51))
  function renderEvidence(p) {
    const t = ease(range(p, 0.015, 0.22))
    tapeEls.forEach(({ el, angle, halves }, i) => {
      el.style.transform = "rotate(" + angle + "deg)"
      el.style.visibility = t >= 1 ? "hidden" : "visible"
      halves.forEach((half, j) => {
        const dir = j === 0 ? -1 : 1
        half.style.transform =
          "translate(" +
          dir * t * (1000 + i * 70) +
          "px," +
          dir * t * (i % 2 ? 100 : -100) +
          "px) rotate(" +
          dir * t * 12 +
          "deg)"
      })
    })
    const lift = ease(range(p, 0.33, 0.51))
    drawer.style.opacity = String(ease(range(p, 0.025, 0.17)) * (1 - lift))
    drawer.style.transform = "scale(" + mix(1, 1.08, lift) + ")"
    drawer.style.visibility = lift >= 1 ? "hidden" : "visible"
    note.disabled = p < 0.19 || p > 0.36
    mainPaper.style.opacity = String(ease(range(p, 0.025, 0.17)))
    mainPaper.style.left = mix(522, 515, lift) + "px"
    mainPaper.style.top = mix(153, 147, lift) + "px"
    mainPaper.style.width = mix(467, 468, lift) + "px"
    mainPaper.style.height = mix(149, 571, lift) + "px"
    mainPaper.style.transform = "rotate(" + 2 * lift + "deg)"
    $(".note-art").style.opacity = String(1 - lift)
    paperCopy.style.opacity = String(ease(range(lift, 0.42, 1)))
    function stack(el, start, end, dx, rot) {
      const v = ease(range(p, start, end))
      el.style.visibility = v === 0 ? "hidden" : "visible"
      el.style.transform =
        "translate(" +
        dx * v +
        "px," +
        mix(900, 0, v) +
        "px) rotate(" +
        rot * v +
        "deg)"
      el.style.opacity = String(v > 0 ? 1 : 0)
    }
    stack(p2, 0.56, 0.73, -28, -5)
    stack(p3, 0.77, 0.94, 36, 5)
  }
  const folderData = [
    [
      "Разрозненность информации",
      "Всё в одном месте",
      "Собирайте статьи, архивные записи, ссылки и собственные заметки по темам. Возвращайтесь к ним без поисков по десяткам чатов.",
      "Структурированный архив",
      "#a3c5bf"
    ],
    [
      "Трудно сравнивать версии",
      "Сопоставляйте гипотезы",
      "Смотрите разные объяснения одного события рядом: аргументы, противоречия и источники. Отделяйте факты от догадок.",
      "Сравнение версий",
      "#8aa9a5"
    ],
    [
      "Сложно найти качественный разбор",
      "Находите нужное быстрее",
      "Поиск и тематические подборки помогают выбирать содержательные материалы с понятными ссылками на источники.",
      "Поиск и навигация",
      "#7c92b1"
    ],
    [
      "Нет своего пространства",
      "Ведите личное исследование",
      "Сохраняйте находки, создавайте подборки и записывайте собственные версии. Ваша работа не растворяется в ленте.",
      "Личный архив",
      "#aa8bbd"
    ],
    [
      "Информационный шум",
      "Общайтесь по существу",
      "При желании обсуждайте гипотезы с заинтересованными людьми. Общение дополняет исследование, а не заменяет его.",
      "Тематические обсуждения",
      "#b2c5bd"
    ]
  ]
  const archive = $("#archive"),
    shelf = $("#folder-shelf"),
    folderEls = []
  folderData.forEach(([pain, title, desc, solution, color], i) => {
    const f = document.createElement("button")
    f.className = "folder"
    f.setAttribute("aria-label", pain)
    f.style.setProperty("--folder-height", [546, 465, 439, 481, 465][i] + "px")
    const label = [
      [94.9693, 217.902, 77.371],
      [65, 217, 79],
      [52.7635, 196.322, 71.7591],
      [60, 230, 80],
      [65, 217, 79]
    ][i]
    f.style.setProperty("--label-top", label[0] + "px")
    f.style.setProperty("--label-height", label[1] + "px")
    f.style.setProperty("--label-width", label[2] + "px")
    f.innerHTML =
      '<div class="folder-spine"><img src="assets/folder-' +
      [1, 2, 3, 4, 2][i] +
      '.svg?v=6" alt=""><span>' +
      pain +
      '</span></div><div class="folder-detail"><div class="folder-sheet"><div class="tag">' +
      pain +
      "</div><h3>" +
      title +
      "</h3><p>" +
      desc +
      '</p><div class="solution">' +
      solution +
      "</div></div></div>"
    f.addEventListener("click", () => jump(archive, i / 4))
    shelf.append(f)
    folderEls.push(f)
  })
  let activeFolder = -1
  function renderArchive(p) {
    const pos = p * 4,
      index = Math.round(pos)
    if (index !== activeFolder) {
      activeFolder = index
      $("#folder-count").textContent =
        String(index + 1).padStart(2, "0") + " / 05"
      folderEls.forEach((f, i) =>
        f.setAttribute("aria-expanded", String(i === index))
      )
    }
    folderEls.forEach((f, i) => {
      const openness = ease(clamp(1 - Math.abs(i - pos))),
        width = 117 + openness * 617,
        spine = 117 * (1 - openness)
      f.style.setProperty("--folder-visible", width + "px")
      f.style.setProperty("--spine-width", spine + "px")
      f.style.setProperty("--open", openness)
      const detail = $(".folder-detail", f)
      detail.style.opacity = String(openness > 0 ? 1 : 0)
      const sheet = $(".folder-sheet", f)
      sheet.style.opacity = String(ease(range(openness, 0.85, 0.98)))
    })
  }
  const timelines = new Map([
      [intro, renderIntro],
      [office, renderOffice],
      [cases, renderCases],
      [evidence, renderEvidence],
      [archive, renderArchive]
    ]),
    last = new Map()
  function render(
    y = smoother ? smoother.scrollTop() : window.scrollY,
    pinned = !!smoother
  ) {
    scheduled = false
    if (!Number.isFinite(y) || y === renderedY) return
    renderedY = y
    for (const [el, m] of layout) {
      const relative = y - m.top,
        offset = clamp(relative, 0, m.travel)
      if (pinned && m.travel > 0 && m.pin !== offset) {
        m.stage.style.transform = "translate3d(0," + offset + "px,0)"
        m.pin = offset
      }
      const draw = timelines.get(el)
      if (draw) {
        const p = clamp(relative / Math.max(1, m.travel))
        if (last.get(el) !== p) {
          draw(p)
          last.set(el, p)
        }
      }
    }
  }
  function requestRender() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(() => render())
    }
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!smoother) requestRender()
    },
    { passive: true }
  )
  window.addEventListener("resize", resize, { passive: true })
  resize()
  if (
    !reduced &&
    window.gsap &&
    window.ScrollTrigger &&
    window.ScrollSmoother
  ) {
    gsap.registerPlugin(ScrollTrigger, ScrollSmoother)
    if (ScrollTrigger.isTouch !== 1) {
      try {
        root.classList.add("smoothing")
        smoother = ScrollSmoother.create({
          smooth: 2,
          effects: true,
          wholePixels: false,
          onUpdate: (self) => render(self.scrollTop(), true)
        })
        measure()
        ScrollTrigger.refresh()
        requestRender()
        ScrollTrigger.addEventListener("refresh", () => {
          measure()
          requestRender()
        })
      } catch (error) {
        console.warn("Плавная прокрутка недоступна:", error)
        smoother?.kill()
        smoother = null
        root.classList.remove("smoothing")
        sections.forEach((el) =>
          el.firstElementChild.style.removeProperty("transform")
        )
        measure()
        requestRender()
      }
    }
  }
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const target = $(a.getAttribute("href"))
      if (smoother && target) {
        e.preventDefault()
        smoother.scrollTo(target, true, "top top")
        history.replaceState(null, "", a.getAttribute("href"))
      }
    })
  )
  const subscribe = $("#subscribe")
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) =>
          subscribe.classList.toggle("in-view", entry.isIntersecting)
        ),
      { threshold: 0.05 }
    ).observe(subscribe)
  else subscribe.classList.add("in-view")
  const dialog = $("#email-dialog"),
    form = $("#email-form"),
    status = $(".form-status", form)
  $$("[data-subscribe]").forEach((b) =>
    b.addEventListener("click", () => {
      status.textContent = ""
      dialog.showModal()
      $("#email").focus()
    })
  )
  $(".close", dialog).addEventListener("click", () => dialog.close())
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect()
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close()
    }
  })
  form.addEventListener("submit", async (e) => {
    e.preventDefault()
    const endpoint = window.CONTRARIUM_FORM_ENDPOINT || form.action
    const submit = $("button[type=submit]", form)
    if (
      !endpoint ||
      !/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(endpoint)
    ) {
      status.textContent = "Не удалось отправить заявку. Попробуйте позже."
      return
    }
    if (location.protocol === "file:") {
      status.textContent = "Для отправки откройте сайт через HTTP или HTTPS."
      return
    }
    if (submit.disabled || !form.reportValidity()) return
    submit.disabled = true
    status.textContent = "Отправляем…"
    try {
      const data = new FormData(form)
      const params = new URLSearchParams(location.search)
      for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
        if (params.get(key)) data.set(key, params.get(key))
      }
      const result = await fetch(endpoint, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" }
      })
      if (!result.ok) throw Error("submit")
      status.textContent = "Спасибо! Заявка отправлена."
      form.reset()
      // Метрика получает только событие, без адреса почты.
      try {
        if (typeof window.ym === "function") window.ym(115283996, "reachGoal", "email_submit")
      } catch { /* Отправка формы уже успешна. */ }
    } catch {
      status.textContent = "Не удалось отправить. Попробуйте ещё раз позже."
    } finally {
      submit.disabled = false
    }
  })
  let faqRefresh = false
  $$(".faq details").forEach((d) =>
    d.addEventListener("toggle", () => {
      if (d.open)
        $$(".faq details")
          .filter((x) => x !== d)
          .forEach((x) => (x.open = false))
      if (!faqRefresh) {
        faqRefresh = true
        requestAnimationFrame(() => {
          faqRefresh = false
          measure()
          if (smoother) ScrollTrigger.refresh()
          requestRender()
        })
      }
    })
  )
})()
