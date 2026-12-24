import templeUrl from './assets/temple.mp3?url'

// A range response, dropped connection or HTML error page can still have
// a 2xx status. Only cue a complete pressing, checked against the asset
// in the build tests. Keep the compressed bytes, not a 5½ minute PCM buffer.
export const templeBytes = 6_731_232

async function download(read: typeof fetch, retry: boolean) {
    const controller = new AbortController()
    const abort = () => controller.abort()
    let idle = setTimeout(abort,8000)
    try {
        const response = await read(templeUrl,{
            signal:controller.signal, cache:retry ? 'reload' : 'default',
        })
        if (response.status !== 200 || !response.body) throw new Error('Temple unavailable')
        const reader = response.body.getReader()
        const chunks: BlobPart[] = []
        let size = 0
        while (true) {
            const { value, done } = await reader.read()
            if (done) break
            size += value.byteLength
            if (size > templeBytes) throw new Error('Unexpected Temple download')
            chunks.push(value)
            clearTimeout(idle)
            idle = setTimeout(abort,8000)
        }
        if (size !== templeBytes) throw new Error('Incomplete Temple download')
        return new Blob(chunks,{type:'audio/mpeg'})
    } finally {
        clearTimeout(idle)
        controller.abort()
    }
}

// Begin while the visitor walks back to the booth. Retry a broken transfer
// once, bypassing any partial response cached by the browser.
export async function fetchTemple(read = fetch) {
    try { return await download(read,false) }
    catch { return download(read,true) }
}

// Some WebKit media backends read the wrong range of a large blob URL
// even while currentTime advances normally. In Temple this plays the
// outro around 3:46. Feed WebKit the same bytes inline and leave other
// browsers on the more memory-efficient object URL.
export function templeSource(blob: Blob): string | Promise<string> {
    if (!navigator.vendor?.startsWith('Apple')) return URL.createObjectURL(blob)
    return new Promise((resolve,reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}
