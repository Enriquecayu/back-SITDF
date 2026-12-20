export const obtenerHoyLocalISO = () => {
    const ahora = new Date();
    const y = ahora.getFullYear();
    const m = String(ahora.getMonth() + 1).padStart(2, '0');
    const d = String(ahora.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

export const calcularEstadoLote = (
    { fecha_vencimiento, cantidad_disponible },
    hoyISO = obtenerHoyLocalISO()
) => {
    const fechaStr = fecha_vencimiento ? String(fecha_vencimiento).slice(0, 10) : '';
    const cantidad = Number(cantidad_disponible ?? 0);

    if (fechaStr && fechaStr < hoyISO) return 'VENCIDO';
    if (cantidad <= 0) return 'AGOTADO';
    return 'DISPONIBLE';
};
