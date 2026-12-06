import { ChangeEvent } from "react"
import { PiCaretDownBold } from "react-icons/pi"

interface SelectProps {
    onChange: (e: ChangeEvent<HTMLSelectElement>) => void
    value: string
    options: string[]
    title: string
}

function Select({ onChange, value, options, title }: SelectProps) {
    return (
        <div className="relative w-full">
            <label className="mb-1.5 block text-xs font-mono font-bold uppercase tracking-wider text-zinc-700">{title}</label>
            <select
                className="w-full appearance-none rounded-lg border-2 border-zinc-900 bg-white px-3.5 py-2 text-sm font-medium text-zinc-950 outline-none shadow-[2px_2px_0px_#18181B]"
                value={value}
                onChange={onChange}
            >
                {options.sort().map((option) => {
                    const value = option
                    const name =
                        option.charAt(0).toUpperCase() + option.slice(1)

                    return (
                        <option key={name} value={value}>
                            {name}
                        </option>
                    )
                })}
            </select>
            <PiCaretDownBold
                size={15}
                className="pointer-events-none absolute bottom-3 right-3.5 z-10 text-zinc-900"
            />
        </div>
    )
}

export default Select
