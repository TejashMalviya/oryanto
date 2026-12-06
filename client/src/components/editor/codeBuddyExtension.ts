import { Extension, StateEffect, StateField } from "@codemirror/state"
import { Decoration, EditorView, WidgetType, keymap } from "@codemirror/view"

// State effect to set/clear a suggestion
export const setSuggestion = StateEffect.define<string | null>()

// The state field that stores the current suggestion
export const suggestionField = StateField.define<string | null>({
    create() {
        return null
    },
    update(value, tr) {
        // Clear suggestion on document changes
        if (tr.docChanged) {
            return null
        }
        
        // Update suggestion based on effects
        for (let e of tr.effects) {
            if (e.is(setSuggestion)) {
                return e.value
            }
        }
        
        return value
    }
})

// Widget for rendering the ghost text
class GhostTextWidget extends WidgetType {
    constructor(readonly text: string) {
        super()
    }

    eq(other: GhostTextWidget) {
        return other.text === this.text
    }

    toDOM() {
        const span = document.createElement("span")
        span.textContent = this.text
        span.style.color = "#888"
        span.style.fontStyle = "italic"
        span.style.opacity = "0.6"
        span.style.pointerEvents = "none"
        span.className = "cm-ghostText"
        return span
    }
}

// Computes decorations to display the widget if there is a suggestion
const suggestionDecorations = EditorView.decorations.compute(
    [suggestionField, "selection"],
    (state) => {
        const suggestion = state.field(suggestionField)
        if (!suggestion) return Decoration.none

        const { head } = state.selection.main
        return Decoration.set([
            Decoration.widget({
                widget: new GhostTextWidget(suggestion),
                side: 1
            }).range(head)
        ])
    }
)

// Keymap for tab and escape
const suggestionKeymap = keymap.of([
    {
        key: "Tab",
        run: (view) => {
            const suggestion = view.state.field(suggestionField)
            if (suggestion) {
                const { head } = view.state.selection.main
                view.dispatch({
                    changes: { from: head, insert: suggestion },
                    selection: { anchor: head + suggestion.length },
                    effects: setSuggestion.of(null)
                })
                return true
            }
            return false
        }
    },
    {
        key: "Escape",
        run: (view) => {
            const suggestion = view.state.field(suggestionField)
            if (suggestion) {
                view.dispatch({
                    effects: setSuggestion.of(null)
                })
                return true
            }
            return false
        }
    }
])

// The main extension function
export function codeBuddyGhostText(): Extension {
    return [
        suggestionField,
        suggestionDecorations,
        suggestionKeymap
    ]
}
