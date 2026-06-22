function fechaActualISO() {
  const ahora = new Date();
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/El_Salvador',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(ahora);

  const year = partes.find((p) => p.type === 'year').value;
  const month = partes.find((p) => p.type === 'month').value;
  const day = partes.find((p) => p.type === 'day').value;
  return `${year}-${month}-${day}`;
}

module.exports = { fechaActualISO };
