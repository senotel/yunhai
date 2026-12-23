// A picture is a backdrop plus a few 3D objects: "😱 50 88 40; 📱 74 60 16 -12" = object, x, base y, width (all % of the picture), turn in degrees.
// Add "f" at the end to mirror an object. Later objects sit in front.
export const code = e => [...e].map(c => c.codePointAt(0).toString(16).padStart(4, '0')).join('-');
export const objects = o => o.split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const [e, x, y, w, r, f] = s.split(/\s+/);
  return { e, x: +x, y: +y, w: +w, r: r === 'f' ? 0 : +(r || 0), f: r === 'f' || f === 'f' };
});
export const sceneHTML = (pic, src, alt = '') => `<div class="scene bg-${pic.b}" role="img" aria-label="${alt.replace(/"/g, '&quot;')}">${objects(pic.o).map(i =>
  `<img src="${src(i.e)}" alt="" style="left:${i.x}%;bottom:${100 - i.y}%;width:${i.w}%;transform:translateX(-50%) rotate(${i.r}deg)${i.f ? ' scaleX(-1)' : ''}">`).join('')}</div>`;
export const BACKDROPS = ['room', 'kitchen', 'office', 'shop', 'teahouse', 'school', 'hospital', 'street', 'park', 'mountain', 'sea', 'snow', 'rain', 'night', 'stage', 'station'];
