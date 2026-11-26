// Lógica pura: sin React ni DOM, reutilizable en un backend.
import { TURNOS, NIVELES, STORAGE_KEY } from './config.js'

/** Email normalizado: sin espacios de borde y en minúsculas. */
export const normalizarEmail = (s) => String(s ?? '').trim().toLowerCase()

export const turnoPorId = (id) => TURNOS.find((t) => t.id === id)

/** Solo el PRIMER turno consume cupo: se cuentan registros cuyo turno1 es ese turno. */
export const anotadosEn = (registros, turnoId) => registros.filter((r) => r.turno1 === turnoId)
export const enCupo = (registros, turnoId) => anotadosEn(registros, turnoId).filter((r) => r.estado === 'cupo').length
export const enReserva = (registros, turnoId) => anotadosEn(registros, turnoId).filter((r) => r.estado === 'reserva').length
export const completo = (registros, turnoId) => enCupo(registros, turnoId) >= (turnoPorId(turnoId)?.cupo ?? 0)
/** Cuántos eligieron el turno como segunda opción (informativo: no ocupa plaza). */
export const comoSegunda = (registros, turnoId) => registros.filter((r) => r.turno2 === turnoId).length

export const buscarPorEmail = (registros, email) => {
  const e = normalizarEmail(email)
  return registros.find((r) => normalizarEmail(r.email) === e)
}

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validar(v, registros) {
  const e = {}
  if (!v.nombre?.trim()) e.nombre = 'Escribe tu nombre.'
  if (!v.email?.trim()) e.email = 'Escribe tu email.'
  else if (!RE_EMAIL.test(v.email.trim())) e.email = 'El formato del email no es válido.'
  else {
    const previo = buscarPorEmail(registros, v.email)
    if (previo) e.email = `Este email ya está anotado (código ${previo.codigo}). Solo se admite un registro por persona.`
  }
  if (!NIVELES.includes(v.nivel)) e.nivel = 'Elige tu experiencia.'
  if (!turnoPorId(v.turno1)) e.turno1 = 'Elige el turno que prefieres.'
  if (v.turno2) {
    if (!turnoPorId(v.turno2)) e.turno2 = 'Elige un turno de la lista.'
    else if (v.turno2 === v.turno1) e.turno2 = 'El segundo turno tiene que ser distinto del primero.'
  }
  if ((v.comentario ?? '').length > 300) e.comentario = 'El comentario no puede superar 300 caracteres.'
  return e
}

/** Decide cupo o reserva en el momento de guardar, según el primer turno. */
export function decidirEstado(registros, turnoId) {
  const t = turnoPorId(turnoId)
  const ocupadas = enCupo(registros, turnoId)
  if (ocupadas < t.cupo) return { estado: 'cupo', posicion: null }
  return { estado: 'reserva', posicion: enReserva(registros, turnoId) + 1 }
}

export const codigo = (n) => `RF-${String(n).padStart(4, '0')}`

export function crearRegistro(v, registros, n, ahora = new Date()) {
  const { estado, posicion } = decidirEstado(registros, v.turno1)
  return {
    codigo: codigo(n),
    nombre: v.nombre.trim(),
    email: normalizarEmail(v.email),
    nivel: v.nivel,
    turno1: v.turno1,
    turno2: v.turno2 || '',
    clasePrueba: !!v.clasePrueba,
    comentario: (v.comentario ?? '').trim(),
    estado,
    posicion,
    creado: ahora.toISOString()
  }
}

/** 8 registros sintéticos: lunes completo (4) + 1 en reserva, 2 el miércoles y 1 el sábado. */
export function datosEjemplo() {
  const filas = [
    ['Carmen Vidal', 'lun-09', 'mie-19', 'Hago pilates suelo', true],
    ['Raquel Moll', 'lun-09', '', 'Nunca hice pilates', true],
    ['Luis Ferrández', 'lun-09', 'vie-18', 'Nunca hice pilates', false],
    ['Inés Pascual', 'lun-09', 'sab-10', 'Ya usé reformer', false],
    ['Marta Aznar', 'lun-09', 'mie-19', 'Hago pilates suelo', true],
    ['Jorge Llorca', 'mie-19', 'lun-09', 'Nunca hice pilates', true],
    ['Beatriz Quiles', 'mie-19', '', 'Hago pilates suelo', false],
    ['Óscar Sáez', 'sab-10', 'vie-18', 'Ya usé reformer', true]
  ]
  const registros = []
  filas.forEach(([nombre, t1, t2, nivel, prueba], i) => {
    const email = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@example.com'
    const r = crearRegistro({ nombre, email, nivel, turno1: t1, turno2: t2, clasePrueba: prueba, comentario: '' }, registros, i + 1, new Date('2026-11-20T10:00:00Z'))
    registros.push(r)
  })
  registros[0].comentario = 'Tengo una lesión antigua de espalda, ¿se puede adaptar?'
  return { registros, siguiente: 9 }
}

/* ---------- Persistencia: solo su propia clave ---------- */
export function cargar(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
    const d = datosEjemplo()
    storage.setItem(STORAGE_KEY, JSON.stringify(d))
    return d
  } catch {
    return datosEjemplo()
  }
}
export function guardar(storage, datos, { simularFallo = false } = {}) {
  if (simularFallo) throw new Error('Fallo simulado de guardado')
  storage.setItem(STORAGE_KEY, JSON.stringify(datos))
}
export function restablecer(storage) {
  const d = datosEjemplo()
  try { storage.setItem(STORAGE_KEY, JSON.stringify(d)) } catch { /* sin almacenamiento */ }
  return d
}
