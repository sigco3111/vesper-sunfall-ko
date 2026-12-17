// A local copy embeds its streams. The public edition streams the same
// compressed bytes from the game's origin while the opening scene builds.
export async function expand(packed){
  const file=typeof packed==='string'?await fetch(packed):new Blob([packed])
  if(file.ok===false)throw Error('Unable to load the landscape')
  const source=file.body||file.stream()
  const stream=source.pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
