import { LoadingManager } from 'three'
import { assetUrl } from '../../../src/utils/assetUrl'

// Reuse the desk loaders, substituting smaller models only in this GLTFLoader.
// The map keys include the same bucket or local prefix as the original URLs.
export function compactModels() {
    const models = import.meta.glob<string>('../club/assets/mobile/**/*.glb', {
        eager: true, query: '?url', import: 'default',
    })
    const urls = new Map<string, string>()
    for (const [file, url] of Object.entries(models)) {
        urls.set(assetUrl(file.slice('../club/assets/mobile/'.length)), url)
    }
    return new LoadingManager().setURLModifier(url => urls.get(url) ?? url)
}
