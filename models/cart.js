const db = require('../db/database');

const selectItems = db.prepare('SELECT specimen_id FROM cart_items WHERE user_id = ?');
const insertItem = db.prepare(`
  INSERT INTO cart_items (user_id, specimen_id) VALUES (?, ?)
  ON CONFLICT (user_id, specimen_id) DO NOTHING
`);
const deleteItem = db.prepare('DELETE FROM cart_items WHERE user_id = ? AND specimen_id = ?');

function getCartIds(userId) {
  return selectItems.all(userId).map(({ specimen_id }) => specimen_id);
}

function addCartItem(userId, specimenId) {
  insertItem.run(userId, specimenId);
}

function removeCartItem(userId, specimenId) {
  deleteItem.run(userId, specimenId);
}

const mergeCartItems = db.transaction((userId, specimenIds) => {
  for (const specimenId of specimenIds) addCartItem(userId, specimenId);
});

module.exports = { getCartIds, addCartItem, removeCartItem, mergeCartItems };
