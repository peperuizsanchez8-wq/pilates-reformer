// Único lugar para cambiar el curso, el precio, los turnos y sus cupos.
export const ESTUDIO = 'Estudio Alba Pilates'   // nombre de prueba

export const CURSO = {
  nombre: 'Pilates reformer para principiantes',
  precioMensual: 69,                 // euros al mes, 1 clase por semana
  duracion: '55 minutos por clase',
  incluye: [
    'Grupos de máximo 4 personas, una máquina reformer para cada una',
    'Primera clase de técnica individual para aprender a usar la máquina',
    'Progresión mensual adaptada a tu nivel',
    'Calcetines antideslizantes de regalo al inscribirte'
  ]
}

// Comparación en dos tarjetas: clase actual frente a la nueva.
export const COMPARACION = [
  {
    titulo: 'Pilates suelo', etiqueta: 'La clase de siempre',
    filas: [['Grupo', 'Hasta 10 personas'], ['Material', 'Esterilla, aro y pelota'], ['Intensidad', 'Suave a media'], ['Precio', '45 € al mes']]
  },
  {
    titulo: 'Pilates reformer', etiqueta: 'Nuevo', destacada: true,
    filas: [['Grupo', 'Hasta 4 personas'], ['Material', 'Máquina reformer con muelles'], ['Intensidad', 'Regulable con los muelles'], ['Precio', '69 € al mes']]
  }
]

// Turnos propuestos: el cupo de cada uno se cambia aquí.
export const TURNOS = [
  { id: 'lun-09', dia: 'Lunes', horario: '09:00 – 09:55', cupo: 4 },
  { id: 'mie-19', dia: 'Miércoles', horario: '19:00 – 19:55', cupo: 4 },
  { id: 'vie-18', dia: 'Viernes', horario: '18:00 – 18:55', cupo: 4 },
  { id: 'sab-10', dia: 'Sábado', horario: '10:00 – 10:55', cupo: 4 }
]

export const NIVELES = ['Nunca hice pilates', 'Hago pilates suelo', 'Ya usé reformer']

export const FAQ = [
  ['¿Necesito experiencia previa?', 'No. La primera clase es de técnica: aprendes a subir, regular los muelles y moverte con seguridad en la máquina.'],
  ['¿Qué pasa si mi turno ya está completo?', 'Quedas en lista de espera con tu posición. Si abrimos un segundo grupo o se libera una plaza, te avisamos por orden.'],
  ['¿Anotarme me obliga a pagar?', 'No. Esto es solo una lista de interesados para saber cuánta demanda hay. Te escribimos antes de abrir los turnos.']
]

export const STORAGE_KEY = 'estudioAlba.reformerInteresados.v1'
