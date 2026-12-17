const glyph={
  volume:'<path d="M3 9h4l5-4v14l-5-4H3z M16 8.1c2 2 2 5.8 0 7.8 M18.9 5a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6"/>',
  camera:'<path d="M4 7h3l1.7-2.7h6.6L17 7h3a1.8 1.8 0 0 1 2 2v8.6a1.8 1.8 0 0 1-2 2H4a1.8 1.8 0 0 1-2-2V9a1.8 1.8 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4.2"/>',
  menu:'<path d="M3 6.3h18 M3 12h18 M3 17.7h18"/>',
  pause:'<path d="M7 5v14m10-14v14" stroke-width="3.1"/>',
  map:'<path d="m2.5 5.7 6-2.4 7 2.4 6-2.4v15l-6 2.4-7-2.4-6 2.4z M8.5 3.3v15m7-12.6v15"/>',
  fullscreen:'<path d="M3 9V4h5M3 15v5h5M21 9V4h-5M21 15v5h-5"/>',
  normal:'<path d="M9 4v5H4m5 11v-5H4M15 4v5h5m-5 11v-5h5"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  play:'<path fill="currentColor" d="m6.5 4 13.8 8-13.8 8z"/>',
  key:'<rect x="1.7" y="5.7" width="20.6" height="12.6" rx="2"/><path d="M5.5 9h.5m3.5 0h.5m3.5 0h.5m3.5 0h.5M5.5 12h.5m3.5 0h.5m3.5 0h.5m3.5 0h.5M8 15h8"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  shutter:'<circle cx="12" cy="12" r="9.8"/><path d="m12 8 8.5-.2m-6.4-4.9-4.7 8.2M4 6.2l5 8.6M3.4 16h9.9M10 21.1l4.6-8M20 18l-5-8.7"/>',
  mouse:'<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 1.5v8M5 10h14"/>',
  download:'<path d="M4 16v4h16v-4M12 3v12m-4-4 4 4 4-4"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  check:'<path d="m4 12 5.4 5.6L21 6"/>',
  up:'<path d="m4 15 8-8 8 8"/>',
  down:'<path d="m4 9 8 8 8-8"/>',
}
export function icon(id){
  return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round" fill="none">'+glyph[id]+'</svg>'
}
// Engraved mask shared by the HUD, map compass and pause screen.
export const crest=`<svg class="crest" viewBox="0 0 82 82" fill="none" aria-hidden="true">
 <g stroke="currentColor" stroke-width="1.2" opacity=".85">
  <path d="M10.6 31.4A31.8 31.8 0 0 0 32 71.5M71.4 31.4A31.8 31.8 0 0 1 50 71.5M24 14.3a32 32 0 0 1 34 0"/>
  <path d="m3.2 24.6 1.4 18.9 15.2 20.8M78.8 24.6l-1.4 18.9-15.2 20.8M30 64l11 12.9L52 64"/>
 </g>
 <path d="M41 3.1l3.7 9.6L41 18.2l-3.7-5.5z" fill="currentColor"/>
 <path d="M41 15 66 40 41 71 16 40Z" fill="#0e2025" fill-opacity=".68"/>
 <g fill="currentColor">
  <path id="ear" d="M5 11 27 24l8 9-4 2-9-7 5 10-9-3zM9 31l13 8 5 11-6-5 4 11-10-10zM28 23l10 7-2-11 5-7v42l-3-6-1-11z"/>
  <use href="#ear" transform="translate(82 0) scale(-1 1)"/>
  <path d="M23.8 32.3 37 40l-1 6-6.5-4.4zM58.2 32.3 45 40l1 6 6.5-4.4zM28 45l10 10h6l10-10-4 12-9 9-9-9z"/>
 </g>
 <path fill="#4afaff" d="m26.2 38 10.4 7.2 1.6 4.9-8.7-5.6zM55.8 38l-10.4 7.2-1.6 4.9 8.7-5.6z"/>
 <path fill="#0f2327" d="M36 56h10l-5 6z"/>
</svg>`
export const gem=`<svg viewBox="0 0 32 36" class="gem" aria-hidden="true" fill="none" stroke="currentColor"><path d="M16 2 29.4 18 16 34 2.6 18Z" stroke-width="1.6"/><path fill="currentColor" stroke="none" d="m16 8 2.6 7.7 6.2 2.3-6.2 2.4L16 28l-2.6-7.6L7.2 18l6.2-2.3z"/><path d="M16 0v5m0 26v5M0 18h5m22 0h5"/></svg>`
const forms=[
  // Leaping quadruped
  '<path d="m1 15 9 5 10 .8 7.8-3.1 7.2-1.1 9-6.3-2.6-5L49 10l4.3-1-1.6 3.6 7.3 4.7-3 3.5-7.3-1-3.1 3.5-7.7 2.6 4.7-4.6-10.1 4.2-7.8-.9-6.4 6.5-8.6-.3-5.1 3.7H1l6.5-7.4 7.3-.2 3.5-4.6L9 22z"/><path d="m26 25-3.1 6.8 3.5 3.6-8.8-.8 1.9-2.3zm12.9 2 6.8-3 6.3.4 6.3 7-3.9-.4-4.7-3.6-7.6 3.1-7.1-.6-3-3.8 6.2 1.9zm-4.8 4.5 7.2 1.1-2.3 2.8-7.6-1.7-2.5-6.3z"/>',
  // Mechanical talons gripping a fractured ridge
  '<path d="M4 34 19 17l6 5L40 4l12 15-6-3-6-5-4 10-4-1-6 9-7-6-7 10z"/><path d="M15 37 32 21l-6 11-5 5zm11 0 14-17-5 11-3 6zm9 0 11-14-3 11-2 3zM43 37l7-9 3-7 3 6-4 6z"/>',
  // Articulated wing pair
  '<path d="m30 14 3-5-3 21-4-6-4.4 5.3-3.1-2.3 4.4-7.4-7.1 5-4.1-2.1 7.6-6.7-10 4.1-3.2-3.4 11.1-4.7-13.1 1.8L1 6l18.2 3.4L29 19zM30 14l-3-5 3 21 4-6 4.4 5.3 3.1-2.3-4.4-7.4 7.1 5 4.1-2.1-7.6-6.7 10 4.1 3.2-3.4-11.1-4.7 13.1 1.8L59 6 40.8 9.4 31 19zM30 26l5 6-5 6-5-6z"/>',
  // Armored mask
  '<path fill-rule="evenodd" d="m5 5 14 7 11-7 11 7 14-7-8 14-5 10-12 10-12-10-5-10zm12 12 4 8 7 1-3-6zm26 0-4 8-7 1 3-6zM30 9l-3 8 3 6 3-6zm-4 20 4 5 4-5z"/><path d="M6 15 18 29l-9-4 5 7 9 4-10-1-9-13 6 2zm48 0L42 29l9-4-5 7-9 4 10-1 9-13-6 2z"/>'
]
export function emblem(i){
  return '<svg class="beast-mark" aria-hidden="true" fill="currentColor" viewBox="0 0 60 42">'+forms[i]+'</svg>'
}
