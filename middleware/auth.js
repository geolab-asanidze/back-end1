const jwt = require('jsonwebtoken');

/**
 * ამოწმებს Authorization: Bearer <token> ჰედერს და ავსებს req.user-ს.
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'ავტორიზაცია აუცილებელია (ტოკენი არ არის მოწოდებული)' });
    }

    const token = authHeader.split(' ')[1];
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        return res.status(500).json({ message: 'სერვერის კონფიგურაციის შეცდომა: JWT_SECRET არ არის მითითებული' });
    }

    try {
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'სესიის ვადა ამოიწურა, გთხოვთ თავიდან გაიაროთ ავტორიზაცია' });
        }
        return res.status(401).json({ message: 'არავალიდური ტოკენი' });
    }
}

module.exports = authenticateToken;
