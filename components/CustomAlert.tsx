import { createContext, useContext, useState, ReactNode } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable } from 'react-native'
import { COLORS } from '../constants'

// Replaces the native Alert.alert() across the app — reported 2026-12-09 that the
// system dialogs "look very poor" and don't match the rest of the app's design.
// alert()'s signature deliberately mirrors Alert.alert(title, message, buttons)
// exactly, so migrating a call site is a mechanical `Alert.alert(` → `alert(`
// swap, not a rewrite.

export type AlertButton = {
  text: string
  style?: 'default' | 'cancel' | 'destructive'
  onPress?: () => void
}

type AlertState = { title: string; message?: string; buttons: AlertButton[] } | null

type AlertContextType = {
  alert: (title: string, message?: string, buttons?: AlertButton[]) => void
}

const AlertContext = createContext<AlertContextType>({} as AlertContextType)

export function AlertProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AlertState>(null)

  const alert = (title: string, message?: string, buttons: AlertButton[] = [{ text: 'OK' }]) => {
    setState({ title, message, buttons })
  }

  // Dismiss first, then fire the handler — if onPress itself opens another
  // alert/modal, this avoids a visual overlap between the two.
  const handlePress = (btn: AlertButton) => {
    setState(null)
    if (btn.onPress) setTimeout(btn.onPress, 50)
  }

  const stacked = (state?.buttons.length ?? 0) > 2

  return (
    <AlertContext.Provider value={{ alert }}>
      {children}
      <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => setState(null)}>
        <Pressable style={styles.backdrop} onPress={() => {}}>
          <View style={styles.card}>
            <Text style={styles.title}>{state?.title}</Text>
            {!!state?.message && <Text style={styles.message}>{state.message}</Text>}
            <View style={[styles.buttonRow, stacked && styles.buttonColumn]}>
              {state?.buttons.map((btn, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.button,
                    !stacked && styles.buttonFlex,
                    btn.style === 'destructive' && styles.buttonDestructive,
                    btn.style === 'cancel' && styles.buttonCancel,
                  ]}
                  onPress={() => handlePress(btn)}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.buttonText,
                    btn.style === 'destructive' && styles.buttonTextDestructive,
                    btn.style === 'cancel' && styles.buttonTextCancel,
                  ]}>{btn.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </AlertContext.Provider>
  )
}

export function useAlert() {
  return useContext(AlertContext)
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    backgroundColor: COLORS.white, borderRadius: 18, padding: 22, width: '100%', maxWidth: 340,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 10,
  },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: 6 },
  message: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  buttonRow: { flexDirection: 'row', gap: 10 },
  buttonColumn: { flexDirection: 'column' },
  button: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, backgroundColor: COLORS.navy, alignItems: 'center' },
  buttonFlex: { flex: 1 },
  buttonDestructive: { backgroundColor: COLORS.danger },
  buttonCancel: { backgroundColor: COLORS.border },
  buttonText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  buttonTextDestructive: { color: COLORS.white },
  buttonTextCancel: { color: COLORS.text },
})
