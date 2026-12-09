// Screen recordings: play only while on screen, never with reduced motion,
// and drive the app tabs on the home page.
(function () {
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  var videos = [].slice.call(document.querySelectorAll('video.clip'))

  if (reduced) {
    videos.forEach(function (v) {
      v.removeAttribute('autoplay')
      v.pause()
      v.controls = true
    })
  }

  function visible(v) {
    return !v.closest('[hidden]')
  }

  function play(v) {
    if (reduced || !visible(v)) return
    var p = v.play()
    if (p && p.catch) p.catch(function () {})
  }

  var onScreen = new Map()
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        onScreen.set(e.target, e.isIntersecting)
        if (e.isIntersecting) play(e.target)
        else e.target.pause()
      })
    }, { threshold: 0.3 })
    videos.forEach(function (v) { io.observe(v) })
  } else {
    videos.forEach(play)
  }

  // Tabs: one recording at a time, moving on to the next when it ends.
  var tabs = [].slice.call(document.querySelectorAll('[role=tab]'))
  if (!tabs.length) return
  var raf = 0

  function progress(tab, v) {
    cancelAnimationFrame(raf)
    var bar = tab.querySelector('.prog')
    tabs.forEach(function (t) { var b = t.querySelector('.prog'); if (b) b.style.transform = 'scaleX(0)' })
    if (!bar || reduced) return
    ;(function step() {
      if (v.duration) bar.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration) + ')'
      raf = requestAnimationFrame(step)
    })()
  }

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab
      var panel = document.getElementById(t.getAttribute('aria-controls'))
      t.setAttribute('aria-selected', on ? 'true' : 'false')
      t.tabIndex = on ? 0 : -1
      panel.hidden = !on
      var v = panel.querySelector('video')
      if (!on && v) v.pause()
    })
    if (focus) tab.focus()
    var v = document.getElementById(tab.getAttribute('aria-controls')).querySelector('video')
    if (!v) return
    v.currentTime = 0
    progress(tab, v)
    if (onScreen.get(v) !== false) play(v)
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t) })
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
      if (!d) return
      e.preventDefault()
      select(tabs[(i + d + tabs.length) % tabs.length], true)
    })
    var v = document.getElementById(t.getAttribute('aria-controls')).querySelector('video')
    if (v) v.addEventListener('ended', function () { select(tabs[(i + 1) % tabs.length]) })
  })

  var first = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true' })[0] || tabs[0]
  progress(first, document.getElementById(first.getAttribute('aria-controls')).querySelector('video'))
})()
