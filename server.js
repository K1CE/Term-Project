const express = require('express');
const path = require('node:path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'templates'));

app.get(['/', '/index.html'], (req, res) => {
  res.render('index');
});

for (const page of ['about', 'specimens', 'profile', 'cart', 'login', 'signup']) {
  app.get([`/${page}`, `/${page}.html`], (req, res) => {
    res.render(page);
  });
}

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
