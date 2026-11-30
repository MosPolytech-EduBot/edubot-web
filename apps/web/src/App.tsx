
import { useEffect, useState } from 'react'
import './App.css'

type Course = {
  id: number
  title: string
  description: string | null
  lessonCount: number
}

type Lesson = {
  id: number
  title: string
  order: number
}

function App() {
  const [courses, setCourses] = useState<Course[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [lessonsLoading, setLessonsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadCourses() {
      try {
        const response = await fetch('/api/courses', {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error('Ошибка API')

        const data: Course[] = await response.json()

        setCourses(data)
        setSelectedId(data[0]?.id ?? null)
      } catch {
        if (!controller.signal.aborted) {
          setError('Не удалось загрузить курсы')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadCourses()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (selectedId === null) {
      setLessons([])
      return
    }

    const controller = new AbortController()

    async function loadLessons() {
      setLessonsLoading(true)
      setError('')
      setLessons([])

      try {
        const response = await fetch(
          `/api/courses/${selectedId}/lessons`,
          { signal: controller.signal }
        )

        if (!response.ok) throw new Error('Ошибка API')

        const data: Lesson[] = await response.json()
        setLessons(data)
      } catch {
        if (!controller.signal.aborted) {
          setError('Не удалось загрузить уроки')
        }
      } finally {
        if (!controller.signal.aborted) setLessonsLoading(false)
      }
    }

    void loadLessons()
    return () => controller.abort()
  }, [selectedId])

  const selectedCourse = courses.find(c => c.id === selectedId)

  return (
    <div className="page">
      <header className="header">
        <p className="eyebrow">EDUBOT / ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА</p>
        <h1>Курсы робототехники</h1>
        <p>Изучай робототехнику от основ до собственных проектов.</p>
      </header>

      <main className="layout">
        <aside className="panel">
          <h2>Мои курсы</h2>

          {loading && <p>Загружаем курсы...</p>}
          {error && <p className="error">{error}</p>}

          {!loading && courses.length === 0 && (
            <p>Курсов пока нет</p>
          )}

          {courses.map(course => (
            <button
              key={course.id}
              className={`course ${selectedId === course.id ? 'active' : ''}`}
              onClick={() => setSelectedId(course.id)}
            >
              <strong>{course.title}</strong>
              <span>Уроков: {course.lessonCount}</span>
            </button>
          ))}
        </aside>

        <section className="panel content">
          <h2>{selectedCourse?.title ?? 'Выберите курс'}</h2>
          <p>{selectedCourse?.description}</p>

          {selectedCourse && <h3>Программа курса</h3>}

          {lessonsLoading && <p>Загружаем уроки...</p>}

          {!lessonsLoading && selectedCourse && lessons.length === 0 && (
            <p>В этом курсе пока нет уроков.</p>
          )}

          <div className="lesson-list">
            {lessons.map(lesson => (
              <div className="lesson" key={lesson.id}>
                <span className="number">{lesson.order}</span>
                <span>{lesson.title}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
