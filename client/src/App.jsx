import { useState, useEffect } from 'react';
import './App.css';

const PRESETS = [
  {
    label: 'Пример из ТЗ',
    text: 'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.',
  },
  {
    label: 'Встреча без задач',
    text: 'Обсудили общие впечатления от нового дизайна. Всем понравилась цветовая гамма, решили двигаться в этом направлении. На следующем созвоне посмотрим аналитику.',
  },
  {
    label: 'Созвон со сроками',
    text: 'Иван настроит сервер до среды. Мария подготовит презентацию для клиента к утру четверга. Также обсудили переход на новый трекер в следующем месяце.',
  },
];

const LOADING_STEPS = [
  'Читаем расшифровку встречи...',
  'Выделяем ключевые договоренности...',
  'Ищем задачи, ответственных и сроки...',
];

export default function App() {
  const [text, setText] = useState('');
  const [valError, setValError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading) {
      setLoadingStep(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1600);
    return () => clearInterval(interval);
  }, [loading]);

  const handlePreset = (presetText) => {
    setText(presetText);
    setValError('');
    setApiError('');
  };

  const handleAnalyze = async () => {
    setValError('');
    setApiError('');

    if (!text.trim()) {
      setValError('Пожалуйста, вставьте текст встречи — пустое поле отправить нельзя.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка сервера');
      setResult(data);
    } catch (err) {
      setApiError(err.message || 'Не удалось связаться с сервером');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const tasksText =
      result.tasks.length > 0
        ? result.tasks
            .map(
              (t) =>
                `• ${t.assignee ? `${t.assignee} — ` : ''}${t.title}${
                  t.deadline ? ` (до ${t.deadline})` : ''
                }`
            )
            .join('\n')
        : 'На этой встрече конкретные задачи не обсуждались.';

    navigator.clipboard.writeText(`Резюме встречи:\n${result.summary}\n\nЗадачи:\n${tasksText}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="page">
      <div className="wrapper">
        <header className="header">
          <div className="pill">
            <span className="pill-dot" />
            AI Meeting Assistant
          </div>
          <h1>Итоги встречи за пару секунд</h1>
          <p className="subtitle">
            Вставьте текстовую расшифровку разговора, чтобы получить краткое резюме и список задач без лишней воды
          </p>
        </header>

        <div className="grid">
          {/* Левая карточка: Ввод */}
          <section className="card">
            <div className="card-top">
              <span className="section-label">Расшифровка встречи</span>
              <div className="presets">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="chip"
                    onClick={() => handlePreset(p.text)}
                    disabled={loading}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="textarea-wrap">
              <textarea
                rows={9}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (valError) setValError('');
                }}
                placeholder="Вставьте сюда текст разговора или выберите пример выше..."
                className={valError ? 'input-error' : ''}
                disabled={loading}
              />
              {text && !loading && (
                <button
                  type="button"
                  className="clear-btn"
                  onClick={() => {
                    setText('');
                    setValError('');
                  }}
                  title="Очистить поле"
                >
                  ✕
                </button>
              )}
            </div>

            {valError && (
              <div className="val-error">
                <span>⚠️</span> {valError}
              </div>
            )}

            <div className="card-footer">
              <span className="counter">{text.length} симв.</span>
              <button
                type="button"
                className="btn-primary"
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Анализируем...
                  </>
                ) : (
                  'Сформировать итоги'
                )}
              </button>
            </div>
          </section>

          {/* Правая карточка: Результат / Загрузка / Ошибка */}
          <section className="card result-card">
            {loading ? (
              <div className="loading-state">
                <div className="loading-header">
                  <span className="spinner dark" />
                  <span className="loading-step">{LOADING_STEPS[loadingStep]}</span>
                </div>
                <div className="skeleton-group">
                  <div className="skeleton-title" />
                  <div className="skeleton-box lg" />
                </div>
                <div className="skeleton-group">
                  <div className="skeleton-title sm" />
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                </div>
              </div>
            ) : apiError ? (
              <div className="state-center error-state">
                <div className="icon-circle error">!</div>
                <h3>Не удалось обработать текст</h3>
                <p>{apiError}</p>
                <button type="button" className="btn-retry" onClick={handleAnalyze}>
                  setResult(null);
                  ↻ Повторить запрос
                </button>
              </div>
            ) : result ? (
              <div className="result-content fade-in">
                <div className="result-header">
                  <span className="section-label">Результат анализа</span>
                  <button type="button" className="copy-btn" onClick={handleCopy}>
                    {copied ? '✓ Скопировано' : 'Копировать итоги'}
                  </button>
                </div>

                <div className="block">
                  <h2>Резюме встречи</h2>
                  <p className="summary-box">{result.summary}</p>
                </div>

                <div className="block">
                  <h2>
                    Задачи
                    {result.tasks.length > 0 && (
                      <span className="count-badge">{result.tasks.length}</span>
                    )}
                  </h2>

                  {result.tasks.length === 0 ? (
                    <div className="empty-tasks">
                      На этой встрече конкретные задачи не обсуждались.
                    </div>
                  ) : (
                    <ul className="task-list">
                      {result.tasks.map((t, idx) => (
                        <li key={idx} className="task-item">
                          <div className="task-main">
                            <span className="check-icon">✓</span>
                            <span className="task-title">{t.title}</span>
                          </div>
                          {(t.assignee || t.deadline) && (
                            <div className="task-meta">
                              {t.assignee && (
                                <span className="tag assignee">👤 {t.assignee}</span>
                              )}
                              {t.deadline && (
                                <span className="tag deadline">📅 {t.deadline}</span>
                              )}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <div className="state-center placeholder-state">
                <div className="icon-circle">📋</div>
                <h3>Здесь появятся итоги</h3>
                <p>
                  Вставьте расшифровку слева и нажмите «Сформировать итоги» — мы выделим суть и задачи
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
