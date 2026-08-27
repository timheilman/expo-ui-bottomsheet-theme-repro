# react-native-web `useColorScheme` staleness repro

Minimal repro for [necolas/react-native-web#2848](https://github.com/necolas/react-native-web/issues/2848):
`useColorScheme()`'s subscription effect has no dependency array, so it tears
down and re-subscribes its `matchMedia` change listener on every render
instead of just on mount. When two independent `useColorScheme()` instances
are mounted in the same tree, a `prefers-color-scheme` change event
dispatched to one instance's listener can be interrupted mid-dispatch by the
other instance's re-render-driven cleanup/resubscribe cycle — per DOM
semantics, a listener removed during dispatch never receives that in-flight
event, stranding that instance's state stale until some later, unrelated
re-render happens to catch it up.

This repro was originally built to isolate a stale-background bug observed
in `@expo/ui`'s web `BottomSheet` (which calls `useColorScheme()`
internally to pick its own background). Bisection found `BottomSheet`
itself isn't special — it's just an ordinary consumer of the buggy hook.
The necessary ingredient is a **second, independent `useColorScheme()`
subscriber** elsewhere in the tree (here, `ThemeProvider`) — an entirely
ordinary situation in any non-trivial app. A single subscriber alone never
reproduced it.

See the comment at the top of `App.js` for exact repro steps.

```
npm install
npm run web
```
