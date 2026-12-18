const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const path = require('node:path');

const requireLogin = require('./middleware/requiredLogin');
const { createUser, authenticate, findUserById } = require('./models/users');

const app = express();
const PORT = process.env.PORT || 3000;
const secret = process.env.SESSION_SECRET;
const cookieName = 'containment.sid';

if (!secret) {
  throw new Error('Set SESSION_SECRET before starting the server.');
}

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'templates'));

// Serve assets, not the old HTML files. Profile must go through its route.
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use('/js', express.static(path.join(__dirname, 'public', 'js')));
app.use('/images', express.static(path.join(__dirname, 'public', 'images')))
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};

app.use(session({
  name: cookieName,
  secret,
  resave: false,
  saveUninitialized: false,
  cookie: { ...cookieOptions, maxAge: 2 * 60 * 60 * 1000 },
}));

app.use((req, res, next) => {
  res.locals.isLoggedIn = Boolean(req.session.userId);
  res.set('Cache-Control', 'no-store');
  next();
});

const newFormToken = () => randomBytes(32).toString('hex');
const text = (value) => typeof value === 'string' ? value.trim() : '';
const normalizeEmail = (value) => text(value).toLowerCase();

function renderForm(req, res, page, status = 200, values = {}, error) {
  req.session.formToken ??= newFormToken();
  res.status(status).render(page, {
    values,
    error,
    formToken: req.session.formToken,
  });
}

function checkFormToken(req, res, next) {
  if (!req.session.formToken || req.body?._csrf !== req.session.formToken) {
    return res.status(403).send('Reload the form and try again.');
  }
  next();
}

// Public default pages
app.get(['/', '/index', '/index.html'], (req, res) => res.render('index'));

for (const page of ['about', 'cart']) {
  app.get([`/${page}`, `/${page}.html`], (req, res) => res.render(page));
}

const specimens = [
  {
    id: 1,
    name: 'Mossback',
    description: 'A quiet companion that prefers shaded terrariums.',
    price: 49.99,
    hazard: 'Low',
  },
  {
    id: 2,
    name: 'Lantern Wisp',
    description: 'A nocturnal companion that glows when comfortable.',
    price: 64.99,
    hazard: 'Moderate',
  },
];

app.get(['/specimens', '/specimens.html'], (req, res) => {
  res.render('specimens', { specimens });
});

// Pages that need forms
for (const page of ['login', 'signup']) {
  app.get([`/${page}`, `/${page}.html`], (req, res) => renderForm(req, res, page));
}

app.post('/signup', checkFormToken, async (req, res) => {
  const firstName = text(req.body.firstName);
  const lastName = text(req.body.lastName);
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;
  const values = { firstName, lastName, email };

  if (!firstName || !lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return renderForm(req, res, 'signup', 400, values,
      'Enter both names and a valid email address.');
  }

  if (typeof password !== 'string' || [...password].length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72) {
    return renderForm(req, res, 'signup', 400, values,
      'Use at least 8 characters and no more than 72 bytes.');
  }

  try {
    await createUser(firstName, lastName, email, password);
  } catch (err) {
    if (err.code !== 'SQLITE_CONSTRAINT_UNIQUE') throw err;

    return renderForm(req, res, 'signup', 409, values,
      'That email is already registered. Try logging in.');
  }

  return res.redirect(303, '/login');
});

app.post('/login', checkFormToken, async (req, res, next) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  const user = email && typeof password === 'string' &&
    Buffer.byteLength(password, 'utf8') <= 72
    ? await authenticate(email, password)
    : null;

  if (!user) {
    return renderForm(req, res, 'login', 401, { email },
      'Email or password is incorrect.');
  }

  req.session.regenerate((err) => {
    if (err) return next(err);

    req.session.userId = user.userId;
    req.session.formToken = newFormToken();
    req.session.save((err) => {
      if (err) return next(err);
      res.redirect(303, '/profile');
    });
  });
});

function endSession(req, res, next, destination) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(cookieName, cookieOptions);
    res.redirect(303, destination);
  });
}

app.get(['/profile', '/profile.html'], requireLogin, (req, res, next) => {
  const user = findUserById(req.session.userId);
  if (!user) return endSession(req, res, next, '/login');

  res.render('profile', { user, formToken: req.session.formToken });
});

app.post('/logout', requireLogin, checkFormToken, (req, res, next) => {
  endSession(req, res, next, '/');
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
