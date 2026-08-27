import { BottomSheet, Host } from '@expo/ui';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Button, StyleSheet, Text, useColorScheme, View } from 'react-native';

/**
 * Minimal reproduction: @expo/ui's web BottomSheet renders its own sheet
 * background from useColorScheme() (black in dark mode, white in light
 * mode). That background updates correctly while the sheet is OPEN and the
 * color scheme changes. But if the color scheme changes while the sheet is
 * CLOSED, then the sheet is reopened, the sheet's own background is stale
 * (still the pre-toggle color), even though ordinary React content
 * rendered as `children` (the "List content" text below) re-renders with
 * the correct, current color scheme on the very same reopen.
 *
 * Repro steps (web only):
 *  1. `npm run web`.
 *  2. Open Chrome DevTools -> Cmd/Ctrl+Shift+P -> "Rendering" -> set
 *     "Emulate CSS media feature prefers-color-scheme" to "light" (or use
 *     your OS/browser's own dark mode toggle instead).
 *  3. Tap "Open sheet". Toggle prefers-color-scheme a couple of times
 *     while the sheet stays open -- the sheet's own background updates
 *     live and correctly with each toggle.
 *  4. Tap "Close" (or tap the scrim) to dismiss the sheet.
 *  5. Toggle prefers-color-scheme once more while the sheet is closed.
 *  6. Tap "Open sheet" again.
 *
 * Expected: the sheet's background matches the color scheme set in step 5.
 * Actual: the sheet's background matches whatever color scheme was active
 * *before* step 5 -- stale -- while the "List content" text (ordinary
 * React content, not part of @expo/ui) correctly shows the new scheme's
 * text color, producing a mismatch (e.g. dark text on a light sheet
 * background, or vice versa, illegible).
 */
export default function App() {
  const [isPresented, setIsPresented] = useState(false);
  const colorScheme = useColorScheme();

  return (
    <View style={styles.container}>
      <Text style={styles.status}>
        Current color scheme (per useColorScheme()): {String(colorScheme)}
      </Text>
      <Text style={styles.instructions}>
        Toggle "Emulate CSS media feature prefers-color-scheme" in Chrome
        DevTools' Rendering tab (or your OS/browser dark mode setting) while
        this sheet is closed, then reopen it.
      </Text>
      <Button
        onPress={() => {
          setIsPresented(true);
        }}
        title="Open sheet"
      />
      <Host matchContents>
        <BottomSheet
          isPresented={isPresented}
          onDismiss={() => {
            setIsPresented(false);
          }}
        >
          <View style={styles.sheetContent}>
            <Text>
              List content (ordinary React text, re-themes correctly on
              every reopen -- unlike the sheet's own background behind it)
            </Text>
            <Button
              onPress={() => {
                setIsPresented(false);
              }}
              title="Close"
            />
          </View>
        </BottomSheet>
      </Host>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  instructions: {
    maxWidth: 360,
    textAlign: 'center',
  },
  sheetContent: {
    gap: 12,
    padding: 24,
  },
  status: {
    marginBottom: 12,
    textAlign: 'center',
  },
});
