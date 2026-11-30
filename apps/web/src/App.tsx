
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('Проверяем сервер...')

  useEffect(() => {
    const controller = new AbortController()

    async function checkServer() {
      try {
        const response = await fetch('/api/health/db', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const data = await response.json()

        if (!controller.signal.aborted) {
          if (data.status === 'ok' && data.database === 'connected') {
            setMessage('React → ASP.NET Core → PostgreSQL: подключено!')
          } else {
            setMessage('Сервер ответил, но база недоступна')
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setMessage('Ошибка подключения к серверу')
        }
      }
    }

    void checkServer()

    return () => controller.abort()
  }, [])

  return (
    <main>
      <h1>EduBot LMS</h1>
      <p>Образовательная платформа по робототехнике</p>
      <h2>{message}</h2>
    </main>
  )
}

export default App
