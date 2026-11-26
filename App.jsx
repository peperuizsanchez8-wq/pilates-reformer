import React, { useRef, useState } from 'react'
import { ESTUDIO, CURSO, COMPARACION, TURNOS, NIVELES, FAQ, STORAGE_KEY } from './config.js'
import {
  cargar, guardar, restablecer, validar, crearRegistro, enCupo, enReserva, completo, comoSegunda, turnoPorId
} from './logic.js'

const VACIO = { nombre: '', email: '', nivel: '', turno1: '', turno2: '', clasePrueba: false, comentario: '' }
const store = (() => { try { return window.localStorage } catch { return null } })()
const memoria = { _d: {}, getItem(k) { return this._d[k] ?? null }, setItem(k, v) { this._d[k] = String(v) } }
const almacen = store ?? memoria

const nombreTurno = (id) => { const t = turnoPorId(id); return t ? `${t.dia} ${t.horario}` : '—' }

function Error({ id, children }) {
  return children ? <p className="err" id={`${id}-err`}>{children}</p> : null
}

export default function App() {
  const [datos, setDatos] = useState(() => cargar(almacen))
  const [form, setForm] = useState(VACIO)
  const [errores, setErrores] = useState({})
  const [intentado, setIntentado] = useState(false)
  const [fallo, setFallo] = useState('')
  const [ultimo, setUltimo] = useState(null)
  const [simularFallo, setSimularFallo] = useState(false)
  const formRef = useRef(null)
  const regs = datos.registros

  const set = (k) => (ev) => {
    const valor = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value
    const nuevo = { ...form, [k]: valor }
    setForm(nuevo)
    if (intentado) setErrores(validar(nuevo, regs))
  }

  function enviar(ev) {
    ev.preventDefault()
    setIntentado(true)
    setFallo('')
    setUltimo(null)
    const e = validar(form, regs)
    setErrores(e)
    if (Object.keys(e).length) {
      formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    const nuevo = crearRegistro(form, regs, datos.siguiente)
    const candidato = { registros: [...regs, nuevo], siguiente: datos.siguiente + 1 }
    try {
      guardar(almacen, candidato, { simularFallo })
    } catch {
      setFallo('No pudimos guardar tu registro. Lo que escribiste sigue aquí: vuelve a intentarlo en unos segundos.')
      return
    }
    setDatos(candidato)
    setUltimo(nuevo)
    setForm(VACIO)
    setErrores({})
    setIntentado(false)
  }

  const cls = (k) => `field-input${errores[k] ? ' invalid' : ''}`
  const aria = (k) => (errores[k] ? { 'aria-invalid': 'true', 'aria-describedby': `${k}-err` } : {})
  const turnoLleno = form.turno1 && completo(regs, form.turno1)

  return (
    <div className="min-h-screen">
      {/* 1. Encabezado */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="font-display text-xl leading-tight">
            {ESTUDIO} <span className="block font-sans text-xs font-medium text-slate-500 sm:inline">nombre de prueba</span>
          </p>
          <a href="#interes" className="shrink-0 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Me interesa</a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        {/* 2. Presentación del curso */}
        <section className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">Nuevo en el estudio · Elche</p>
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-5xl">{CURSO.nombre}</h1>
            <p className="mt-4 text-slate-600">
              Vamos a sumar máquinas reformer a nuestras clases. Antes de abrir los grupos queremos saber qué horarios os vienen mejor: anótate sin compromiso en el turno que prefieras.
            </p>
            <p className="mt-4 font-semibold">{CURSO.precioMensual} € al mes · {CURSO.duracion}</p>
          </div>
          <ul className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <li className="text-xs font-semibold uppercase tracking-wide text-slate-500">Qué incluye</li>
            {CURSO.incluye.map((x) => (
              <li key={x} className="flex gap-3 text-sm"><span className="mt-0.5 text-brand" aria-hidden>✓</span>{x}</li>
            ))}
          </ul>
        </section>

        {/* 3. Comparación */}
        <section className="pb-12">
          <h2 className="font-display text-2xl sm:text-3xl">Suelo o reformer: en qué se diferencian</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {COMPARACION.map((c) => (
              <div key={c.titulo} className={`rounded-2xl p-5 ${c.destacada ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200'}`}>
                <p className={`text-xs font-semibold uppercase tracking-wide ${c.destacada ? 'text-white/80' : 'text-slate-500'}`}>{c.etiqueta}</p>
                <h3 className="font-display text-2xl">{c.titulo}</h3>
                <dl className="mt-3 divide-y divide-current/10">
                  {c.filas.map(([k, v]) => (
                    <div key={k} className={`flex justify-between gap-3 py-2 text-sm ${c.destacada ? 'border-white/20' : 'border-slate-100'}`}>
                      <dt className={c.destacada ? 'text-white/80' : 'text-slate-500'}>{k}</dt><dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Grilla de turnos */}
        <section className="pb-12" aria-live="polite">
          <h2 className="font-display text-2xl sm:text-3xl">Turnos propuestos</h2>
          <p className="mt-1 text-sm text-slate-600">Solo cuenta tu turno preferido. Cuando uno se llena, los nuevos registros entran en lista de espera.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TURNOS.map((t) => {
              const n = enCupo(regs, t.id), r = enReserva(regs, t.id), lleno = n >= t.cupo
              return (
                <div key={t.id} data-testid={`turno-${t.id}`} className={`rounded-xl p-4 ring-1 ${lleno ? 'bg-rose-50 ring-rose-200' : 'bg-white ring-slate-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="font-semibold">{t.dia}</p><p className="text-sm text-slate-600">{t.horario}</p></div>
                    {lleno && <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">Cupo completo</span>}
                  </div>
                  <p className="mt-3 text-sm"><span className="font-display text-3xl" data-testid="anotados">{n}</span> / {t.cupo} anotados</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full ${lleno ? 'bg-rose-600' : 'bg-brand'}`} style={{ width: `${Math.min(100, (n / t.cupo) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    <span data-testid="reserva">{r}</span> en lista de espera · {comoSegunda(regs, t.id)} como 2.ª opción
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* 5. Preguntas frecuentes */}
        <section className="pb-12">
          <h2 className="font-display text-2xl sm:text-3xl">Preguntas frecuentes</h2>
          <div className="mt-5 space-y-2">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                  {q}<span className="text-brand transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 6. Formulario */}
        <section id="interes" className="scroll-mt-20 pb-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl">Me interesa</h2>
              <p className="mt-3 text-slate-600">Un registro por persona. Tu turno preferido es el que ocupa plaza; el segundo solo nos ayuda a organizar los grupos.</p>
            </div>
            <div>
              {ultimo && (
                <div className={`mb-5 rounded-xl border p-4 ${ultimo.estado === 'cupo' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`} role="status">
                  <p className="font-semibold">
                    {ultimo.estado === 'cupo' ? 'Anotado' : `Lista de espera · posición ${ultimo.posicion}`} · código {ultimo.codigo}
                  </p>
                  <p className="text-sm">
                    {ultimo.estado === 'cupo'
                      ? `Tienes plaza reservada en el turno del ${nombreTurno(ultimo.turno1)}.`
                      : `El turno del ${nombreTurno(ultimo.turno1)} ya tenía el cupo completo, así que quedas en lista de espera en la posición ${ultimo.posicion}. Si se libera una plaza o abrimos otro grupo, te avisamos por orden.`}
                    {ultimo.turno2 && ` Tu segunda opción (${nombreTurno(ultimo.turno2)}) queda anotada sin ocupar plaza.`}
                  </p>
                </div>
              )}

              <form ref={formRef} onSubmit={enviar} noValidate className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
                {fallo && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{fallo}</div>}

                <div>
                  <label htmlFor="nombre" className="label">Nombre <span className="text-brand">*</span></label>
                  <input id="nombre" className={cls('nombre')} value={form.nombre} onChange={set('nombre')} autoComplete="name" {...aria('nombre')} />
                  <Error id="nombre">{errores.nombre}</Error>
                </div>
                <div>
                  <label htmlFor="email" className="label">Email <span className="text-brand">*</span></label>
                  <input id="email" type="email" className={cls('email')} value={form.email} onChange={set('email')} autoComplete="email" {...aria('email')} />
                  <Error id="email">{errores.email}</Error>
                </div>
                <div>
                  <label htmlFor="nivel" className="label">Experiencia <span className="text-brand">*</span></label>
                  <select id="nivel" className={cls('nivel')} value={form.nivel} onChange={set('nivel')} {...aria('nivel')}>
                    <option value="">Elige una opción</option>
                    {NIVELES.map((n) => <option key={n}>{n}</option>)}
                  </select>
                  <Error id="nivel">{errores.nivel}</Error>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="turno1" className="label">Turno preferido <span className="text-brand">*</span></label>
                    <select id="turno1" className={cls('turno1')} value={form.turno1} onChange={set('turno1')} {...aria('turno1')}>
                      <option value="">Elige un turno</option>
                      {TURNOS.map((t) => <option key={t.id} value={t.id}>{t.dia} {t.horario}{completo(regs, t.id) ? ' (lista de espera)' : ''}</option>)}
                    </select>
                    <Error id="turno1">{errores.turno1}</Error>
                  </div>
                  <div>
                    <label htmlFor="turno2" className="label">Segundo turno <span className="font-normal text-slate-500">(opcional)</span></label>
                    <select id="turno2" className={cls('turno2')} value={form.turno2} onChange={set('turno2')} {...aria('turno2')}>
                      <option value="">Sin segunda opción</option>
                      {TURNOS.map((t) => <option key={t.id} value={t.id}>{t.dia} {t.horario}</option>)}
                    </select>
                    <Error id="turno2">{errores.turno2}</Error>
                  </div>
                </div>
                {turnoLleno && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    Ese turno ya tiene el cupo completo: si confirmas, entrarás en lista de espera en la posición {enReserva(regs, form.turno1) + 1}.
                  </p>
                )}
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={form.clasePrueba} onChange={set('clasePrueba')} className="h-4 w-4 accent-brand" />
                  Quiero empezar con una clase de prueba
                </label>
                <div>
                  <label htmlFor="comentario" className="label">Comentario <span className="font-normal text-slate-500">(opcional)</span></label>
                  <textarea id="comentario" rows={3} maxLength={300} className={cls('comentario')} value={form.comentario} onChange={set('comentario')} placeholder="Lesiones, dudas, preferencias…" />
                  <p className={`mt-1 text-right text-xs ${form.comentario.length >= 300 ? 'text-red-700' : 'text-slate-500'}`}>{form.comentario.length} / 300</p>
                  <Error id="comentario">{errores.comentario}</Error>
                </div>
                <button type="submit" className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark">Anotarme</button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Vista del estudio (para la demo) */}
      <section className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">Vista del estudio</p>
              <h2 className="font-display text-2xl">Interesados ({regs.length})</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={simularFallo} onChange={(e) => setSimularFallo(e.target.checked)} className="accent-brand" />
                Simular fallo de guardado
              </label>
              <button type="button" onClick={() => { setDatos(restablecer(almacen)); setUltimo(null) }}
                className="rounded-full border border-slate-300 px-4 py-2 font-semibold text-ink hover:border-brand">Restablecer datos de ejemplo</button>
            </div>
          </div>
          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="p-3">Código</th><th className="p-3">Nombre</th><th className="p-3">Turno 1</th><th className="p-3">Estado</th><th className="p-3">Turno 2</th><th className="p-3">Experiencia</th><th className="p-3">Prueba</th></tr>
              </thead>
              <tbody>
                {[...regs].reverse().map((r) => (
                  <tr key={r.codigo} className="border-t border-slate-100">
                    <td className="p-3 font-semibold">{r.codigo}</td>
                    <td className="p-3">{r.nombre}<br /><span className="text-xs text-slate-500">{r.email}</span></td>
                    <td className="p-3">{nombreTurno(r.turno1)}</td>
                    <td className="p-3">{r.estado === 'cupo'
                      ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Con plaza</span>
                      : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Reserva #{r.posicion}</span>}</td>
                    <td className="p-3 text-slate-600">{r.turno2 ? nombreTurno(r.turno2) : '—'}</td>
                    <td className="p-3 text-slate-600">{r.nivel}</td>
                    <td className="p-3">{r.clasePrueba ? 'Sí' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">Guardado en localStorage, clave <code className="rounded bg-slate-100 px-1">{STORAGE_KEY}</code>. No se toca ninguna otra clave.</p>
        </div>
      </section>

      <footer className="py-6 text-center text-xs text-slate-500">{ESTUDIO} es un nombre de prueba. Demo con datos sintéticos.</footer>
    </div>
  )
}
