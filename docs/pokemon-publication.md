# Pokédex du portfolio

Le portfolio publie `/jeux/pokemon`, les fiches `/jeux/pokemon/[id]` et le catalogue paginé `GET /api/pokemon`. Les fichiers de `public/pokemon/sprites`, `shiny` et `types` servent le catalogue sans appel à PokéAPI. Tester avec `tests/pokemon-responsive.spec.ts`.

Le domaine pokemon.mtmd.fr est rattaché au projet Vercel pokemon, alimenté par [idhem-me/pokemon](https://github.com/idhem-me/pokemon). Ne pas le rattacher au portfolio lors d’un déploiement ou d’une restauration. Les deux projets conservent leurs services Supabase existants.
