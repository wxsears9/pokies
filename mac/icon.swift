// Draws the Mac icon (rounded tile with the standard margin) from app/icons/icon.svg: icon.swift SVG OUT.iconset
import AppKit
let svg = NSImage(contentsOfFile: CommandLine.arguments[1])!, out = CommandLine.arguments[2]
for size in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let px = size * scale, k = CGFloat(px) / 1024
        let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
                                   hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
        let tile = NSRect(x: 100 * k, y: 100 * k, width: 824 * k, height: 824 * k)
        NSBezierPath(roundedRect: tile, xRadius: 185 * k, yRadius: 185 * k).addClip()
        svg.draw(in: tile)
        NSGraphicsContext.current!.flushGraphics()
        let name = "icon_\(size)x\(size)\(scale == 2 ? "@2x" : "").png"
        try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out + "/" + name))
    }
}
