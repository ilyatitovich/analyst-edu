CREATE VIEW v_active_items AS
SELECT item_id, name FROM items WHERE active;
