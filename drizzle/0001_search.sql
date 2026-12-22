CREATE VIRTUAL TABLE recipes_fts USING fts5(title, description, ingredients, tags, content='recipes', content_rowid='id');
--> statement-breakpoint
CREATE TRIGGER recipes_fts_insert AFTER INSERT ON recipes BEGIN
  INSERT INTO recipes_fts(rowid, title, description, ingredients, tags) VALUES (new.id, new.title, new.description, new.ingredients, new.tags);
END;
--> statement-breakpoint
CREATE TRIGGER recipes_fts_delete AFTER DELETE ON recipes BEGIN
  INSERT INTO recipes_fts(recipes_fts, rowid, title, description, ingredients, tags) VALUES ('delete', old.id, old.title, old.description, old.ingredients, old.tags);
END;
--> statement-breakpoint
CREATE TRIGGER recipes_fts_update AFTER UPDATE ON recipes BEGIN
  INSERT INTO recipes_fts(recipes_fts, rowid, title, description, ingredients, tags) VALUES ('delete', old.id, old.title, old.description, old.ingredients, old.tags);
  INSERT INTO recipes_fts(rowid, title, description, ingredients, tags) VALUES (new.id, new.title, new.description, new.ingredients, new.tags);
END;
