const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const path = require('node:path');

const requireLogin = require('./middleware/requiredLogin');
const { createUser, authenticate, findUserById } = require('./models/users');
const { getCartIds, addCartItem, removeCartItem, mergeCartItems } = require('./models/cart');

const app = express();
const PORT = process.env.PORT || 3000;
const secret = process.env.SESSION_SECRET;
const cookieName = 'containment.sid';
const specimens = require('./data/specimens');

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

if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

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

app.get(['/about', '/about.html'], (req, res) => res.render('about'));

app.get(['/specimens', '/specimens.html'], (req, res) => {
  req.session.formToken ??= newFormToken();
  res.render('specimens', { specimens, formToken: req.session.formToken });
});

app.get(['/cart', '/cart.html'], (req, res) => {
  req.session.formToken ??= newFormToken();

  const { userId, cartIds } = req.session;
  const ids = userId ? getCartIds(userId) : (cartIds ?? []);
  const items = specimens.filter((specimen) => ids.includes(specimen.id));

  res.render('cart', { items, formToken: req.session.formToken });
});

app.post('/cart/add', checkFormToken, (req, res) => {
  const specimen = specimens.find(({ id }) => String(id) === req.body.specimenId);
  if (!specimen) return res.status(400).send('Unknown specimen.');

  const { userId, cartIds = [] } = req.session;
  if (userId) {
    addCartItem(userId, specimen.id);
  } else if (!cartIds.includes(specimen.id)) {
    req.session.cartIds = [...cartIds, specimen.id];
  }

  return res.redirect(303, '/cart');
});

app.post('/cart/remove', checkFormToken, (req, res) => {
  const specimen = specimens.find(({ id }) => String(id) === req.body.specimenId);
  if (!specimen) return res.status(400).send('Unknown specimen.');

  const { userId, cartIds = [] } = req.session;
  if (userId) {
    removeCartItem(userId, specimen.id);
  } else {
    req.session.cartIds = cartIds.filter((id) => id !== specimen.id);
  }

  return res.redirect(303, '/cart');
});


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

app.get('/checkout', requireLogin, (req, res) => {
  const ids = getCartIds(req.session.userId);
  const items = specimens.filter(({ id }) => ids.includes(id));

  if (!items.length) return res.redirect('/cart');

  const totalCents = items.reduce(
    (sum, { price }) => sum + Math.round(price * 100),
    0,
  );

  res.render('checkout', { items, total: (totalCents / 100).toFixed(2) });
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

  if (!req.session.userId && req.session.cartIds?.length) {
    const guestCartIds = specimens
      .filter(({ id }) => req.session.cartIds.includes(id))
      .map(({ id }) => id);
    mergeCartItems(user.userId, guestCartIds);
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
