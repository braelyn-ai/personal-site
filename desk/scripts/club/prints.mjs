// Resize only the public blog covers used on the walls. No EXIF or route data.
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const photos = {
    berlin: 'berghain2.JPG',
    rides: 'rides/japan-izu-fuji-venus-line/07.jpg',
    urbex: 'urbex/pacific-steel/31.jpg',
    wall: 'urbex/ferry-point/14.jpg',
}

for (const [name, source] of Object.entries(photos)) {
    await sharp('../blog/assets/' + source).rotate().resize(800).webp({quality: 84})
        .toFile('dev/src/club/assets/' + name + '.webp')
}

// The first sheet is readable immediately, even when a preview origin
// cannot reach the feed. Online visits refresh it from the blog.
const posts = JSON.parse(await readFile('../blog/posts.json', 'utf8'))
const recent = posts.slice(0, 5).map(({ title, slug, date }) => ({ title, slug, date }))
await writeFile('dev/src/meshes/recentPosts.json', JSON.stringify(recent, null, 2) + '\n')
