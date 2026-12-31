import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native'

interface PendingRequest {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
}

export default function App(): React.JSX.Element {
  const [url, setUrl] = useState('ws://127.0.0.1:7788')
  const [pairingToken, setPairingToken] = useState('')
  const [status, setStatus] = useState('disconnected')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const socketRef = useRef<WebSocket | null>(null)
  const requestIdRef = useRef(0)
  const pendingRef = useRef(new Map<number, PendingRequest>())

  const connect = (): void => {
    socketRef.current?.close()
    setStatus('connecting')
    setError('')
    const connectUrl = new URL(url.trim())
    if (pairingToken.trim()) {
      connectUrl.searchParams.set('token', pairingToken.trim())
    }
    const socket = new WebSocket(connectUrl.toString())
    socketRef.current = socket
    socket.onopen = (): void => setStatus('connected')
    socket.onerror = (): void => {
      setStatus('error')
      setError('WebSocket connection failed')
    }
    socket.onclose = (): void => setStatus('disconnected')
    socket.onmessage = (event): void => {
      try {
        const response = JSON.parse(String(event.data)) as {
          id?: number
          result?: unknown
          error?: { message?: string }
        }
        if (typeof response.id !== 'number') return
        const pending = pendingRef.current.get(response.id)
        if (!pending) return
        pendingRef.current.delete(response.id)
        if (response.error) {
          pending.reject(new Error(response.error.message || 'Remote RPC error'))
        } else {
          pending.resolve(response.result)
        }
      } catch (parseError) {
        setError(String(parseError))
      }
    }
  }

  const ping = (): void => {
    const socket = socketRef.current
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError('Remote runtime is not connected')
      return
    }
    const id = ++requestIdRef.current
    const promise = new Promise<unknown>((resolve, reject) => {
      pendingRef.current.set(id, { resolve, reject })
    })
    socket.send(
      JSON.stringify({
        jsonrpc: '2.0',
        id,
        method: 'ping',
        params: {}
      })
    )
    void promise
      .then((value) => {
        setResult(JSON.stringify(value, null, 2))
        setError('')
      })
      .catch((requestError) => {
        setError(
          requestError instanceof Error
            ? requestError.message
            : String(requestError)
        )
      })
  }

  const disconnect = (): void => {
    socketRef.current?.close()
    socketRef.current = null
    setStatus('disconnected')
  }

  useEffect(() => {
    return () => socketRef.current?.close()
  }, [])

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      <Text style={styles.title}>Orca mobile companion</Text>
      <Text style={styles.label}>Pairing URL</Text>
      <TextInput
        style={styles.input}
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.label}>Pairing token</Text>
      <TextInput
        style={styles.input}
        value={pairingToken}
        onChangeText={setPairingToken}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={styles.row}>
        <Button title="Connect" onPress={connect} />
        <Button title="Disconnect" onPress={disconnect} />
      </View>
      <Text style={styles.status}>Status: {status}</Text>
      <Button title="Ping remote runtime" onPress={ping} />
      <Text style={styles.label}>Result</Text>
      <Text style={styles.result}>{result || '-'}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    padding: 20,
    gap: 12
  },
  title: {
    color: '#f9fafb',
    fontSize: 24,
    fontWeight: '700'
  },
  label: {
    color: '#d1d5db',
    fontSize: 14
  },
  input: {
    backgroundColor: '#1f2937',
    color: '#f9fafb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  row: {
    flexDirection: 'row',
    gap: 12
  },
  status: {
    color: '#93c5fd'
  },
  result: {
    color: '#f9fafb',
    fontFamily: 'monospace',
    minHeight: 80
  },
  error: {
    color: '#f87171'
  }
})
