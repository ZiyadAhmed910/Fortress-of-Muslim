-- What a comment segment is: when to say a dua, a heading, how many times, a note, the reward or a link.
--
-- pwa-website/data/duas.json is made of pieces that each say what they are (docs/dua-data.md). Canonical
-- segments know four kinds, so those pieces are all comments, and which one each of them was would be lost.
-- These columns keep it. They are empty for the words, their pronunciation and their meaning, whose kind
-- already says it, and for hadith. Additive: no row changes here, and the older readers ignore them.
--
--   piece   context, heading, count, note, virtue or link. The Arabic of a piece is the comment after it,
--           with the same piece and script_code 'Arab'.
--   label   what a note or a reward is called on the page, when it is not just that ("Afterwards")
--   times   the number of a count
--   link    what a link opens: 'quran:2:255-255' (surah, first and last ayah) or 'hisn:28' (chapter)
ALTER TABLE revision_segments ADD COLUMN piece TEXT
  CHECK (piece IS NULL OR piece IN ('context', 'heading', 'count', 'note', 'virtue', 'link'));
ALTER TABLE revision_segments ADD COLUMN label TEXT;
ALTER TABLE revision_segments ADD COLUMN times INTEGER;
ALTER TABLE revision_segments ADD COLUMN link TEXT;
