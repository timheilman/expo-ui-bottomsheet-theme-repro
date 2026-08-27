import { BottomSheet, Host } from '@expo/ui';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useMemo, useState } from 'react';
import { Button, StyleSheet, Text, useColorScheme, View } from 'react-native';

/**
 * Minimal reproduction of a react-native-web bug (necolas/react-native-web#2848):
 * useColorScheme()'s subscription effect has no dependency array, so it
 * tears down and re-subscribes its `matchMedia` change listener on every
 * render instead of just on mount. When two independent useColorScheme()
 * instances are mounted in the same tree, a prefers-color-scheme change
 * event dispatched to one instance's listener can be interrupted
 * mid-dispatch by the other instance's re-render-driven
 * cleanup/resubscribe cycle -- per DOM semantics, a listener removed
 * during dispatch never receives that in-flight event, stranding that
 * instance's state stale until some later, unrelated re-render happens to
 * catch it up.
 *
 * This repro was originally built to isolate a stale-background bug in
 * @expo/ui's web BottomSheet (which calls useColorScheme() internally).
 * Bisection found the second, independent useColorScheme() subscriber
 * (below, ThemeProvider) is the necessary ingredient: a single
 * useColorScheme() subscriber alone never reproduced it, but adding a
 * second one always did. BottomSheet itself isn't special -- it's just an
 * ordinary consumer of the buggy hook, so this file's ThemeProvider
 * stands in for "any second component that also calls useColorScheme()",
 * which is an entirely ordinary situation in any non-trivial app.
 *
 * Test criterion: the label inside the sheet is ALWAYS rendered in a
 * fixed, theme-independent color (magenta pill), so it stays legible
 * regardless of what the sheet's own background is doing. Judge ONLY the
 * sheet's background color against the scheme shown at the top -- ignore
 * text entirely.
 *
 * Repro steps (web only):
 *  1. `npm install && npm run web`.
 *  2. Toggle dark/light mode -- the OS/browser setting, or Chrome
 *     DevTools -> Cmd/Ctrl+Shift+P -> "Rendering" -> "Emulate CSS media
 *     feature prefers-color-scheme" (NOT "Enable automatic dark mode",
 *     which is a different, unrelated Chrome feature that force-generates
 *     a dark theme independent of prefers-color-scheme).
 *  3. Tap "Open sheet". Confirm its background matches the current scheme
 *     shown at the top (e.g. light background in light mode).
 *  4. Tap "Close" (or tap the scrim) to dismiss the sheet.
 *  5. Toggle prefers-color-scheme once while the sheet is closed.
 *  6. Tap "Open sheet" again. Check the background color.
 *
 * Expected: the sheet's background matches the color scheme set in step 5.
 * Actual: the sheet's background matches whatever color scheme was active
 * *before* step 5 -- stale. Toggling again while the sheet is OPEN
 * updates it correctly and immediately (the bug is specific to a toggle
 * that happens while closed, then reopening).
 */

const ThemeContext = createContext(null);

function ThemeProvider({ children }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = useMemo(
    () => ({
      background: isDark ? '#111827' : '#f9fafb',
      text: isDark ? '#f9fafb' : '#111827',
    }),
    [isDark],
  );
  return (
    <ThemeContext.Provider value={colors}>{children}</ThemeContext.Provider>
  );
}

function useTheme() {
  return useContext(ThemeContext);
}

function FixedLabel({ children }) {
  return (
    <View style={styles.fixedLabelPill}>
      <Text style={styles.fixedLabelText}>{children}</Text>
    </View>
  );
}

function AppInner() {
  const [isPresented, setIsPresented] = useState(false);
  const colorScheme = useColorScheme();
  const { background: bgColor, text: textColor } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={[styles.status, { color: textColor }]}>
        Current color scheme (per useColorScheme()): {String(colorScheme)}
      </Text>
      <Text style={[styles.instructions, { color: textColor }]}>
        Judge ONLY the background color of the sheet below against the
        scheme shown above. Ignore text legibility/color entirely.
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
            <FixedLabel>
              Judge only the background behind this pill
            </FixedLabel>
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

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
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
  fixedLabelPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'magenta',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fixedLabelText: {
    color: 'magenta',
    fontWeight: 'bold',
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
