export function isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.matchMedia('(pointer: coarse)').matches ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function setupMobile(): void {
    if (isMobileDevice()) document.documentElement.classList.add('is-mobile')
}

type VisualArea = Pick<VisualViewport, 'width' | 'height' | 'offsetLeft' | 'offsetTop' | 'scale'>

// An on-screen keyboard shortens the visible area. During a rotation WebKit
// can also report the *old* visible area after the layout has already turned.
// Check the scaled width so pinch zoom isn't mistaken for a stale measurement.
export function visibleArea(w: number, h: number, view?: VisualArea | null) {
    const visual = view && view.width > 0 && view.height > 0 &&
        Math.abs(view.width * view.scale - w) <= 24 && view.height * view.scale <= h + 24 ? view : null
    return {
        width: Math.max(1, Math.round(visual?.width ?? w)),
        height: Math.max(1, Math.round(visual?.height ?? h)),
        left: visual?.offsetLeft ?? 0,
        top: visual?.offsetTop ?? 0,
    }
}

export function viewport() {
    return visibleArea(window.innerWidth, window.innerHeight, window.visualViewport)
}

// A landscape keyboard can leave under 200px for the site. Frame a band
// across the middle of the tube and fit the PTY to those same visible rows.
export function terminalBand(width: number, height: number) {
    if (height >= 330) return 1
    return Math.max(.5, Math.min(1, 2.25 * height / width))
}
