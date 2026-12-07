# Register a future film batch

1. Add its folder with an index and a `catalog.json`. Use the existing batch player and add the shared batch navigation module. Mark the nav with `data-batch="5"` (or the next number) and include an All Films link to `../films/` for use before JavaScript runs.
2. In every catalog row, give the film a unique local `id`, a title, real `duration` in seconds, a `format` (Landscape, Portrait, Square), a `category`, at least two accurate `moods`, and a short plain-text `description`. Include the same-origin `src` and `poster` paths. Each batch's own page still needs its normal playback assets.
3. Append one record to `batches.json` containing its unique `number`, display `title`, and folder `path` ending in a slash. The All Films index and the navigation pick up the batch from that registry; there is no duplicate All Films catalog to maintain.
4. Run `node tools/check-film-index.mjs` before publishing. It checks registered catalogs, descriptions, moods, filters and order. Open the new batch and test its watermarked playback link. Only put viewing copies on the public site.
