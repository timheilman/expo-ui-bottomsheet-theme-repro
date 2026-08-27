# @expo/ui BottomSheet web theme staleness repro

Minimal repro for a bug in `@expo/ui`'s web `BottomSheet`: its own sheet
background is picked from `useColorScheme()` (black in dark mode, white in
light mode). That background updates correctly **while the sheet is open**
and the color scheme changes. But if the color scheme changes **while the
sheet is closed**, then the sheet is reopened, the sheet's own background is
**stale** — still the pre-toggle color — even though ordinary React content
rendered as `children` re-renders with the correct, current color scheme on
the same reopen.

See the comment at the top of `App.js` for exact repro steps.

```
npm install
npm run web
```
