import jwt from 'jsonwebtoken';

// Verifica que el request traiga un token válido en el header Authorization
export const verificarToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                ok: false,
                error: 'Acceso denegado. Token no proporcionado o formato inválido.',
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Guardamos los datos del usuario en req para usarlos en el controller
        req.usuario = decoded; // { id, rol, email }
        next();
    } catch (error) {
        return res.status(401).json({
            ok: false,
            error: 'Token inválido o expirado.',
        });
    }
};

// Restringe el acceso a uno o varios roles específicos
export const permitirRoles = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                ok: false,
                error: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}.`,
            });
        }
        next();
    };
};
