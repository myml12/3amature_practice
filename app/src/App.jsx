import { useState, useEffect, useMemo } from 'react'
import './App.css'

const CATEGORIES = [
  { id: 'engineering', name: '工学', sets: 8, imgBase: '/img/t/' },
  { id: 'law', name: '法規', sets: 10, imgBase: '' },
]

/** Fisher–Yates で配列をシャッフル（参照コードと同じく表示順をランダムに） */
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 各問の選択肢の表示順と正答の表示インデックス。正答は常に select[0]（参照: MN2 showQuestion） */
function buildShuffleState(questions) {
  return questions.map((q) => {
    if (!q.select?.length) return { order: [], correctIndex: -1 }
    const order = shuffle(q.select.map((_, i) => i))
    const correctIndex = order.indexOf(0)
    return { order, correctIndex }
  })
}

function App() {
  const [category, setCategory] = useState(null)
  const [setNumber, setSetNumber] = useState(1)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [record, setRecord] = useState({ good: 0, bad: 0 })

  const shuffleState = useMemo(
    () => (questions.length ? buildShuffleState(questions) : []),
    [questions]
  )

  useEffect(() => {
    if (!category) return
    setLoading(true)
    setQuestions([])
    setCurrentIndex(0)
    setSelectedChoice(null)
    setAnswered(false)
    setRecord({ good: 0, bad: 0 })
    fetch(`/${category.id}/${setNumber}.json`)
      .then((r) => r.json())
      .then((data) => {
        setQuestions(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [category, setNumber])

  const current = questions[currentIndex]
  const shuffleForQuestion = shuffleState[currentIndex]
  const imgBase = category ? CATEGORIES.find((c) => c.id === category.id)?.imgBase ?? '' : ''
  const correctDisplayIndex = shuffleForQuestion?.correctIndex ?? -1
  const isCorrect = answered && selectedChoice === correctDisplayIndex
  const isLastQuestion = currentIndex === questions.length - 1
  const showResultScreen = currentIndex >= questions.length

  if (!category) {
    return (
      <div className="app shell">
        <h1>問題集</h1>
        <p className="subtitle">カテゴリとセットを選んでください</p>
        <div className="category-list">
          {CATEGORIES.map((c) => (
            <div key={c.id} className="category">
              <h2>{c.name}</h2>
              <div className="set-buttons">
                {Array.from({ length: c.sets }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    className="set-btn"
                    onClick={() => {
                      setCategory(c)
                      setSetNumber(n)
                    }}
                  >
                    第{n}回
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="app shell">
        <p>読み込み中...</p>
      </div>
    )
  }

  if (!questions.length) {
    return (
      <div className="app shell">
        <p>問題がありません。</p>
        <button onClick={() => setCategory(null)}>戻る</button>
      </div>
    )
  }

  const handleSubmit = () => {
    if (selectedChoice === null || answered) return
    setAnswered(true)
    const correct = selectedChoice === correctDisplayIndex
    setRecord((r) => ({ good: r.good + (correct ? 1 : 0), bad: r.bad + (correct ? 0 : 1) }))
  }

  const goNext = () => {
    setCurrentIndex((i) => i + 1)
    setSelectedChoice(null)
    setAnswered(false)
  }

  const goPrev = () => {
    setCurrentIndex((i) => i - 1)
    setSelectedChoice(null)
    setAnswered(false)
  }

  // 結果発表画面（「結果を見る」で currentIndex >= length になったとき）
  if (showResultScreen) {
    return (
      <div className="app shell quiz">
        <div className="result-card">
          <h2>結果発表</h2>
          <p className="result-line">正答数: <strong>{record.good}</strong></p>
          <p className="result-line">誤答数: <strong>{record.bad}</strong></p>
          <p className="result-total">全 {questions.length} 問中 {record.good} 問正解</p>
          <button type="button" className="nav-btn result-back" onClick={() => setCategory(null)}>
            一覧に戻る
          </button>
        </div>
      </div>
    )
  }

  const displayOrder = shuffleForQuestion?.order ?? []
  const orderedSelect = displayOrder.map((idx) => current.select[idx])

  return (
    <div className="app shell quiz">
      <header className="quiz-header">
        <button type="button" className="back-btn" onClick={() => setCategory(null)}>
          ← 一覧
        </button>
        <span className="progress">
          {currentIndex + 1} / {questions.length}
          {answered && (
            <span className="record-inline">（正答: {record.good} / 誤答: {record.bad}）</span>
          )}
        </span>
      </header>

      <article className="question-card">
        <div className="question-text">
          {current.text.split('\n').map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        {current.img?.length > 0 && (
          <div className="question-images">
            {current.img.map((src) => (
              <img
                key={src}
                src={imgBase + src}
                alt=""
                className="question-img"
              />
            ))}
          </div>
        )}
        {current.select?.length > 0 && (
          <>
            <ul className="choices">
              {orderedSelect.map((label, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={`choice-btn ${selectedChoice === i ? 'selected' : ''} ${
                      answered
                        ? i === correctDisplayIndex
                          ? 'correct'
                          : selectedChoice === i
                            ? 'wrong'
                            : ''
                        : ''
                    }`}
                    onClick={() => !answered && setSelectedChoice(i)}
                    disabled={answered}
                  >
                    <span className="choice-mark">{String.fromCharCode(0x2460 + i)}</span>
                    {label}
                  </button>
                </li>
              ))}
            </ul>
            {answered && (
              <div className={`answer-message ${isCorrect ? 'correct' : 'wrong'}`}>
                {isCorrect ? '正解です。' : `不正解です。正しい答えは ${correctDisplayIndex + 1} 番です。`}
              </div>
            )}
          </>
        )}
      </article>

      <nav className="quiz-nav">
        <button
          type="button"
          className="nav-btn"
          disabled={currentIndex === 0}
          onClick={goPrev}
        >
          前へ
        </button>
        {!answered ? (
          <button
            type="button"
            className="nav-btn submit-btn"
            disabled={selectedChoice === null}
            onClick={handleSubmit}
          >
            答える
          </button>
        ) : (
          <button
            type="button"
            className="nav-btn"
            disabled={isLastQuestion}
            onClick={goNext}
          >
            {isLastQuestion ? '結果を見る' : '次へ'}
          </button>
        )}
      </nav>
    </div>
  )
}

export default App
