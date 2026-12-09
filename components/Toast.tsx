import { createContext, useContext, useState, useRef, ReactNode } from 'react'
import { Animated, Text, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { COLORS } from '../constants'

// Brief, non-blocking confirmation for things that worked (saved, added, etc.) —
// the tier-2 case from the 2026-12-09 dialog redesign: a popup is the wrong tool
// for "this succeeded," since it forces a tap just to acknowledge good news.

type ToastContextType = {
  toast: (message: string) => void
}

const ToastContext = createContext<ToastContextType>({} as ToastContextType)

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  const [message, setMessage] = useState('')
  const opacity = useRef(new Animated.Value(0)).current
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toast = (msg: string) => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    setMessage(msg)
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start()
    hideTimer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMessage(''))
    }, 2200)
  }

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {!!message && (
        <Animated.View
          pointerEvents="none"
          style={[styles.wrap, { opacity, bottom: insets.bottom + 24 }]}
        >
          <Text style={styles.text}>{message}</Text>
        </Animated.View>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute', left: 24, right: 24, alignSelf: 'center',
    backgroundColor: COLORS.navy, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  text: { color: COLORS.white, fontSize: 14, fontWeight: '700', textAlign: 'center' },
})
