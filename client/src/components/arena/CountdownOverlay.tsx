import { useEffect, useState } from "react"

interface CountdownOverlayProps {
    count: number
}

const CountdownOverlay = ({ count }: CountdownOverlayProps) => {
    const [display, setDisplay] = useState<string | number>(count)

    useEffect(() => {
        if (count > 0) {
            setDisplay(count)
        } else if (count === 0) {
            setDisplay("GO!")
        }
    }, [count])

    // Hide when count goes below 0 (handled by parent usually, but just in case)
    if (count < 0) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none">
            <div 
                key={display} // Force re-render animation on change
                className="text-9xl font-bold font-mono text-primary animate-countdown-pop drop-shadow-[0_0_30px_rgba(57,224,121,0.5)]"
            >
                {display}
            </div>
        </div>
    )
}

export default CountdownOverlay
