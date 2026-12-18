// Only let logged-in users through. Everyone else goes to the login page.
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next(); // logged in: continue to the route
}

module.exports = requireLogin;
