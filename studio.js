(() => {
  const $ = (selector) => document.querySelector(selector)
  const research = $('#research')
  if (research) {
    const note = $('#explanation')
    function showDefinition(open) {
      research.setAttribute('aria-expanded', String(open))
      note.setAttribute('aria-hidden', String(!open))
      note.inert = !open
    }
    research.addEventListener('click', () => showDefinition(note.getAttribute('aria-hidden') === 'true'))
    research.addEventListener('keydown', event => {
      if (event.key === 'Escape') showDefinition(false)
    })
  }

  if ($('[data-demo]')) {
    const bars = [...document.querySelectorAll('.bar')]
    let delay = 0
    function schedule(hours) {
      delay = hours
      bars[0].style.setProperty('--length', 2 + hours)
      bars[0].textContent = (2 + hours) + 'h'
      bars[1].style.setProperty('--start', 2 + hours)
      bars[2].style.setProperty('--start', 5 + hours)
      $('.result span').textContent = hours ? '周、方的任务顺延 ' + hours + 'h' : '3 人协作 · 按顺序执行'
      $('.result strong').textContent = (16 + hours) + ':00 完成'
      $('#later').disabled = hours >= 3
      $('#reset').disabled = hours === 0
    }
    $('#later').addEventListener('click', () => schedule(Math.min(delay + 1, 3)))
    $('#reset').addEventListener('click', () => schedule(0))
    schedule(0)
  }

  const notes = $('#notes')
  if (notes && $('#search')) {
    const rows = [...document.querySelectorAll('.note')]
    const search = $('#search')
    function refresh() {
      const terms = search.value.trim().toLowerCase().split(/\s+/)
      let matches = 0
      rows.forEach(row => {
        const included = terms.every(term => row.dataset.search.toLowerCase().includes(term))
        row.hidden = !included
        if (included) matches++
      })
      $('.empty').hidden = matches !== 0
    }
    search.addEventListener('input', refresh)
    document.addEventListener('keydown', event => {
      if (event.key === '/' && document.activeElement !== search && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault()
        search.focus()
      }
    })
    window.addEventListener('pageshow', refresh)
    refresh()
  }

  document.addEventListener('DOMContentLoaded', () => {
    const prose = $('.prose')
    if (prose && window.renderMathInElement) {
      renderMathInElement(prose, {throwOnError: false, delimiters: [
        { left:'$$', right:'$$', display:true }, { left:'\\[', right:'\\]', display:true },
        { left:'\\(', right:'\\)', display:false }, { left:'$', right:'$', display:false }
      ]})
    }
  })
})()
